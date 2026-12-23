/**
 * Forgets every payment-reminder email recorded for months before payments start (January 2027),
 * so January begins clean: day-1 "due" emails go out on 1 January and nobody carries a December
 * "overdue" or "months in a row" count into the new year.
 *
 *   node scripts/reset-payment-reminders.mjs          # shows what would be cleared, changes nothing
 *   node scripts/reset-payment-reminders.mjs --yes    # clears it
 *
 * Only the record of which reminder emails were sent is cleared. Contributions, receipts, proofs and
 * holidays are never touched. Reads MONGODB_URI from the environment or a .env file. Run it against
 * the live database (Bilal's MONGODB_URI) to reset the live site.
 */

import { readFileSync } from "node:fs";
import { MongoClient } from "mongodb";

/** The env files Next.js itself would read, in the order it reads them. */
const ENV_FILES = [".env.local", ".env.development.local", ".env.development", ".env"];

function loadEnv() {
  if (process.env.MONGODB_URI) return [];
  const read = [];
  for (const name of ENV_FILES) {
    try {
      const text = readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
      read.push(name);
      for (const line of text.split("\n")) {
        const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    } catch {
      // Not present; try the next one.
    }
  }
  return read;
}

const START = "2027-01"; // keep in step with CONTRIBUTIONS_START in lib/settings.ts
const FIELDS = ["paymentCycle", "contributionReminders", "paymentEmails"];

const files = loadEnv();
const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("No MONGODB_URI found (looked in the environment and " + (files.length ? files.join(", ") : "no .env files") + ").");
  process.exit(1);
}
const apply = process.argv.includes("--yes");
const client = new MongoClient(uri);
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB ?? "homebridge");
  const members = db.collection("members");
  const cursor = members.find({ $or: FIELDS.map((f) => ({ [f]: { $exists: true } })) }, { projection: Object.fromEntries(FIELDS.map((f) => [f, 1]).concat([["fullName", 1], ["membership.memberNo", 1]])) });
  let people = 0;
  let entries = 0;
  for await (const m of cursor) {
    const unset = {};
    for (const f of FIELDS) for (const period of Object.keys(m[f] ?? {})) if (period < START) unset[`${f}.${period}`] = "";
    const n = Object.keys(unset).length;
    if (!n) continue;
    people++;
    entries += n;
    console.log(`${m.membership?.memberNo ?? "(no number)"}  ${m.fullName ?? ""}: ${[...new Set(Object.keys(unset).map((k) => k.split(".")[1]))].join(", ")}`);
    if (apply) await members.updateOne({ _id: m._id }, { $unset: unset });
  }
  if (apply) {
    await db.collection("settings").deleteOne({ _id: "payment_digest_last" }).catch(() => {});
    await db.collection("audit_log").insertOne({
      action: "settings.payment_reminders_reset",
      actor: "script",
      subject: "Before January 2027",
      detail: `Payment-reminder history before January 2027 cleared for ${people} member${people === 1 ? "" : "s"} (payments start January 2027)`,
      at: new Date(),
    });
  }
  console.log(people ? `\n${apply ? "Cleared" : "Would clear"} ${entries} record${entries === 1 ? "" : "s"} for ${people} member${people === 1 ? "" : "s"}.` : "Nothing to clear: no reminder history before January 2027.");
  if (!apply && people) console.log("Run again with --yes to clear it.");
} finally {
  await client.close();
}
