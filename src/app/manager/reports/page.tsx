"use client";
import { NotificationBell } from "@/components/notifications";
import { MetricCard } from "@/components/metric-card";

import {
  Panel,
  Rows,
  statusLabels,
  useManagerWorkspace,
} from "@/app/manager/_components/workspace";
export default function Page() {
  const { renderShell, overview, challans, report } = useManagerWorkspace({
    section: "Reports",
  });
  return renderShell(
    <>
      <div className="relative pr-16 mb-6">
        <NotificationBell role="manager" className="absolute right-0 top-7" />
        <p className="text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-rose-700)]">
          Jurisdiction data
        </p>
        <h1 className="mt-2 font-serif text-[34px] font-semibold tracking-tight text-[var(--color-wine-950)]">
          {report?.area.name ?? overview?.manager.area} report
        </h1>
        <p className="mt-1 text-[15px] text-[var(--color-muted)]">
          Live challans, payments, violations, and officer activity for your
          assigned area.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
        {report &&
          (
            [
              ["Challans issued", report.summary.challans],
              ["Fines imposed", `₹${report.summary.finesImposed}`],
              ["Fines collected", `₹${report.summary.finesCollected}`],
              ["Outstanding fines", `₹${report.summary.outstanding}`],
              ["Total violations", report.summary.totalViolations],
              ["Pending payments", report.summary.pendingPayments],
            ] as const
          ).map(([label, value]) => (
            <MetricCard key={label} label={label} value={value} />
          ))}
      </div>
      <div className="mt-7 grid gap-5 2xl:grid-cols-3">
        <Panel title="Violations by type">
          <Rows
            empty="No violation data."
            items={
              report?.violationRows.map((row) => (
                <div key={row.label} className="flex justify-between gap-3">
                  <span>{row.label}</span>
                  <strong>{row.value}</strong>
                </div>
              )) ?? []
            }
          />
        </Panel>
        <Panel title="Payment status">
          <Rows
            empty="No payment data."
            items={
              report?.paymentRows.map((row) => (
                <div key={row.label} className="flex justify-between">
                  <span>{statusLabels[row.label] ?? row.label}</span>
                  <strong>{row.value}</strong>
                </div>
              )) ?? []
            }
          />
        </Panel>
        <Panel title="Challans by officer">
          <Rows
            empty="No officer activity in this area."
            items={
              report?.officerRows.map((row) => (
                <div key={row.label} className="flex justify-between gap-3">
                  <span>{row.label}</span>
                  <strong>{row.value}</strong>
                </div>
              )) ?? []
            }
          />
        </Panel>
      </div>
    </>,
  );
}
