"use client";
import { NotificationBell } from "@/components/notifications";

import { Area, useAdminConsole } from "@/app/admin/_components/workspace";
export default function Page() {
  const { renderShell, setModal, areas } = useAdminConsole({ tab: "Areas" });
  return renderShell(
    <AreasPanel
      areas={areas}
      onCreate={() => setModal({ kind: "create-area" })}
      onEdit={(item) => setModal({ kind: "edit-area", item })}
    />,
  );
}
function AreasPanel({
  areas,
  onCreate,
  onEdit,
}: {
  areas: Area[];
  onCreate: () => void;
  onEdit: (area: Area) => void;
}) {
  return (
    <div className="space-y-6">
      <header className="relative flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-border)] pb-6 pr-16">
        <NotificationBell role="admin" className="absolute right-0 top-7" />
        <div>
          <p className="text-[15px] font-bold uppercase tracking-[0.14em] text-[var(--color-rose-700)]">
            Jurisdictions
          </p>
          <h1 className="mt-2 font-serif text-[36px] font-semibold text-[var(--color-wine-950)]">
            Areas
          </h1>
          <p className="mt-2 max-w-xl text-[15px] leading-6 text-[var(--color-muted)]">
            Maintain area names, addresses, and availability for manager
            assignments.
          </p>
        </div>
        <button
          className="mt-7 min-h-11 rounded-lg bg-[var(--color-wine-900)] px-3.5 py-[11px] text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)]"
          onClick={onCreate}
        >
          + Add area
        </button>
      </header>
      {areas.length ? (
        <div className="grid gap-4 xl:grid-cols-2 2xl:grid-cols-3">
          {areas.map((area) => (
            <article
              key={area.id}
              className="rounded-2xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff,#d9f1f3)] p-5 shadow-[0_12px_24px_#0b2d3f0d]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="font-serif text-[21px] font-semibold leading-tight text-[var(--color-wine-950)]">
                    {area.name}
                  </h2>
                  <span
                    className={
                      area.isActive
                        ? "mt-2 inline-block rounded-full bg-green-50 px-3 py-1 text-[15px] font-bold text-green-800"
                        : "mt-2 inline-block rounded-full bg-red-50 px-3 py-1 text-[15px] font-bold text-red-800"
                    }
                  >
                    {area.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <button
                  className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
                  onClick={() => onEdit(area)}
                  aria-label={`Edit ${area.name}`}
                >
                  Edit
                </button>
              </div>
              <div className="mt-5 grid gap-4 border-t border-[var(--color-border)] pt-4 text-[15px] sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
                <div className="min-w-0">
                  <p className="font-bold uppercase text-[var(--color-muted)]">
                    Address
                  </p>
                  <p className="mt-1 break-words leading-6 text-[var(--color-wine-900)]">
                    {area.address || "Not added yet"}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="font-bold uppercase text-[var(--color-muted)]">
                    Manager
                  </p>
                  <p className="mt-1 break-words leading-6 text-[var(--color-wine-900)]">
                    {area.assignedManagers.length
                      ? area.assignedManagers[0].name
                      : "Unassigned"}
                  </p>
                  {area.assignedManagers[0] && (
                    <p className="font-semibold text-[var(--color-rose-700)]">
                      {area.assignedManagers[0].status === "scheduled"
                        ? "Scheduled"
                        : "Active"}
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-white p-8 text-[15px] text-[var(--color-muted)]">
          No areas have been added yet.
        </div>
      )}
    </div>
  );
}
