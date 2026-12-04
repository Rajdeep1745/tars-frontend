"use client";
import { NotificationBell } from "@/components/notifications";

import {
  Panel,
  Rows,
  status,
  useManagerWorkspace,
} from "@/app/manager/_components/workspace";
export default function Page() {
  const {
    renderShell,
    overview,
    setOfficerModal,
    officers,
    officerBusy,
    toggleOfficer,
  } = useManagerWorkspace({ section: "Officers" });
  return renderShell(
    <>
      <div className="relative pr-16 mb-6 flex flex-wrap items-end justify-between gap-4">
        <NotificationBell role="manager" className="absolute right-0 top-7" />
        <div>
          <p className="text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-rose-700)]">
            Team management
          </p>
          <h1 className="mt-2 font-serif text-[34px] font-semibold tracking-tight text-[var(--color-wine-950)]">
            Officer assignments
          </h1>
          <p className="mt-1 text-[16px] text-[var(--color-muted)]">
            Manage officers assigned to {overview?.manager.area}.
          </p>
        </div>
        <div className="mt-7 flex flex-wrap gap-2 self-start">
          <button
            type="button"
            onClick={() => setOfficerModal({ kind: "assign" })}
            className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-5 text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
          >
            Assign
          </button>
          <button
            type="button"
            onClick={() => setOfficerModal({ kind: "create" })}
            className="min-h-11 rounded-lg border border-[var(--color-wine-900)] bg-white px-5 text-[15px] font-bold text-[var(--color-wine-900)] hover:bg-[var(--color-cream-100)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
          >
            Create
          </button>
        </div>
      </div>
      <div className="mt-6">
        <Panel title={`Assigned officers · ${officers.length}`}>
          <Rows
            empty="No officers are assigned yet. Use Assign or Create to build your team."
            items={officers.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-4 border-b border-[var(--color-border)] py-4 first:pt-0 last:border-0 last:pb-0 xl:flex-row xl:items-center xl:justify-between"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-3 sm:flex-nowrap">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--color-cream-100)] font-bold text-[var(--color-wine-900)]"
                      aria-hidden="true"
                    >
                      {item.name
                        .split(" ")
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                    <span>
                      <strong className="block text-[16px] text-[var(--color-wine-950)]">
                        {item.name}
                      </strong>
                      <small className="block text-[15px] text-[var(--color-muted)]">
                        {item.mobile}
                      </small>
                      <small className="block text-[15px] text-[var(--color-muted)]">
                        Starts{" "}
                        {new Date(
                          `${item.assignedAt.slice(0, 10)}T00:00:00`,
                        ).toLocaleDateString("en-IN", {
                          dateStyle: "medium",
                        })}
                      </small>
                    </span>
                  </div>

                  {status(
                    item.assignmentActive
                      ? item.enabled
                        ? "active"
                        : "inactive"
                      : "scheduled",
                  )}
                </div>
                <div className="ml-auto flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setOfficerModal({ kind: "edit", officer: item })
                    }
                    className="min-h-11 rounded-lg border border-[var(--color-border)] px-3 text-[15px] font-semibold text-[var(--color-wine-900)] hover:bg-[var(--color-cream-100)]"
                  >
                    Edit officer
                  </button>
                  {item.assignmentActive && (
                    <button
                      type="button"
                      disabled={officerBusy === item.id}
                      onClick={() =>
                        item.enabled
                          ? setOfficerModal({
                              kind: "deactivate",
                              officer: item,
                            })
                          : void toggleOfficer(item)
                      }
                      className="min-h-11 rounded-lg border border-[var(--color-border)] px-3 text-[15px] font-semibold text-[var(--color-wine-900)] hover:bg-[var(--color-cream-100)] disabled:opacity-50"
                    >
                      {item.enabled ? "Deactivate" : "Activate"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setOfficerModal({ kind: "remove", officer: item })
                    }
                    className="min-h-11 rounded-lg border border-red-200 px-3 text-[15px] font-semibold text-[var(--color-danger)] hover:bg-red-50"
                  >
                    Remove assignment
                  </button>
                </div>
              </div>
            ))}
          />
        </Panel>
      </div>
    </>,
  );
}
