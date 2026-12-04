"use client";
import { NotificationBell } from "@/components/notifications";
import { faArrowRight, faUserTie } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";

import {
  Audit,
  AuditList,
  Overview,
  tabRoutes,
  useAdminConsole,
} from "@/app/admin/_components/workspace";
export default function Page() {
  const { renderShell, overview, audit } = useAdminConsole({ tab: "Overview" });
  return renderShell(
    <OverviewPanel
      metrics={overview?.metrics ?? []}
      assignmentSummary={overview?.assignmentSummary}
      audit={overview?.recentAudit ?? []}
    />,
  );
}
function OverviewPanel({
  metrics,
  assignmentSummary,
  audit,
}: {
  metrics: Overview["metrics"];
  assignmentSummary?: Overview["assignmentSummary"];
  audit: Audit[];
}) {
  const valueFor = (label: string) =>
    metrics.find((metric) => metric.label === label)?.value ?? "0";

  return (
    <div className="space-y-7">
      <header className="relative flex flex-col gap-3 border-b border-[var(--color-border)] pb-7 pr-16">
        <NotificationBell role="admin" className="absolute right-0 top-7" />
        <p className="text-[15px] font-bold uppercase tracking-[0.16em] text-[var(--color-rose-700)]">
          Administration workspace
        </p>
        <h1 className="font-serif text-[38px] font-semibold tracking-tight text-[var(--color-wine-950)] sm:text-[44px]">
          Overview
        </h1>
        <p className="max-w-2xl text-[16px] leading-7 text-[var(--color-muted)]">
          Keep violation policy current, maintain area coverage, and review the
          latest administrative changes.
        </p>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]">
        <section className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-white shadow-[0_14px_36px_#0b2d3f0a]">
          <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
            <div>
              <p className="mb-5 text-[15px] font-bold uppercase tracking-[0.14em] text-[var(--color-rose-700)]">
                Violation catalogue
              </p>
              <div className="flex items-baseline gap-3">
                <strong className="font-serif text-[64px] font-semibold leading-none text-[var(--color-wine-950)]">
                  {valueFor("Active violation types")}
                </strong>
                <span className="text-[16px] font-semibold text-[var(--color-wine-900)]">
                  active types
                </span>
              </div>
              <p className="mt-4 max-w-md text-[15px] leading-6 text-[var(--color-muted)]">
                Available to officers for new e-challans today.
              </p>
            </div>
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--color-wine-900)] px-4 py-2.5 text-[15px] font-bold text-white transition hover:bg-[var(--color-wine-800)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] focus-visible:ring-offset-2"
              href={tabRoutes["Violation types"]}
            >
              Manage types
              <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
            </Link>
          </div>
          <div className="grid border-t border-[var(--color-border)] bg-[var(--color-cream-50)] sm:grid-cols-2">
            <div className="border-b border-[var(--color-border)] p-6 sm:border-b-0 sm:border-r">
              <strong className="block font-serif text-[30px] text-[var(--color-wine-900)]">
                {valueFor("Scheduled violation types")}
              </strong>
              <span className="text-[15px] font-semibold text-[var(--color-ink)]">
                Scheduled
              </span>
              <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                Effective on a future date
              </p>
            </div>
            <div className="p-6">
              <strong className="block font-serif text-[30px] text-[var(--color-wine-900)]">
                {valueFor("Deactivated violation types")}
              </strong>
              <span className="text-[15px] font-semibold text-[var(--color-ink)]">
                Deactivated
              </span>
              <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                Unavailable for new challans
              </p>
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl bg-[linear-gradient(155deg,var(--color-wine-950),var(--color-wine-900)_65%,var(--color-rose-700))] p-6 text-white shadow-[0_18px_36px_#0b2d3f24] sm:p-8">
          <div>
            <span className="grid size-12 place-items-center rounded-xl bg-white/15 text-[20px] text-[var(--color-cream-100)]">
              <FontAwesomeIcon icon={faUserTie} aria-hidden="true" />
            </span>
            <p className="mt-8 text-[15px] font-bold uppercase tracking-[0.14em] text-[var(--color-blush-300)]">
              Manager accounts
            </p>
            <div className="mt-4 flex items-baseline gap-3">
              <strong className="font-serif text-[64px] font-semibold leading-none">
                {assignmentSummary?.assigned ?? "0"}
              </strong>
              <span className="text-[16px] font-semibold">
                assigned managers
              </span>
            </div>
            <p className="mt-5 max-w-sm text-[15px] leading-6 text-white/80">
              {assignmentSummary?.scheduled ?? "0"} scheduled for a future date.
              Review and update the areas assigned to manager accounts.
            </p>
          </div>
          <Link
            className="mt-8 inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-white/40 px-4 py-2.5 text-[15px] font-bold transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            href={tabRoutes["Area managers"]}
          >
            Manage area managers
            <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
          </Link>
        </section>
      </div>

      <section className="rounded-2xl border border-[var(--color-border)] bg-white p-6 shadow-[0_14px_36px_#0b2d3f0a] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-border)] pb-5">
          <div>
            <p className="text-[15px] font-bold uppercase tracking-[0.14em] text-[var(--color-rose-700)]">
              Recent activity
            </p>
            <h2 className="mt-2 font-serif text-[27px] font-semibold text-[var(--color-wine-900)]">
              Administration log
            </h2>
          </div>
          <Link
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-[15px] font-bold text-[var(--color-rose-700)] transition hover:bg-[var(--color-cream-100)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
            href={tabRoutes["Audit trail"]}
          >
            View full log
            <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
          </Link>
        </div>
        {audit.length ? (
          <AuditList audit={audit} />
        ) : (
          <p className="py-7 text-[15px] text-[var(--color-muted)]">
            Configuration changes will appear here with their actor and
            timestamp.
          </p>
        )}
      </section>
    </div>
  );
}
