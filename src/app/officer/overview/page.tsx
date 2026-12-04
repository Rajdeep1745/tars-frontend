"use client";
import { MetricCard } from "@/components/metric-card";

import {
  ChallanTable,
  Empty,
  Panel,
  sectionRoutes,
  useOfficerWorkspace,
} from "@/app/officer/_components/workspace";
export default function Page() {
  const { renderShell, overview, router } = useOfficerWorkspace({
    section: "Overview",
  });
  return renderShell(
    <>
      <p className="max-w-2xl leading-7 text-[var(--color-muted)]">
        Search registered vehicles, verify documents, and issue traceable
        e-challans within {overview?.officer.area ?? "your assigned area"}.
      </p>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {overview?.metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </div>
      <div className="mt-8 grid gap-6 2xl:grid-cols-[1.3fr_.7fr]">
        <Panel title="Recent Enforcement Records">
          {overview?.recent.length ? (
            <ChallanTable records={overview.recent} />
          ) : (
            <Empty>No challans have been issued yet.</Empty>
          )}
        </Panel>
        <Panel title="Field actions">
          <div className="grid gap-3">
            <button
              onClick={() => router.push(sectionRoutes["Vehicle details"])}
              className="min-h-12 rounded-lg bg-[var(--color-wine-900)] px-4 text-left font-bold text-white transition hover:bg-[var(--color-wine-950)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
            >
              Search and verify vehicle
            </button>
            <button
              onClick={() => router.push(sectionRoutes["Issue challan"])}
              className="min-h-12 rounded-lg border border-[var(--color-border)] px-4 text-left font-bold text-[var(--color-wine-900)] transition hover:bg-[var(--color-cream-50)]"
            >
              Issue e-challan
            </button>
          </div>
        </Panel>
      </div>
    </>,
  );
}
