// Society-wide settings from the developer brief. In the live system these come from the database and
// can only be changed by two admins (brief: "Bank details editable only with two-admin approval").
// Every value marked "setting" in the bye-laws can be changed by the AGM without code.

export const SOCIETIES = [
  { code: "ED", name: "HomeBridge Cooperative Society Ltd (Edo State)" },
  { code: "FC", name: "HomeBridge Cooperative Society Ltd (FCT)" },
] as const;

/** Bye-law 6.3 / 20.4 (Draft 3): the joining fee is VEKAT's charge, paid to VEKAT. Payee is a setting, not hard-coded. */
export const JOINING_FEE = {
  ngn: 10_000,
  gbp: 10,
  payee: "VEKAT Group Ltd",
  payeeRole: "the cooperative’s appointed manager",
  channels: [
    { id: "stripe", label: "Card · Apple Pay · Google Pay (Stripe)", currencies: ["GBP", "USD", "EUR"] },
    { id: "firstbank", label: "First Bank transfer (naira)", currencies: ["NGN"] },
  ],
} as const;

export const SHARE_PRICE_NGN = 1_000; // bye-law 11.1
export const MIN_MONTHLY = { ngn: 5_000, gbp: 25, usd: 30 }; // bye-law 11.2 (setting); USD minimum confirmed by the client 26 Nov 2026
/**
 * The first month monthly contributions are due (Bilal, 23 Dec 2026: "payments start January 2027").
 * Before it, nobody gets payment reminders or counts as behind. Change this one line to move the start.
 */
export const CONTRIBUTIONS_START = "2027-01";

/** A member's first month due: the month after admission, but never before CONTRIBUTIONS_START. */
export function firstDuePeriod(admittedPeriod: string): string {
  const [y, m] = admittedPeriod.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  return next < CONTRIBUTIONS_START ? CONTRIBUTIONS_START : next;
}
export const FOUNDING_BLOCK = { ngn: 2_000_000, gbp: 1_000 }; // bye-law 5.4 (setting)
export const MAX_HOLDING_SHARE = 0.2; // bye-law 11.3
export const MAX_PROXIES = 5; // bye-law 16.4

/** Bye-law 14.1: the Society's nominated accounts. All UBA, given by the client 17–18 Dec 2026. EUR shows on the Pay screen only for now: contributions, minimums and reports are still NGN/GBP/USD. */
export const SOCIETY_ACCOUNTS = {
  NGN: {
    label: "UBA naira account",
    bank: "UBA",
    accountName: "HomeBridge Cooperative Society",
    accountNumber: "1032102449", // given by the client 17 Dec 2026
    extra: null as null | { label: string; value: string },
  },
  USD: {
    label: "UBA dollar account",
    bank: "UBA",
    accountName: "HomeBridge Cooperative Society",
    accountNumber: "3005275439", // given by the client 18 Dec 2026
    extra: { label: "SWIFT / BIC", value: "UNAFNGLA" }, // UBA head office code; client to confirm with UBA
  },
  GBP: {
    label: "UBA pound account",
    bank: "UBA",
    accountName: "HomeBridge Cooperative Society",
    accountNumber: "3005275460", // given by the client 18 Dec 2026
    extra: { label: "SWIFT / BIC", value: "UNAFNGLA" }, // UBA head office code; client to confirm with UBA
  },
  EUR: {
    label: "UBA euro account",
    bank: "UBA",
    accountName: "HomeBridge Cooperative Society",
    accountNumber: "3005275491", // given by the client 18 Dec 2026
    extra: { label: "SWIFT / BIC", value: "UNAFNGLA" }, // UBA head office code; client to confirm with UBA
  },
} as const;

export type Currency = keyof typeof SOCIETY_ACCOUNTS;

/** Illustration only — real conversions use the bank rate on the day received (bye-law 11.2). */
export const EXAMPLE_RATES: Record<Currency, number> = { NGN: 1, USD: 1_500, GBP: 2_000, EUR: 1_750 };
