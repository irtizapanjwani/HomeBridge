// The public address of the site, for links inside emails.
//
// Every link in every email must open the official HomeBridge domain. A *.vercel.app address is
// never used: those belong to a single deployment, are often behind Vercel's own login, and change
// with every deploy. That is what members kept landing on when SITE_URL was missing on Vercel.
//
// Order: SITE_URL (when it is a real domain, not *.vercel.app) → the address the request came in on,
// but only for local development (localhost) → the official domain.

export const OFFICIAL_SITE = "https://homebridgecooperative.org";

/** The official domain names (with and without www). */
export const OFFICIAL_HOSTS = ["homebridgecooperative.org", "www.homebridgecooperative.org"];

const isVercelHost = (host: string) => host === "vercel.app" || host.endsWith(".vercel.app");
const isLocalHost = (host: string) => host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost");

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/** The configured SITE_URL, unless it is missing, broken or a *.vercel.app address. */
function configuredSite(): string | null {
  const raw = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  if (!raw) return null;
  const host = hostOf(raw);
  if (!host || isVercelHost(host)) return null;
  return raw;
}

export function siteUrl(req?: Request): string {
  const configured = configuredSite();
  if (configured) return configured;
  if (req) {
    const url = new URL(req.url);
    // Local testing keeps working: links in emails sent from `npm run dev` point at your own machine.
    if (isLocalHost(url.hostname.toLowerCase())) return url.origin;
  }
  return OFFICIAL_SITE;
}

/**
 * True when this deployment is the live HomeBridge site, so the daily email jobs may run here.
 * A copy of the project on another Vercel account (a test deploy that shares the database) would
 * otherwise send members a second round of emails with its own *.vercel.app links.
 * VERCEL_PROJECT_PRODUCTION_URL is set by Vercel to the project's main domain. RUN_CRONS=1 forces
 * the jobs on (for example while the live domain is being moved).
 */
export function isLiveDeployment(): boolean {
  if (process.env.RUN_CRONS?.trim() === "1") return true;
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!prod) return true; // not on Vercel, or Vercel did not say: do not block
  return OFFICIAL_HOSTS.includes(prod);
}
