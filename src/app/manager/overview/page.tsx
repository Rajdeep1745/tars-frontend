"use client";
import { NotificationBell } from "@/components/notifications";
import { MetricCard } from "@/components/metric-card";

import {
  Panel,
  Rows,
  sectionRoutes,
  useManagerWorkspace,
} from "@/app/manager/_components/workspace";
export default function Page() {
  const { renderShell, overview, router } = useManagerWorkspace({
    section: "Overview",
  });
  return renderShell(
    <>
      <div className="relative mb-7 flex flex-wrap items-end justify-between gap-4 pr-16">
        <NotificationBell role="manager" className="absolute right-0 top-7" />
        <div>
          <p className="mb-2 text-[15px] font-bold uppercase tracking-[.16em] text-[var(--color-rose-700)]">
            Jurisdiction workspace
          </p>
          <h1 className="font-serif text-[36px] font-semibold leading-tight tracking-tight text-[var(--color-wine-950)] sm:text-[42px]">
            Overview
          </h1>
          <p className="mt-2 max-w-2xl text-[16px] leading-7 text-[var(--color-muted)]">
            Enforcement, team coverage, and appeals in one view.
          </p>
        </div>
        <span className="rounded-full border border-[var(--color-border)] bg-white px-4 py-2 text-[15px] font-semibold text-[var(--color-wine-900)] shadow-sm">
          {overview?.manager.area ?? "Your area"}
        </span>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {overview?.metrics.map((item) => (
          <MetricCard key={item.label} {...item} />
        ))}
      </div>
      <div className="mt-5 relative overflow-hidden rounded-[22px] bg-[linear-gradient(120deg,#071b2b,#0d4453_65%,#126a79)] p-6 text-white shadow-[0_22px_45px_#0b2d3f25] sm:p-8">
        <div
          className="absolute -right-16 -top-24 size-64 rounded-full border border-white/15"
          aria-hidden="true"
        />
        <div
          className="absolute -right-8 -top-16 size-64 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <p className="relative text-[15px] font-semibold uppercase tracking-[.15em] text-[var(--color-blush-300)]">
          Area command
        </p>
        <h2 className="relative mt-3 font-serif text-[27px] font-semibold tracking-tight sm:text-[32px]">
          {overview?.manager.area ?? "Your jurisdiction"}
        </h2>
        <p className="relative mt-2 max-w-xl text-[16px] leading-7 text-[var(--color-cream-100)]">
          Good decisions start with a clear view of your officers, cases, and
          pending reviews.
        </p>
        <button
          onClick={() => router.push(sectionRoutes.Officers)}
          className="relative mt-6 min-h-11 rounded-lg bg-white px-5 text-[15px] font-bold text-[var(--color-wine-900)] transition hover:bg-[var(--color-cream-100)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-wine-900)]"
        >
          Manage officer assignments <span aria-hidden="true">→</span>
        </button>
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-[1.45fr_.85fr]">
        <Panel title="Recent jurisdiction activity">
          <Rows
            empty="No recent activity in this area yet. New challans and appeal decisions will appear here."
            items={
              overview?.recentActivity.map((item, i) => (
                <div
                  key={i}
                  className="flex justify-between gap-4 border-b border-[var(--color-border)] pb-3 last:border-0"
                >
                  <span>{item.label}</span>
                  <time className="whitespace-nowrap text-[15px] text-[var(--color-muted)]">
                    {new Date(item.at).toLocaleDateString("en-IN")}
                  </time>
                </div>
              )) ?? []
            }
          />
        </Panel>

        <Panel title="Quick actions">
          <div className="grid gap-2">
            <button
              onClick={() => router.push(sectionRoutes.Officers)}
              className="min-h-12 rounded-lg bg-[var(--color-wine-900)] px-4 text-left font-bold text-white"
            >
              Manage Police Officers
            </button>
            <button
              onClick={() => router.push(sectionRoutes.Appeals)}
              className="min-h-12 rounded-lg border border-[var(--color-border)] px-4 text-left font-bold text-[var(--color-wine-900)]"
            >
              Review appeals
            </button>
            <button
              onClick={() => router.push(sectionRoutes.Reports)}
              className="min-h-12 rounded-lg border border-[var(--color-border)] px-4 text-left font-bold text-[var(--color-wine-900)]"
            >
              View area reports
            </button>
          </div>
        </Panel>
      </div>
    </>,
  );
}
