// Proof of payment (Member Platform brief §3: "Upload proof: photo or PDF of a bank transfer
// receipt"; §5 route 4: "the payment shows 'Pending verification' until the Treasurer confirms it
// against the bank statement"; §6: "Verification queue (Treasurer only)").
//
// A member says what they paid and attaches the bank receipt. The file is stored encrypted like an
// ID document. An officer approves it, which records the contribution exactly as a statement line
// would (receipt HBC-CR-…, email, audit), or rejects it with a reason, which emails the member
// (Email L). While a proof is waiting, that month counts as paid for the reminders (brief: "Proof
// uploaded by 23:59 on day 7 counts as on time"); a rejection puts the month back to unpaid.

import "server-only";

import { ObjectId } from "mongodb";

import { recordAudit } from "@/lib/audit";
import { type ContributionCurrency, money, recordContribution } from "@/lib/contributions";
import { getDb } from "@/lib/db";
import { saveDocument } from "@/lib/documents";
import { sendEmail } from "@/lib/email";
import { buttonBlock, renderTemplate } from "@/lib/email-templates";
import { type MemberDoc, collections } from "@/lib/members";
import { addMonths, isPeriod, periodsLabel, splitAmount } from "@/lib/months";

export type ProofStatus = "pending" | "approved" | "rejected";

export type ProofDoc = {
  _id?: ObjectId;
  memberRef: string;
  memberNo: string;
  name: string;
  amount: number;
  currency: ContributionCurrency;
  /** The first month it is for, YYYY-MM (kept for older records and simple queries). */
  period: string;
  /** Every month it is for, sorted (a member can pay several months at once). Absent on older proofs: use proofPeriods(). */
  periods?: string[];
  /** The date the member says they paid, YYYY-MM-DD. */
  paidOn: string;
  bankRef: string;
  note: string;
  documentId: string;
  status: ProofStatus;
  submittedAt: Date;
  decidedAt?: Date;
  decidedBy?: string;
  reason?: string;
  /** Receipt number(s), comma-separated when the payment covered several months. */
  receiptNo?: string;
};

/** The months a proof is for. */
export const proofPeriods = (p: Pick<ProofDoc, "period" | "periods">) => (p.periods?.length ? p.periods : [p.period]);
/** "January, February and March 2027". */
export const proofMonths = (p: Pick<ProofDoc, "period" | "periods">) => periodsLabel(proofPeriods(p));

async function proofs() {
  return (await getDb()).collection<ProofDoc>("payment_proofs");
}

let indexed: Promise<unknown> | null = null;
async function ensureIndexes() {
  indexed ??= (async () => {
    const c = await proofs();
    await Promise.all([c.createIndex({ status: 1, submittedAt: 1 }), c.createIndex({ memberRef: 1, submittedAt: -1 })]);
  })().catch((err) => {
    indexed = null;
    throw err;
  });
  return indexed;
}

export type ProofInput = { amount: number; currency: ContributionCurrency; periods: string[]; paidOn: string; bankRef: string; note: string };

/** How far ahead a member can pay. */
export const MAX_MONTHS_AHEAD = 12;

export function proofProblem(i: ProofInput): string | null {
  if (!(i.amount > 0) || i.amount > 1_000_000_000) return "Enter the amount you paid.";
  if (!i.periods.length || !i.periods.every(isPeriod)) return "Choose the month or months the payment is for.";
  if (i.periods.length > MAX_MONTHS_AHEAD) return `Choose at most ${MAX_MONTHS_AHEAD} months.`;
  const thisMonth = new Date().toISOString().slice(0, 7);
  if (i.periods.some((p) => p > addMonths(thisMonth, MAX_MONTHS_AHEAD))) return "That is too far ahead. Choose months within the next year.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.paidOn)) return "Enter the date you paid.";
  const paid = new Date(`${i.paidOn}T12:00:00Z`);
  if (Number.isNaN(paid.getTime())) return "Enter the date you paid.";
  if (paid.getTime() > Date.now() + 86_400_000) return "The payment date is in the future.";
  return null;
}

