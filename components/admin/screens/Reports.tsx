"use client";

import { DownloadIcon, FileIcon } from "@/components/ui/Icons";
import { Btn, Card, CardTitle, PageHeader, Pill } from "../ui";
import { LiveReports } from "./LiveReports";

/**
 * Reports that cannot be built from real records yet, because the feature behind them does not exist.
 * Shown greyed out, with what is still needed, so nobody downloads made-up figures and the team can
 * see what is left to agree and build. Every other report is in LiveReports, from the database.
 */
const NOT_READY: { name: string; text: string; columns: string[]; needs: string[]; pdf?: boolean }[] = [
  {
    name: "Share register",
    text: "Every share transaction (issues, transfers and withdrawals) with a running balance per member. The statutory share register.",
    columns: ["Txn", "Date", "Member no.", "Type", "Shares", "Naira value", "Payment", "Approved by"],
    needs: [
      "A Board exchange rate setting, so pound and dollar payments can be turned into shares",
      "Share transfers between members, with Board approval",
      "Withdrawals (next card), which take shares off the register",
    ],
    pdf: true,
  },
  {
    name: "Withdrawals",
    text: "Members' requests to withdraw, in notice order, with the payment schedule for each.",
    columns: ["Request", "Member no.", "Shares", "Notice date", "Status", "Instalments", "Decided by"],
    needs: [
      "A withdrawal request form in the member area",
      "Checks for the 3-year holding period and 6 months' notice (bye-laws 12.1 to 12.3)",
      "Board approval and a payment schedule in the back office",
    ],
  },
  {
    name: "Auditor's pack",
    text: "Everything the auditor and the Audit Committee need for the year to 31 December (15.1): one CSV per report plus a contents file.",
    columns: ["Member register", "Share register", "Bank lines", "Contributions", "Joining fees", "Withdrawals", "Audit log"],
    needs: [
      "The Share register and Withdrawals reports beside it",
      "Until then, “Download all (Excel)” in Board reports gives every report that is ready",
    ],
  },
];

const NOT_READY_REASON = "Not ready yet: this feature still needs to be built.";

export function ReportsScreen() {
  return (
    <>
      <PageHeader live title="Reports and exports" subtitle="CSV for spreadsheets and Excel · built from the live records each time this screen opens" />

      <LiveReports />

      <section className="mt-6 flex flex-col gap-4">
        <div>
          <h2 className="m-0 flex items-center gap-2 font-display text-[22px] font-bold text-forest-800">
            Not ready yet <Pill tone="warm">To build</Pill>
          </h2>
          <p className="m-0 text-[13.5px] text-muted">
            These reports need features that are not built yet. Each card lists what is still needed.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {NOT_READY.map((r) => (
            <Card key={r.name} className="flex flex-col gap-2.5 border-dashed p-5" aria-disabled="true">
              <CardTitle aside={<Pill tone="warm">Not ready</Pill>}>{r.name}</CardTitle>
              <p className="m-0 text-[14px] text-body">{r.text}</p>
              <p className="m-0 line-clamp-2 text-[12.5px] text-muted">{r.columns.join(" · ")}</p>
              <div className="rounded-xl bg-[#F6EFDD] px-3.5 py-3">
                <p className="m-0 text-[13px] font-semibold text-forest-800">Still needed</p>
                <ul className="m-0 mt-1 flex list-disc flex-col gap-0.5 pl-5 text-[13px] text-body">
                  {r.needs.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                <Btn size="sm" variant="primary" disabled title={NOT_READY_REASON}>
                  <DownloadIcon size={15} /> CSV
                </Btn>
                <Btn size="sm" disabled title={NOT_READY_REASON}>
                  <DownloadIcon size={15} /> Excel
                </Btn>
                {r.pdf ? (
                  <Btn size="sm" disabled title={NOT_READY_REASON}>
                    <FileIcon size={15} /> PDF (print)
                  </Btn>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
