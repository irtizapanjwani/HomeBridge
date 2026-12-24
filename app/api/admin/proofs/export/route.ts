import { NextResponse } from "next/server";

import { currentOfficer, isSignedIn } from "@/lib/admin-auth";
import { recordAudit } from "@/lib/audit";
import { isDbConfigured } from "@/lib/db";
import { proofExport, proofMonths, proofPeriods } from "@/lib/payment-proofs";

const DAY = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" });
const STATUS = { pending: "Waiting", approved: "Approved", rejected: "Rejected" } as const;

/** Quotes where needed, and stops a cell that starts with = + - @ being run as a formula by Excel. */
function cell(v: string | number | undefined) {
  let s = v === undefined ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
/** Long digit strings (bank refs, phone numbers) stay as text in Excel instead of turning into 2.6E+20. */
const text = (v: string) => (/^\+?\d{9,}$/.test(v.trim()) ? `="${v.trim()}"` : cell(v));
const line = (cells: string[]) => cells.join(",");

/** Proofs of payment as one CSV: members who sent a receipt on top, members who have not below. */
export async function GET() {
  if (!(await isSignedIn())) return NextResponse.json({ ok: false, error: "Not signed in" }, { status: 401 });
  if (!isDbConfigured()) return NextResponse.json({ ok: false, error: "No database is configured" }, { status: 503 });
  try {
    const { proofs, notSent } = await proofExport();
    const rows: string[] = [
      line([cell(`Members who uploaded a payment receipt (${proofs.length})`)]),
      line(["Member number", "Name", "Amount", "Currency", "For month(s)", "Number of months", "Paid on", "Bank reference", "Member note", "Uploaded on", "Status", "Decided by", "Decided on", "Reason (if rejected)", "Receipt number"].map(cell)),
      ...proofs.map((p) =>
        line([
          cell(p.memberNo),
          cell(p.name),
          cell(p.amount),
          cell(p.currency),
          cell(proofMonths(p)),
          cell(proofPeriods(p).length),
          cell(DAY.format(new Date(`${p.paidOn}T12:00:00Z`))),
          text(p.bankRef),
          cell(p.note),
          cell(DAY.format(p.submittedAt)),
          cell(STATUS[p.status]),
          cell(p.decidedBy),
          cell(p.decidedAt ? DAY.format(p.decidedAt) : ""),
          cell(p.reason),
          cell(p.receiptNo),
        ]),
      ),
      "",
      line([cell(`Members who have not uploaded a payment receipt (${notSent.length})`)]),
      line(["Member number", "Name", "Email", "WhatsApp", "Chapter", "Member type", "Member since"].map(cell)),
      ...notSent.map((m) =>
        line([
          cell(m.membership?.memberNo),
          cell(m.fullName),
          cell(m.email),
          text(m.whatsapp ?? ""),
          cell(m.chapter),
          cell(m.memberType),
          cell(m.membership ? DAY.format(m.membership.admittedAt) : ""),
        ]),
      ),
    ];
    await recordAudit({
      action: "report.exported",
      actor: await currentOfficer(),
      subject: "Proofs of payment",
      detail: `Proofs of payment (CSV, ${proofs.length} uploaded, ${notSent.length} not uploaded)`,
    }).catch(() => {});
    const date = new Date().toISOString().slice(0, 10);
    // "sep=," makes Excel split on commas even where the computer's list separator is ";" (most of Europe),
    // which otherwise puts every row in column A. Excel ignores the UTF-8 BOM when sep= is used, so there is none.
    return new NextResponse(["sep=,", ...rows].join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="homebridge-proofs-of-payment-${date}.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("[admin] proofs export failed:", err instanceof Error ? err.message : "unknown error");
    return NextResponse.json({ ok: false, error: "Could not build the CSV" }, { status: 502 });
  }
}