/** Stores a member's proof and its file. The member comes from their session, never the form. */
export async function submitProof(member: MemberDoc, input: ProofInput, file: { name: string; type: string; data: Uint8Array }) {
  await ensureIndexes();
  if (!member.membership) throw new Error("not a member");
  const documentId = await saveDocument({ ownerRef: member.reference, type: "payment_proof", name: file.name, contentType: file.type, data: file.data });
  const doc: ProofDoc = {
    memberRef: member.reference,
    memberNo: member.membership.memberNo,
    name: member.fullName,
    amount: Math.round(input.amount * 100) / 100,
    currency: input.currency,
    period: [...input.periods].sort()[0],
    periods: [...new Set(input.periods)].sort(),
    paidOn: input.paidOn,
    bankRef: input.bankRef.trim().slice(0, 80),
    note: input.note.trim().slice(0, 500),
    documentId,
    status: "pending",
    submittedAt: new Date(),
  };
  const res = await (await proofs()).insertOne(doc);
  await recordAudit({
    action: "proof.submitted",
    actor: `Member (${member.fullName})`,
    subject: doc.memberNo,
    detail: `Proof of payment: ${money(doc.amount, doc.currency)} for ${proofMonths(doc)}, paid ${doc.paidOn}${doc.bankRef ? ` · ref ${doc.bankRef}` : ""}`,
  });
  return String(res.insertedId);
}

/** A member's own proofs, newest first. */
export async function proofsFor(memberRef: string) {
  await ensureIndexes().catch(() => {});
  return (await proofs()).find({ memberRef }).sort({ submittedAt: -1 }).limit(20).toArray();
}

/** The officer queue: pending first (oldest first), then the latest decisions. */
export async function proofQueue() {
  await ensureIndexes().catch(() => {});
  const c = await proofs();
  const [pending, decided] = await Promise.all([
    c.find({ status: "pending" }).sort({ submittedAt: 1 }).toArray(),
    c.find({ status: { $ne: "pending" } }).sort({ decidedAt: -1 }).limit(20).toArray(),
  ]);
  return { pending, decided };
}

/** Members with a proof still waiting for `period`, by member number: those months count as paid for reminders. */
export async function pendingProofMembers(period: string): Promise<Set<string>> {
  const rows = await (await proofs()).find({ status: "pending", $or: [{ period }, { periods: period }] }, { projection: { memberNo: 1 } }).toArray();
  return new Set(rows.map((r) => r.memberNo));
}

/** Pending proofs older than `days`, for the reconciliation screen. */
export async function stalePendingProofs(days = 5) {
  return (await proofs())
    .find({ status: "pending", submittedAt: { $lt: new Date(Date.now() - days * 86_400_000) } })
    .sort({ submittedAt: 1 })
    .toArray();
}

type Decision = { ok: true; receiptNo?: string; emailed?: boolean } | { ok: false; error: string; status: number };

