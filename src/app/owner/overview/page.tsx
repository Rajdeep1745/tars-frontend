"use client";
import Link from "next/link";

import {
  Badge,
  date,
  Empty,
  money,
  useOwnerWorkspace,
} from "@/app/owner/_components/workspace";
export default function Page() {
  const { renderShell, dashboard, outstandingTotal, unpaidChallans } =
    useOwnerWorkspace({ view: "dashboard" });
  return renderShell(
    dashboard ? (
      <div className="grid gap-6">
        <section
          className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]"
          aria-label="Account summary"
        >
          <div className="rounded-2xl bg-[var(--color-wine-900)] p-6 text-white shadow-[0_18px_32px_#0b2d3f24] sm:p-8">
            <p className="text-[15px] font-semibold uppercase tracking-[0.12em] text-teal-100">
              Needs your attention
            </p>
            <p className="mt-3 text-[32px] font-bold leading-tight sm:text-[40px]">
              {money(String(outstandingTotal))}
            </p>
            <p className="mt-2 text-[16px] text-teal-50">
              {unpaidChallans.length} unpaid{" "}
              {unpaidChallans.length === 1 ? "challan" : "challans"} across your
              vehicles
            </p>
            <Link
              href="/owner/challans"
              className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-white px-5 text-[15px] font-bold text-[var(--color-wine-900)] transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Review challans
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <Link
              href="/owner/vehicles"
              className="flex min-h-28 items-center justify-between rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-[0_12px_24px_#0b2d3f0d] transition hover:border-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              <span>
                <span className="block text-[15px] text-[var(--color-muted)]">
                  My vehicles
                </span>
                <strong className="mt-1 block text-[28px] text-[var(--color-wine-900)]">
                  {dashboard.vehicles.length}
                </strong>
              </span>
              <span aria-hidden="true" className="text-2xl text-teal-800">
                →
              </span>
            </Link>
            <Link
              href="/owner/notifications"
              className="flex min-h-28 items-center justify-between rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-[0_12px_24px_#0b2d3f0d] transition hover:border-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              <span>
                <span className="block text-[15px] text-[var(--color-muted)]">
                  Unread notifications
                </span>
                <strong className="mt-1 block text-[28px] text-[var(--color-wine-900)]">
                  {dashboard.metrics.find(
                    (metric) => metric.label === "Unread notifications",
                  )?.value ?? "0"}
                </strong>
              </span>
              <span aria-hidden="true" className="text-2xl text-teal-800">
                →
              </span>
            </Link>
          </div>
        </section>
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
          <section
            aria-labelledby="recent-challans-title"
            className="rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-[0_12px_24px_#0b2d3f0d] sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="recent-challans-title"
                className="text-xl font-bold text-[var(--color-wine-900)]"
              >
                Recent challans
              </h2>
              <Link
                href="/owner/challans"
                className="min-h-11 content-center text-[15px] font-bold text-teal-800 hover:underline"
              >
                View all challans
              </Link>
            </div>
            {dashboard.recentChallans.length ? (
              <ul className="mt-3 divide-y divide-[var(--color-border)]">
                {dashboard.recentChallans.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-4"
                  >
                    <div className="min-w-0">
                      <p className="break-words font-bold text-[var(--color-wine-900)]">
                        {item.number}
                      </p>
                      <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                        {dashboard.vehicles.find(
                          (vehicle) => vehicle.id === item.vehicleId,
                        )?.registration ?? "Vehicle"}{" "}
                        · {date(item.issuedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold tabular-nums">
                        {money(item.total)}
                      </span>
                      <Badge status={item.paymentStatus} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 text-[15px] text-[var(--color-muted)]">
                No challans have been issued for your vehicles.
              </p>
            )}
          </section>
          <section
            aria-labelledby="dashboard-vehicles-title"
            className="rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-[0_12px_24px_#0b2d3f0d] sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="dashboard-vehicles-title"
                className="text-xl font-bold text-[var(--color-wine-900)]"
              >
                Your vehicles
              </h2>
              <Link
                href="/owner/vehicles"
                className="min-h-11 content-center text-[15px] font-bold text-teal-800 hover:underline"
              >
                Manage vehicles
              </Link>
            </div>
            {dashboard.vehicles.length ? (
              <ul className="mt-3 divide-y divide-[var(--color-border)]">
                {dashboard.vehicles.slice(0, 4).map((vehicle) => (
                  <li
                    key={vehicle.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-4"
                  >
                    <div>
                      <p className="font-bold text-[var(--color-wine-900)]">
                        {vehicle.registration}
                      </p>
                      <p className="text-[15px] text-[var(--color-muted)]">
                        {vehicle.make} · {vehicle.type}
                      </p>
                    </div>
                    <Link
                      href={`/owner/vehicles/${vehicle.id}/documents`}
                      className="inline-flex min-h-11 items-center rounded-lg border border-teal-700 px-3 text-[15px] font-bold text-teal-900 hover:bg-teal-50"
                    >
                      Documents
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 text-[15px] text-[var(--color-muted)]">
                Add a vehicle to see its documents and challans here.
              </p>
            )}
          </section>
        </div>
      </div>
    ) : (
      <Empty text="Dashboard data is unavailable. Please try again." />
    ),
  );
}
