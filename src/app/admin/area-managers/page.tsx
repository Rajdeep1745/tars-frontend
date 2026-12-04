"use client";
import { NotificationBell } from "@/components/notifications";
import { faPenToSquare, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  Area,
  formatDate,
  Manager,
  useAdminConsole,
} from "@/app/admin/_components/workspace";
export default function Page() {
  const { renderShell, setModal, managers, areas } = useAdminConsole({
    tab: "Area managers",
  });
  return renderShell(
    <ManagersPanel
      managers={managers}
      areas={areas}
      onCreate={() => setModal({ kind: "create-manager" })}
      onAssign={() => setModal({ kind: "assign-manager" })}
      onEditArea={(item) => setModal({ kind: "edit-manager-area", item })}
      onDelete={(item) => setModal({ kind: "delete-manager", item })}
    />,
  );
}
function ManagersPanel({
  managers,
  areas,
  onCreate,
  onAssign,
  onEditArea,
  onDelete,
}: {
  managers: Manager[];
  areas: Area[];
  onCreate: () => void;
  onAssign: () => void;
  onEditArea: (item: Manager) => void;
  onDelete: (item: Manager) => void;
}) {
  return (
    <>
      <section className="relative my-[34px] flex items-start justify-between gap-5 pr-16 max-[620px]:block">
        <NotificationBell role="admin" className="absolute right-0 top-0" />
        <div>
          <h2 className="m-0 font-serif text-[25px] font-semibold text-[var(--color-wine-900)]">
            Area manager accounts
          </h2>
          <p className="mt-2 text-[15px] text-[#765566]">
            Review current assignments, clear outdated records, and assign each
            area to one manager.
          </p>
        </div>
        <div className="flex gap-2 max-[620px]:mt-3.5">
          <button
            className="rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
            onClick={onAssign}
          >
            Assign area
          </button>
          <button
            className="rounded-lg bg-[var(--color-wine-900)] px-3.5 py-[11px] text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)]"
            onClick={onCreate}
          >
            + Create manager
          </button>
        </div>
      </section>
      {areas.some((area) => (area.assignedManagers?.length ?? 0) > 1) && (
        <section className="mt-[22px] rounded-[15px] border border-[var(--color-border)] bg-white p-[25px] shadow-sm">
          <h3 className="text-[18px] font-bold text-[var(--color-wine-900)]">
            Areas with multiple open assignments
          </h3>
          <p className="mt-2 text-[15px] text-[var(--color-muted)]">
            Remove stale assignments before applying the new database uniqueness
            rule.
          </p>
          <ul className="mt-3 space-y-2 text-[15px]">
            {areas
              .filter((area) => (area.assignedManagers?.length ?? 0) > 1)
              .map((area) => (
                <li key={area.id}>
                  <strong>{area.name}:</strong>{" "}
                  {area.assignedManagers
                    .map((manager) => manager.name)
                    .join(", ")}
                </li>
              ))}
          </ul>
        </section>
      )}
      <section className="grid gap-4 xl:grid-cols-2 2xl:grid-cols-3">
        {managers.map((manager) => (
          <article
            key={manager.id}
            className="rounded-2xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff,#d9f1f3)] p-5 shadow-[0_12px_24px_#0b2d3f0d]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid size-11 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-wine-950),var(--color-rose-500))] text-[15px] font-bold text-white">
                  {manager.name
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-serif text-[20px] font-bold text-[var(--color-wine-900)]">
                    {manager.name}
                  </h3>
                  <p className="text-[15px] text-[var(--color-muted)]">
                    {manager.mobile}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  className="grid size-11 place-items-center rounded-full border border-[var(--color-border)] bg-white text-[var(--color-wine-900)] transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
                  aria-label={`Edit ${manager.name} area`}
                  onClick={() => onEditArea(manager)}
                >
                  <FontAwesomeIcon icon={faPenToSquare} aria-hidden="true" />
                </button>
                <button
                  className="grid size-11 place-items-center rounded-full border border-red-200 bg-red-50 text-[var(--color-danger)] transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-danger)]"
                  aria-label={`Remove ${manager.name}`}
                  onClick={() => onDelete(manager)}
                >
                  <FontAwesomeIcon icon={faTrash} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-t border-[var(--color-border)] pt-4">
              <div>
                <p className="text-[15px] font-semibold uppercase text-[var(--color-muted)]">
                  Assigned area
                </p>
                <strong className="mt-1 block font-serif text-[18px] text-[var(--color-wine-900)]">
                  {manager.area}
                </strong>
              </div>
              <p className="text-[15px] text-[var(--color-muted)]">
                {manager.activeFrom ? (
                  <>
                    <span
                      className={
                        manager.status === "scheduled"
                          ? "font-bold text-[var(--color-rose-700)]"
                          : "font-bold text-[var(--color-success)]"
                      }
                    >
                      {manager.status === "scheduled" ? "Scheduled" : "Active"}
                    </span>{" "}
                    from {formatDate(manager.activeFrom)}
                  </>
                ) : (
                  "Ready to assign"
                )}
              </p>
            </div>
          </article>
        ))}
      </section>
      {!managers.length && (
        <div className="text-[15px] text-[var(--color-muted)] mt-[22px] rounded-[15px] border border-[var(--color-border)] bg-white p-[25px] shadow-sm">
          No area managers are available. Create an account to assign a
          jurisdiction.
        </div>
      )}
    </>
  );
}