/** Approves a proof: records the contribution (receipt, email, audit) and closes the proof. */
export async function approveProof(id: string, actor: string): Promise<Decision> {
  if (!ObjectId.isValid(id)) return { ok: false, error: "Not found", status: 404 };
  const c = await proofs();
  // Claimed first, so two officers clicking at once cannot record it twice.
  const claimed = await c.findOneAndUpdate({ _id: new ObjectId(id), status: "pending" }, { $set: { status: "approved", decidedAt: new Date(), decidedBy: actor } });
  if (!claimed) return { ok: false, error: "This proof has already been dealt with.", status: 409 };
  // One contribution per month, the amount split equally, so every month counts as paid (and gets its
  // own receipt). Each month has its own line key, so a retry after a failure never records a month twice.
  const months = proofPeriods(claimed);
  const amounts = splitAmount(claimed.amount, months.length, claimed.currency === "NGN");
  const receipts: string[] = [];
  let emailed = true;
  for (const [i, period] of months.entries()) {
    const recorded = await recordContribution(
      {
        memberNo: claimed.memberNo,
        amount: amounts[i],
        currency: claimed.currency,
        date: claimed.paidOn,
        bankRef: claimed.bankRef || `Proof of payment`,
        period,
        source: "proof",
        lineKey: months.length > 1 || claimed.periods ? `proof:${String(claimed._id)}:${period}` : undefined,
      },
      actor,
    ).catch((err) => ({ ok: false as const, error: err instanceof Error ? err.message : "unknown error", status: 502 }));
    if (!recorded.ok) {
      const already = recorded.status === 409 ? /recorded as (HBC-CR-[\w-]+)/.exec(recorded.error)?.[1] : undefined;
      if (already) {
        receipts.push(already); // recorded on an earlier attempt
        continue;
      }
      // Put it back in the queue; months already recorded stay recorded and are skipped next time.
      await c.updateOne({ _id: claimed._id }, { $set: { status: "pending" }, $unset: { decidedAt: "", decidedBy: "" } });
      return { ok: false, error: receipts.length ? `${recorded.error} (${receipts.length} of ${months.length} months were recorded; press Approve again to finish)` : recorded.error, status: recorded.status };
    }
    receipts.push(recorded.receiptNo);
    emailed &&= recorded.emailed;
  }
  const receiptNo = receipts.join(", ");
  await c.updateOne({ _id: claimed._id }, { $set: { receiptNo } });
  await recordAudit({
    action: "proof.approved",
    actor,
    subject: claimed.memberNo,
    detail: `Proof of payment approved: ${money(claimed.amount, claimed.currency)} for ${proofMonths(claimed)} → ${receiptNo}`,
  });
  return { ok: true, receiptNo, emailed };
}

/** Rejects a proof with a reason, and tells the member (Email L). */
export async function rejectProof(id: string, reason: string, actor: string, site: string): Promise<Decision> {
  if (!ObjectId.isValid(id)) return { ok: false, error: "Not found", status: 404 };
  const why = reason.trim().slice(0, 500);
  if (!why) return { ok: false, error: "Say why, so the member knows what to fix.", status: 422 };
  const c = await proofs();
  const claimed = await c.findOneAndUpdate(
    { _id: new ObjectId(id), status: "pending" },
    { $set: { status: "rejected", decidedAt: new Date(), decidedBy: actor, reason: why } },
  );
  if (!claimed) return { ok: false, error: "This proof has already been dealt with.", status: 409 };

  const { members } = await collections();
  const m = await members.findOne({ reference: claimed.memberRef });
  let emailed = false;
  if (m?.email?.trim()) {
    const portal = `${site.replace(/\/+$/, "")}/app`;
    const email = await renderTemplate(
      "L",
      {
        FirstName: m.firstName?.trim() || m.fullName.trim().split(/\s+/)[0] || "there",
        MemberNo: claimed.memberNo,
        Amount: money(claimed.amount, claimed.currency),
        Month: proofMonths(claimed),
        Reason: why,
        PortalLink: portal,
      },
      { BUTTON: buttonBlock("See your contributions", portal) },
    );
    emailed = (await sendEmail({ to: m.email, ...email })).ok;
  }
  await recordAudit({
    action: "proof.rejected",
    actor,
    subject: claimed.memberNo,
    detail: `Proof of payment rejected (${money(claimed.amount, claimed.currency)} for ${proofMonths(claimed)}): ${why}${emailed ? " · member emailed" : " · email not sent"}`,
  });
  return { ok: true, emailed };
}

/**
 * For the "Download CSV" on the proofs screen: every proof ever sent (newest first), and the admitted
 * members who have never sent one.
 */
export async function proofExport() {
  await ensureIndexes().catch(() => {});
  const [all, { members }] = await Promise.all([(await proofs()).find({}).sort({ submittedAt: -1 }).toArray(), collections()]);
  const sent = new Set(all.map((p) => p.memberNo));
  const admitted = await members
    .find({ "membership.memberNo": { $exists: true } })
    .project<Pick<MemberDoc, "fullName" | "email" | "whatsapp" | "chapter" | "memberType" | "membership">>({
      fullName: 1,
      email: 1,
      whatsapp: 1,
      chapter: 1,
      memberType: 1,
      membership: 1,
    })
    .sort({ "membership.memberNo": 1 })
    .toArray();
  return { proofs: all, notSent: admitted.filter((m) => m.membership && !sent.has(m.membership.memberNo)) };
}
