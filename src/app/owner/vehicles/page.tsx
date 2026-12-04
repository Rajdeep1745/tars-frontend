"use client";
import Link from "next/link";

import {
  Badge,
  Empty,
  useOwnerWorkspace,
} from "@/app/owner/_components/workspace";
export default function Page() {
  const { renderShell, dashboard } = useOwnerWorkspace({ view: "vehicles" });
  return renderShell(
    <div className="grid max-w-[1500px] gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {!dashboard?.vehicles.length && (
        <Empty text="No vehicles are linked to this account yet." />
      )}
      {dashboard?.vehicles.map((vehicle) => (
        <article
          key={vehicle.id}
          className="rounded-xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#d9f1f3_100%)] p-5 shadow-[0_12px_24px_#0b2d3f0d]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[var(--color-wine-900)]">
                {vehicle.registration}
              </h2>
              <p className="mt-1 text-[var(--color-muted)]">
                {vehicle.make} · {vehicle.type}
              </p>
            </div>
            <Badge status={vehicle.status} />
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={`/owner/challans?vehicleId=${encodeURIComponent(vehicle.id)}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-teal-800 px-4 text-[15px] font-bold text-teal-900 transition hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              View challans
            </Link>
            <Link
              href={`/owner/vehicles/${vehicle.id}/documents`}
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--color-wine-900)] px-4 text-[15px] font-bold text-white transition hover:bg-[var(--color-wine-950)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              View documents
            </Link>
          </div>
        </article>
      ))}
    </div>,
  );
}
