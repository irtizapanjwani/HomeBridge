"use client";

import { useId, useRef, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { CheckIcon, ClipboardIcon, ShieldIcon } from "@/components/ui/Icons";
import { JOINING_FEE, MIN_MONTHLY, SHARE_PRICE_NGN, SOCIETY_ACCOUNTS, type Currency } from "@/lib/settings";
import { addMonths, periodsLabel, shortMonth, splitAmount } from "@/lib/months";
import { DOC_CONTENT_TYPES, DOC_MAX_BYTES } from "@/lib/document-types";
import { AMOUNT_CHIPS, CURRENCY_SYMBOL, formatMoney, formatNaira, illustrate } from "@/lib/member-data";
import type { AccountView } from "./Account";
import type { ContributionsView } from "./Contributions";
import { Card, btnPrimary } from "./bits";

const CURRENCIES: { id: Currency; label: string }[] = [
  { id: "NGN", label: "₦ Naira" },
  { id: "USD", label: "$ US dollar" },
  { id: "GBP", label: "£ Pound" },
  { id: "EUR", label: "€ Euro" },
];

// Receipts can only be recorded in the contribution currencies (lib/contributions.ts), which have no euro yet.
const PROOF_CURRENCIES = CURRENCIES.filter((c) => c.id !== "EUR");

// Same limits the server checks (app/api/member/payment-proof), so the member hears about a problem before uploading.
const MAX_BYTES = DOC_MAX_BYTES;
const ACCEPT: readonly string[] = DOC_CONTENT_TYPES;

const PROOF_LABEL = { pending: "Waiting for the Treasurer", approved: "Accepted", rejected: "Not accepted" } as const;
const PROOF_TONE = { pending: "bg-butter text-gold-ink", approved: "bg-mist text-forest-800", rejected: "bg-[#fdf6f3] text-danger" } as const;

type Props = {
  memberNo: string;
  homeCurrency: Currency;
  thisMonth: string;
  recent: ContributionsView["items"];
  proofs: ContributionsView["proofs"];
  fee: AccountView["payment"];
};

const chipBase =
  "inline-flex min-h-11 items-center justify-center rounded-full border px-5 text-[15px] font-semibold transition-colors";
const chipOn = "border-forest-800 bg-forest-800 text-cream";
const chipOff = "border-line-strong/60 bg-paper text-ink hover:border-forest-800";

export function PayScreen({ memberNo, homeCurrency, thisMonth, recent, proofs, fee }: Props) {
  const toast = useToast();
  const id = useId();
  const [currency, setCurrency] = useState<Currency>(homeCurrency);
  const [chip, setChip] = useState<number | "other">(AMOUNT_CHIPS[homeCurrency][1]);
  const [other, setOther] = useState("");

  const otherNum = Number(other.replace(/,/g, ""));
  const amount = chip === "other" ? (Number.isFinite(otherNum) && otherNum > 0 ? otherNum : 0) : chip;
  const ill = illustrate(currency, amount, homeCurrency === "NGN" ? "home" : "diaspora");
  const acct = SOCIETY_ACCOUNTS[currency];
  const sym = CURRENCY_SYMBOL[currency];

  const pickCurrency = (c: Currency) => {
    setCurrency(c);
    setChip(AMOUNT_CHIPS[c][1]);
    setOther("");
  };

  const copy = async () => {
    const text = [
      `Bank: ${acct.bank}`,
      `Account name: ${acct.accountName}`,
      `Account number: ${acct.accountNumber}`,
      acct.extra ? `${acct.extra.label}: ${acct.extra.value}` : null,
      `Reference: ${memberNo}`,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied");
    } catch {
      toast("Couldn’t copy automatically — please select the details and copy them.", "warn");
    }
  };

  return (
    <div className="mx-auto max-w-[1240px] px-[clamp(16px,4vw,28px)] pt-[clamp(24px,4vw,44px)]">
      <h1 className="m-0 text-[clamp(32px,4.6vw,46px)] leading-[1.1] text-forest-800">Buy shares</h1>
      <p className="m-0 mt-3 max-w-[46em] text-[16.5px]">
        Pay from your own bank into HomeBridge&rsquo;s own account. Always use your member number as the reference — that is how we
        know it is yours.
      </p>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid min-w-0 content-start gap-6">
          {/* Choose currency and amount */}
          <Card>
            <fieldset className="m-0 border-0 p-0">
              <legend className="p-0 text-[15px] font-semibold text-ink">I am paying in</legend>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {CURRENCIES.map((c) => (
                  <label key={c.id} className={`${chipBase} cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${currency === c.id ? chipOn : chipOff}`}>
                    <input
                      type="radio"
                      name={`${id}-cur`}
                      value={c.id}
                      checked={currency === c.id}
                      onChange={() => pickCurrency(c.id)}
                      className="sr-only"
                    />
                    {c.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="m-0 mt-6 border-0 p-0">
              <legend className="p-0 text-[15px] font-semibold text-ink">Amount this month</legend>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {AMOUNT_CHIPS[currency].map((a) => (
                  <label key={a} className={`${chipBase} cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${chip === a ? chipOn : chipOff}`}>
                    <input type="radio" name={`${id}-amt`} checked={chip === a} onChange={() => setChip(a)} className="sr-only" />
                    {formatMoney(currency, a, false)}
                  </label>
                ))}
                <label className={`${chipBase} cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${chip === "other" ? chipOn : chipOff}`}>
                  <input type="radio" name={`${id}-amt`} checked={chip === "other"} onChange={() => setChip("other")} className="sr-only" />
                  Other
                </label>
              </div>
              {chip === "other" && (
                <div className="mt-4">
                  <label htmlFor={`${id}-other`} className="block text-[14.5px] font-medium text-ink">
                    Other amount ({sym})
                  </label>
                  <div className="mt-1.5 flex max-w-[240px] items-center rounded-xl border border-line-strong bg-paper focus-within:border-forest-800">
                    <span aria-hidden="true" className="pl-4 font-semibold text-muted">
                      {sym}
                    </span>
                    <input
                      id={`${id}-other`}
                      inputMode="decimal"
                      autoComplete="off"
                      value={other}
                      onChange={(e) => setOther(e.target.value.replace(/[^\d.,]/g, ""))}
                      placeholder="0"
                      className="min-h-12 w-full rounded-xl bg-transparent px-2 text-[16px] text-ink focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </fieldset>

            <div className="mt-6 rounded-2xl bg-mist px-5 py-4" aria-live="polite">
              {amount > 0 ? (
                <>
                  <p className="m-0 text-[15px] text-ink">
                    About{" "}
                    <strong className="text-[18px] font-bold text-forest-800">
                      {formatMoney(currency, amount, !Number.isInteger(amount))} → {ill.shares.toLocaleString("en-GB")}{" "}
                      {ill.shares === 1 ? "share" : "shares"}
                    </strong>{" "}
                    at {formatNaira(SHARE_PRICE_NGN)} each
                    {currency !== "NGN" && <span className="text-muted"> (≈ {formatNaira(ill.naira)})</span>}
                  </p>
                  {ill.credit > 0 && (
                    <p className="m-0 mt-1.5 text-[14.5px]">
                      {formatNaira(ill.credit)} is less than one share, so it&rsquo;s kept as unallocated credit and carried to your next payment.
                    </p>
                  )}
                  <p className="m-0 mt-1.5 text-[13.5px] text-muted">
                    {currency === "NGN"
                      ? "Shares are issued once the bank confirms your payment."
                      : "Converted to naira at the bank rate on the day received. Example rate only."}
                  </p>
                </>
              ) : (
                <p className="m-0 text-[15px]">Enter an amount to see roughly how many shares it buys.</p>
              )}
            </div>
            {ill.belowMinimum && (
              <p role="note" className="m-0 mt-3 rounded-2xl border border-gold/60 bg-butter px-5 py-3 text-[14.5px] text-ink">
                This is below the {formatMoney(ill.min.currency, ill.min.amount, false)} monthly minimum
                {currency !== ill.min.currency ? " (at the example rate)" : ""}. That&rsquo;s fine as a top-up — just make sure the month
                adds up to at least {formatMoney(ill.min.currency, ill.min.amount, false)} in total.
              </p>
            )}
          </Card>

          {/* Account details */}
          <section aria-labelledby="acct-h" className="rounded-[22px] bg-forest-800 p-[clamp(18px,3vw,28px)] text-cream">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 id="acct-h" className="m-0 text-[24px] text-cream">
                Pay into this account
              </h2>
              <p className="m-0 inline-flex items-center gap-1.5 text-[14px] text-on-dark">
                <ShieldIcon size={16} />
                Account in the Society&rsquo;s name · two signatories
              </p>
            </div>
            <dl className="m-0 mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
              {[
                ["Bank", acct.bank],
                ["Account name", acct.accountName],
                ["Account number", acct.accountNumber],
                ...(acct.extra ? [[acct.extra.label, acct.extra.value]] : []),
              ].map(([k, v]) => (
                <div key={k} className="min-w-0">
                  <dt className="text-[12px] font-semibold tracking-[0.14em] text-gold uppercase">{k}</dt>
                  <dd className="m-0 mt-1 text-[17px] font-semibold break-words text-cream">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gold px-5 py-4 text-forest-950">
              <div className="min-w-0">
                <p className="m-0 text-[12px] font-bold tracking-[0.14em] uppercase">Your reference — always</p>
                <p className="m-0 mt-0.5 text-[clamp(20px,3vw,26px)] font-bold tracking-[0.06em] break-all">{memberNo}</p>
              </div>
              <button
                type="button"
                onClick={copy}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-cream hover:bg-forest-950"
              >
                <ClipboardIcon size={18} />
                Copy details
              </button>
            </div>
            <p className="m-0 mt-4 text-[14px] text-on-dark">
              Never pay in cash or to any person&rsquo;s account, even if asked. HomeBridge will never message you a different account.
            </p>
          </section>

          <ReceiptUpload memberNo={memberNo} currency={currency} amount={amount} thisMonth={thisMonth} proofs={proofs} />
        </div>

        {/* Side column */}
        <div className="grid min-w-0 content-start gap-6">
          {fee && (
            <Card as="section" aria-labelledby="fee-h" className="p-6!">
              <h2 id="fee-h" className="eyebrow">
                Joining fee
              </h2>
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="m-0 text-[24px] font-bold text-ink">
                  {homeCurrency === "NGN" ? formatNaira(JOINING_FEE.ngn) : formatMoney("GBP", JOINING_FEE.gbp, false)}
                </p>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12.5px] font-bold tracking-wide ${
                    fee.verified ? "bg-mist text-forest-800" : "bg-butter text-gold-ink"
                  }`}
                >
                  {fee.verified && <CheckIcon size={13} />}
                  {fee.verified ? "PAID" : "BEING CHECKED"}
                </span>
              </div>
              <p className="m-0 mt-2 text-[14.5px]">
                {fee.method}
                {fee.datePaid ? ` · ${fee.datePaid}` : ""} · paid to {JOINING_FEE.payee} (manager). One-off, not a share.
              </p>
            </Card>
          )}

          <Card as="section" aria-labelledby="recent-h" className="p-6!">
            <h2 id="recent-h" className="eyebrow">
              Recent payments
            </h2>
            {recent.length ? (
              <ul className="m-0 mt-3 list-none p-0">
                {recent.map((c) => (
                  <li key={c.receiptNo} className="flex items-start justify-between gap-3 border-b border-line py-3 last:border-0 last:pb-0">
                    <div className="min-w-0 text-[15px]">
                      <p className="m-0 text-ink">{c.period}</p>
                      <p className="m-0 text-[13.5px] text-muted">
                        {c.paidAt} · {c.receiptNo}
                      </p>
                    </div>
                    <p className="m-0 font-semibold text-ink tabular-nums">{c.amount}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 mt-3 text-[14.5px] text-muted">No payments recorded yet. Your first one will show here with its receipt.</p>
            )}
          </Card>

          <aside className="rounded-[22px] bg-cream p-6">
            <h2 className="m-0 font-sans text-[16px] font-semibold text-forest-800">Set it and forget it</h2>
            <p className="m-0 mt-1.5 text-[14.5px]">
              A monthly standing order from your bank keeps you on track. Use the same account and reference.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

function ReceiptUpload({
  memberNo,
  currency,
  amount,
  thisMonth,
  proofs,
}: {
  memberNo: string;
  currency: Currency;
  amount: number;
  thisMonth: string;
  proofs: ContributionsView["proofs"];
}) {
  const id = useId();
  const today = new Date().toISOString().slice(0, 10);
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [f, setF] = useState({ amount: "", currency: currency as string, paidOn: today, bankRef: "" });
  // The month or months this payment is for. A member can pay ahead, e.g. ₦15,000 for January–March.
  const [months, setMonths] = useState<string[]>([thisMonth]);
  const monthChoices = Array.from({ length: 13 }, (_, i) => addMonths(thisMonth, i - 1)); // last month to 11 months ahead
  const toggleMonth = (p: string) => setMonths((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p].sort()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const start = () => {
    // Start the form with what the member picked above, so it is usually just "attach and send".
    setF({ amount: amount > 0 ? String(amount) : "", currency, paidOn: today, bankRef: "" });
    setMonths([thisMonth]);
    setError("");
    setDone(false);
    setOpen(true);
  };

  const choose = (file: File | null) => {
    setError("");
    setFile(null);
    if (!file) return;
    if (!ACCEPT.includes(file.type) && !/\.(pdf|jpe?g|png|webp|heic)$/i.test(file.name)) {
      setError("Please choose a photo (JPG, PNG, WebP, HEIC) or a PDF.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`That file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${Math.round(MAX_BYTES / 1024 / 1024)} MB.`);
      return;
    }
    setFile(file);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.amount) return setError("Enter the amount you paid.");
    if (!months.length) return setError("Choose the month or months this payment is for.");
    if (!file) return setError(error || "Choose your receipt first.");
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      Object.entries(f).forEach(([k, v]) => body.append(k, v));
      body.append("periods", months.join(","));
      body.append("file", file);
      const res = await fetch("/api/member/payment-proof", { method: "POST", body });
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !d.ok) throw new Error(d.error || "We could not send that. Please try again.");
      setDone(true);
      setOpen(false);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      // Show it in the list below with its status.
      setTimeout(() => window.location.reload(), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not send that. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const field = "mt-1.5 min-h-11 w-full rounded-xl border border-line-strong bg-paper px-3 text-[15px] text-ink focus:border-forest-800 focus:outline-none";
  const lbl = "block text-[14.5px] font-medium text-ink";

  return (
    <Card aria-labelledby={`${id}-h`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="m-0 min-w-0 flex-1 basis-[20em] text-[15.5px]">
          <strong id={`${id}-h`} className="font-semibold text-forest-800">
            Paid already?
          </strong>{" "}
          Send your bank receipt. The Treasurer checks it against the bank statement and you get a receipt by email. Sent by the 7th, it
          counts as on time.
        </p>
        {!open && currency !== "EUR" && (
          <button type="button" className={btnPrimary} onClick={start} aria-expanded={false} aria-controls={`${id}-form`}>
            I&rsquo;ve paid — upload receipt
          </button>
        )}
      </div>
      {!open && currency === "EUR" && (
        <p className="m-0 mt-4 text-[15px] text-muted">
          Paid in euros? Please email your bank receipt to info@homebridgecooperative.org with your member number {memberNo}. Euro
          receipts can&rsquo;t be uploaded here yet.
        </p>
      )}
      {done && (
        <p role="status" className="m-0 mt-4 inline-flex items-center gap-1.5 text-[15px] font-medium text-forest-800">
          <CheckIcon size={16} />
          Thank you. Your receipt has been sent to the Treasurer.
        </p>
      )}
      {open && (
        <form id={`${id}-form`} onSubmit={(e) => void submit(e)} noValidate className="mt-5 border-t border-line pt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={lbl}>
              Amount paid
              <input
                value={f.amount}
                inputMode="decimal"
                onChange={(e) => setF({ ...f, amount: e.target.value.replace(/[^\d.]/g, "") })}
                className={field}
              />
            </label>
            <label className={lbl}>
              Currency
              <select value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })} className={field}>
                {PROOF_CURRENCIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="m-0 min-w-0 border-0 p-0 sm:col-span-2">
              <legend className={lbl}>Which month or months is this payment for?</legend>
              <p className="m-0 mt-0.5 text-[13.5px] text-muted">Tick every month it covers. Paying ahead is fine, for example January, February and March.</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {monthChoices.map((p, i) => {
                  const on = months.includes(p);
                  const showYear = i === 0 || p.endsWith("-01");
                  return (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleMonth(p)}
                      className={`inline-flex min-h-10 items-center gap-1 rounded-full border px-3.5 text-[14px] font-semibold ${
                        on ? "border-forest-800 bg-forest-800 text-cream" : "border-line-strong bg-paper text-ink hover:border-forest-800"
                      }`}
                    >
                      {on ? <CheckIcon size={14} /> : null}
                      {shortMonth(p)}
                      {showYear ? <span className={on ? "text-cream/80" : "text-muted"}>{p.slice(0, 4)}</span> : null}
                    </button>
                  );
                })}
              </div>
              <MonthsSummary months={months} amount={Number(f.amount) || 0} currency={f.currency as Currency} />
            </fieldset>
            <label className={lbl}>
              Date you paid
              <input type="date" value={f.paidOn} max={today} onChange={(e) => setF({ ...f, paidOn: e.target.value })} className={field} />
            </label>
            <label className={`${lbl} sm:col-span-2`}>
              Bank reference (optional)
              <input value={f.bankRef} onChange={(e) => setF({ ...f, bankRef: e.target.value })} className={field} />
            </label>
          </div>

          <label htmlFor={`${id}-file`} className="mt-5 block text-[15px] font-semibold text-ink">
            Your bank receipt or screenshot
          </label>
          <p id={`${id}-hint`} className="m-0 mt-0.5 text-[13.5px] text-muted">
            Photo or PDF, up to {Math.round(MAX_BYTES / 1024 / 1024)} MB. Make sure the reference {memberNo} is visible.
          </p>
          <input
            ref={inputRef}
            id={`${id}-file`}
            type="file"
            accept={ACCEPT.join(",")}
            aria-describedby={`${id}-hint${error ? ` ${id}-err` : ""}`}
            aria-invalid={error ? true : undefined}
            onChange={(e) => choose(e.target.files?.[0] ?? null)}
            className="mt-3 block w-full max-w-full text-[15px] text-body file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-forest-800 file:bg-paper file:px-5 file:font-semibold file:text-forest-800 hover:file:bg-mist"
          />
          {file && (
            <p className="m-0 mt-2 inline-flex items-center gap-1.5 text-[14.5px] font-medium text-forest-800">
              <CheckIcon size={16} />
              {file.name} · {(file.size / 1024).toFixed(0)} KB
            </p>
          )}
          {error && (
            <p id={`${id}-err`} role="alert" className="m-0 mt-2 text-[14.5px] font-medium text-danger">
              {error}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? "Sending…" : "Send receipt"}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setFile(null);
                setError("");
              }}
              className="inline-flex min-h-11 items-center px-3 font-semibold text-forest-800 underline underline-offset-[3px]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {proofs.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="m-0 font-sans text-[14.5px] font-semibold text-ink">Receipts you sent</h3>
          <ul className="m-0 mt-2 list-none p-0">
            {proofs.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2.5 last:border-0">
                <span className="text-[14.5px] text-ink">
                  {p.amount} · {p.period} <span className="text-muted">· sent {p.sentAt}</span>
                  {p.status === "rejected" && p.reason ? <span className="block text-[13.5px] text-danger">{p.reason}</span> : null}
                </span>
                <span className={`rounded-full px-3 py-1 text-[12.5px] font-bold ${PROOF_TONE[p.status]}`}>{PROOF_LABEL[p.status]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

/** "3 months: January, February and March 2027 · ₦5,000 a month", with a gentle warning below the minimum. */
function MonthsSummary({ months, amount, currency }: { months: string[]; amount: number; currency: Currency }) {
  if (!months.length) return <p className="m-0 mt-2 text-[14px] font-medium text-danger">Choose at least one month.</p>;
  const each = amount > 0 ? splitAmount(amount, months.length, currency === "NGN")[0] : 0;
  const min = currency === "NGN" ? MIN_MONTHLY.ngn : currency === "GBP" ? MIN_MONTHLY.gbp : currency === "USD" ? MIN_MONTHLY.usd : 0;
  const sym = CURRENCY_SYMBOL[currency];
  const fmt = (v: number) => `${sym}${v.toLocaleString("en-GB", { maximumFractionDigits: currency === "NGN" ? 0 : 2 })}`;
  return (
    <p className="m-0 mt-2 text-[14px] text-body">
      <strong className="font-semibold text-ink">
        {months.length} month{months.length === 1 ? "" : "s"}:
      </strong>{" "}
      {periodsLabel(months)}
      {months.length > 1 && each > 0 ? ` · ${fmt(each)} a month` : ""}
      {min > 0 && each > 0 && each < min ? (
        <span className="block text-[13.5px] font-medium text-gold-ink">
          That is less than the {fmt(min)} monthly minimum for each month. You can still send it; the Treasurer will check it.
        </span>
      ) : null}
    </p>
  );
}
