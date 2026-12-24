"use client";

import { CheckIcon } from "@/components/ui/Icons";
import { CURRENCY_SYMBOL } from "@/lib/member-data";
import { addMonths, periodsLabel, shortMonth, splitAmount } from "@/lib/months";
import { MIN_MONTHLY, type Currency } from "@/lib/settings";

/**
 * "Which month or months is this payment for?": month buttons from last month to 11 months ahead, so a
 * member can pay ahead (e.g. ₦15,000 for January–March). Used by both receipt forms (Pay screen and the
 * dashboard's Contributions card).
 */
export function MonthPicker({
  thisMonth,
  months,
  onChange,
  amount,
  currency,
}: {
  thisMonth: string;
  months: string[];
  onChange: (months: string[]) => void;
  amount: number;
  currency: Currency;
}) {
  const choices = Array.from({ length: 13 }, (_, i) => addMonths(thisMonth, i - 1));
  const toggle = (p: string) => onChange(months.includes(p) ? months.filter((x) => x !== p) : [...months, p].sort());
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0 sm:col-span-2">
      <legend className="block text-[14.5px] font-medium text-ink">Which month or months is this payment for?</legend>
      <p className="m-0 mt-0.5 text-[13.5px] text-muted">Tick every month it covers. Paying ahead is fine, for example January, February and March.</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {choices.map((p, i) => {
          const on = months.includes(p);
          const showYear = i === 0 || p.endsWith("-01");
          return (
            <button
              key={p}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(p)}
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
      <MonthsSummary months={months} amount={amount} currency={currency} />
    </fieldset>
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
