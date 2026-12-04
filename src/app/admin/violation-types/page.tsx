"use client";
import { NotificationBell } from "@/components/notifications";

import {
  formatDate,
  useAdminConsole,
  Violation,
} from "@/app/admin/_components/workspace";
export default function Page() {
  const { renderShell, violations, setModal } = useAdminConsole({
    tab: "Violation types",
  });
  return renderShell(
    <ViolationsPanel
      violations={violations}
      onCreate={() => setModal({ kind: "create-violation" })}
      onChangeStatus={(item) =>
        setModal({ kind: "confirm-violation-status", item })
      }
      onEdit={(item) => setModal({ kind: "edit-violation", item })}
    />,
  );
}
function ViolationsPanel({
  violations,
  onCreate,
  onChangeStatus,
  onEdit,
}: {
  violations: Violation[];
  onCreate: () => void;
  onChangeStatus: (item: Violation) => void;
  onEdit: (item: Violation) => void;
}) {
  return (
    <>
      <section className="relative my-[34px] flex items-start justify-between gap-5 pr-16 max-[620px]:block">
        <NotificationBell role="admin" className="absolute right-0 top-0" />
        <div>
          <h2 className="m-0 font-serif text-[25px] font-semibold text-[var(--color-wine-900)]">
            Traffic violation catalogue
          </h2>
          <p className="mt-2 text-[15px] text-[#765566]">
            Active types are available when police officers issue an e-challan.
          </p>
        </div>
        <button
          className="rounded-lg bg-[var(--color-wine-900)] px-3.5 py-[11px] text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)]"
          onClick={onCreate}
        >
          + Add violation type
        </button>
      </section>
      <section className="mt-[22px] rounded-[15px] border border-[var(--color-border)] bg-white shadow-sm overflow-x-auto p-0">
        <table className="min-w-[730px] w-full border-collapse">
          <thead>
            <tr>
              <th className="bg-[var(--color-blush-300)] px-5 py-[15px] text-left text-[15px] uppercase tracking-[0.1em] text-[var(--color-wine-950)]">
                Violation
              </th>
              <th className="bg-[var(--color-blush-300)] px-5 py-[15px] text-left text-[15px] uppercase tracking-[0.1em] text-[var(--color-wine-950)]">
                Code
              </th>
              <th className="bg-[var(--color-blush-300)] px-5 py-[15px] text-left text-[15px] uppercase tracking-[0.1em] text-[var(--color-wine-950)]">
                Current fine
              </th>
              <th className="bg-[var(--color-blush-300)] px-5 py-[15px] text-left text-[15px] uppercase tracking-[0.1em] text-[var(--color-wine-950)]">
                Scheduled changes
              </th>
              <th className="bg-[var(--color-blush-300)] px-5 py-[15px] text-left text-[15px] uppercase tracking-[0.1em] text-[var(--color-wine-950)]">
                Status
              </th>
              <th className="bg-[var(--color-blush-300)] px-5 py-[15px] text-left text-[15px] uppercase tracking-[0.1em] text-[var(--color-wine-950)]">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {violations.map((item) => (
              <tr key={item.id}>
                <td className="border-t border-[var(--color-border)] px-5 py-[18px] text-[15px] text-[var(--color-ink)]">
                  <strong>{item.name}</strong>
                  <small className="text-[15px] mt-1 block max-w-[350px] text-[var(--color-muted)]">
                    {item.description}
                  </small>
                </td>
                <td className="border-t border-[var(--color-border)] px-5 py-[18px] text-[15px] text-[var(--color-ink)]">
                  <code>{item.code}</code>
                </td>
                <td className="money border-t border-[var(--color-border)] px-5 py-[18px] text-[15px] text-[var(--color-ink)]">
                  {item.amount ? (
                    <>₹{item.amount.toLocaleString("en-IN")}</>
                  ) : (
                    <span className="text-[var(--color-muted)]">Not set</span>
                  )}
                  <span className="mt-1 block text-[15px] font-normal text-[var(--color-muted)]">
                    From{" "}
                    {item.effectiveFrom ? formatDate(item.effectiveFrom) : "—"}
                  </span>
                </td>
                <td className="min-w-[170px] text-[15px] border-t border-[var(--color-border)] px-5 py-[18px] text-[var(--color-ink)]">
                  {item.scheduledChanges?.length ? (
                    <ul className="space-y-2">
                      {item.scheduledChanges.map((change) => (
                        <li
                          key={change.id}
                          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-950"
                        >
                          <span className="font-semibold tabular-nums">
                            ₹{change.amount.toLocaleString("en-IN")}
                          </span>
                          <span className="block text-[15px]">
                            From {formatDate(change.effectiveFrom)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-[15px] text-[var(--color-muted)]">
                      No scheduled changes
                    </span>
                  )}
                </td>
                <td className="border-t border-[var(--color-border)] px-5 py-[18px] text-[15px] text-[var(--color-ink)]">
                  <span
                    className={
                      !item.isActive
                        ? "inline-block rounded-full px-2 py-1 text-[15px] font-bold bg-[#ffe9e6] text-[#8d1d1d]"
                        : item.fineStatus === "scheduled"
                          ? "bg-[#fff4d6] text-[#785900] inline-block rounded-full px-2 py-1 text-[15px] font-bold"
                          : "inline-block rounded-full px-2 py-1 text-[15px] font-bold bg-[#e5f8eb] text-[#14643c]"
                    }
                  >
                    {!item.isActive
                      ? "Inactive"
                      : item.fineStatus === "scheduled"
                        ? "Scheduled"
                        : "Active"}
                  </span>
                </td>
                <td className="border-t border-[var(--color-border)] px-5 py-[18px] text-[15px] text-[var(--color-ink)]">
                  <div className="flex-wrap flex gap-2.5">
                    <button
                      className="text-[15px] font-bold text-[var(--color-ink)]"
                      onClick={() => onEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      className={
                        item.isActive
                          ? "text-[15px] font-bold text-[var(--color-danger)]"
                          : "text-[15px] font-bold text-[var(--color-ink)]"
                      }
                      onClick={() => onChangeStatus(item)}
                    >
                      {item.isActive ? "Deactivate" : "Reactivate"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
