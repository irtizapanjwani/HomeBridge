// Month helpers shared by the server and the member's browser (no server-only imports here).

const LONG = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" });
const SHORT = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

export const isPeriod = (p: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(p);

/** "2027-01" + 2 → "2027-03". */
export function addMonths(period: string, n: number) {
  const [y, m] = period.split("-").map(Number);
  const i = y * 12 + (m - 1) + n;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
}

const at = (p: string) => new Date(`${p}-15T12:00:00Z`);

/** "January 2027". */
export const monthLabel = (p: string) => LONG.format(at(p));
/** "Jan". */
export const shortMonth = (p: string) => SHORT.format(at(p));

/**
 * Several months as people say them: "December 2026", "January, February and March 2027",
 * "December 2026, January 2027".
 */
export function periodsLabel(periods: string[]) {
  const list = [...new Set(periods)].sort();
  if (list.length <= 1) return list.map(monthLabel).join("");
  const byYear = new Map<string, string[]>();
  for (const p of list) byYear.set(p.slice(0, 4), [...(byYear.get(p.slice(0, 4)) ?? []), p]);
  const parts = [...byYear.entries()].map(([year, ps]) => {
    const names = ps.map((p) => MONTH.format(at(p)));
    const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
    return `${joined} ${year}`;
  });
  return parts.join(", ");
}

/** Splits an amount across months: equal shares, whole naira (or pennies/cents), the rest on the last month. */
export function splitAmount(amount: number, months: number, wholeUnits: boolean) {
  const unit = wholeUnits ? 1 : 0.01;
  const each = Math.floor(amount / months / unit) * unit;
  const out = Array.from({ length: months }, () => Math.round(each * 100) / 100);
  out[months - 1] = Math.round((amount - each * (months - 1)) * 100) / 100;
  return out;
}
