"use client";
import { useWorkspaceData } from "@/components/workspace-data";
import { useAlert } from "@/components/alert-provider";
import { api, ApiError } from "@/lib/api";
import { openDatePickerOnClick } from "@/lib/date-picker";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export type Violation = {
  id: string;
  code: string;
  name: string;
  description: string;
  isActive: boolean;
  updatedAt: string;
  amount: number;
  effectiveFrom: string;
  fineStatus: "active" | "scheduled" | null;
  scheduledChanges: { id: string; amount: number; effectiveFrom: string }[];
};
export type Area = {
  id: string;
  name: string;
  address: string;
  isActive: boolean;
  assignedManagers: {
    id: string;
    name: string;
    status: "active" | "scheduled";
  }[];
};
export type Manager = {
  id: string;
  name: string;
  mobile: string;
  area: string;
  areaId: string | null;
  activeFrom: string | null;
  status: "active" | "scheduled" | "unassigned";
};
export type Audit = {
  id: string;
  actor: string;
  action: string;
  resourceType: string;
  createdAt: string;
};
export type Overview = {
  assignmentSummary: { assigned: string; scheduled: string };
  metrics: { label: string; value: string; detail: string }[];
  recentAudit: Audit[];
};
export type ModalState =
  | { kind: "create-violation" }
  | { kind: "edit-violation"; item: Violation }
  | { kind: "confirm-violation-status"; item: Violation }
  | { kind: "create-manager" }
  | { kind: "create-area" }
  | { kind: "edit-area"; item: Area }
  | { kind: "assign-manager" }
  | { kind: "delete-manager"; item: Manager }
  | { kind: "edit-manager-area"; item: Manager }
  | null;
export const tabs = [
  "Overview",
  "Violation types",
  "Areas",
  "Area managers",
  "Audit trail",
] as const;
export type Tab = (typeof tabs)[number] | "Notifications";

export const tabRoutes: Record<Tab, string> = {
  Notifications: "/admin/notifications",
  Overview: "/admin/overview",
  "Violation types": "/admin/violation-types",
  Areas: "/admin/areas",
  "Area managers": "/admin/area-managers",
  "Audit trail": "/admin/audit-trail",
};

export function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function useAdminConsole({ tab }: { tab: Tab }) {
  const { snapshot, saveSnapshot } = useWorkspaceData<{
    overview: Overview;
    violations: Violation[];
    managers: Manager[];
    areas: Area[];
    audit: Audit[];
  }>("admin");
  const router = useRouter();
  const { showAlert } = useAlert();
  const [overview, setOverview] = useState<Overview | undefined>(
    () => snapshot?.overview ?? undefined,
  );
  const [violations, setViolations] = useState<Violation[]>(
    () => snapshot?.violations ?? [],
  );
  const [managers, setManagers] = useState<Manager[]>(
    () => snapshot?.managers ?? [],
  );
  const [areas, setAreas] = useState<Area[]>(() => snapshot?.areas ?? []);
  const [audit, setAudit] = useState<Audit[]>(() => snapshot?.audit ?? []);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<ModalState>(null);
  useEffect(() => {
    if (error) showAlert("danger", error);
  }, [error, showAlert]);
  const reload = async () => {
    setLoading(true);
    try {
      const [o, v, m, a, l] = await Promise.all([
        api<Overview>("/admin/overview"),
        api<Violation[]>("/admin/violation-types"),
        api<Manager[]>("/admin/area-managers"),
        api<Area[]>("/admin/areas"),
        api<Audit[]>("/admin/audit-logs"),
      ]);
      saveSnapshot({
        overview: o,
        violations: v,
        managers: m,
        areas: a,
        audit: l,
      });
      setOverview(o);
      setViolations(v);
      setManagers(m);
      setAreas(a);
      setAudit(l);
    } catch {
      router.replace("/staff/sign-in");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    reload();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      showAlert("danger", "You have logged out.");
      router.replace("/");
    } catch (err) {
      showAlert(
        "danger",
        err instanceof ApiError ? err.message : "Could not log out.",
      );
    }
  }
  async function post(path: string, body: unknown, successMessage: string) {
    setError("");
    try {
      await api(path, { method: "POST", body: JSON.stringify(body) });
      showAlert("success", successMessage);
      await reload();
      return true;
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "We could not save that change.",
      );
      return false;
    }
  }
  async function updateViolationStatus(item: Violation) {
    setError("");
    try {
      await api(`/admin/violation-types/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      showAlert(
        item.isActive ? "danger" : "success",
        item.isActive
          ? "Violation type deactivated. Historic challans remain unchanged."
          : "Violation type reactivated and made available to officers.",
      );
      setModal(null);
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to update the violation type.",
      );
    }
  }
  async function patch(path: string, body: unknown, message: string) {
    setError("");
    try {
      await api(path, { method: "PATCH", body: JSON.stringify(body) });
      showAlert("success", message);
      setModal(null);
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "We could not save that change.",
      );
    }
  }
  async function removeManager(id: string) {
    setError("");
    try {
      await api(`/admin/area-managers/${id}`, { method: "DELETE" });
      showAlert(
        "danger",
        "Area manager account removed. Access has been revoked.",
      );
      setModal(null);
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "We could not remove that account.",
      );
    }
  }
  async function removeManagerAssignment(id: string) {
    setError("");
    try {
      await api(`/admin/area-manager-assignments/${id}`, { method: "DELETE" });
      showAlert(
        "danger",
        "Area assignment removed. The manager account was retained.",
      );
      setModal(null);
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "We could not remove that assignment.",
      );
    }
  }
  function renderShell(children: React.ReactNode) {
    if (loading && !overview)
      return (
        <main
          aria-busy={loading}
          className="grid min-h-dvh place-content-center gap-3.5 bg-[var(--color-cream-50)] text-[var(--color-wine-900)]"
        >
          <span className="mx-auto size-[30px] animate-spin rounded-full border-[3px] border-[var(--color-rose-500)]/20 border-t-[var(--color-wine-900)]" />{" "}
          Loading administration workspace…
        </main>
      );
    return (
      <div className="min-h-dvh bg-[var(--color-cream-50)] text-[var(--color-ink)]">
        <aside className="fixed inset-y-0 left-0 z-10 flex w-[260px] flex-col overflow-hidden bg-[linear-gradient(180deg,var(--color-wine-950)_0%,var(--color-wine-900)_42%,var(--color-rose-700)_75%,var(--color-rose-500)_100%)] p-[27px_17px_20px] text-white max-[900px]:w-[210px] max-[620px]:relative max-[620px]:w-full max-[620px]:min-h-0">
          <a
            className="flex items-center gap-2 px-2 font-sans font-bold tracking-[0.1em]"
            href="/"
          >
            <span className="grid size-[30px] place-items-center rounded-lg bg-[var(--color-cream-100)] text-[var(--color-wine-900)]">
              T
            </span>
            <b>TARS</b>
          </a>
          <p className="mb-3 mt-10 hidden text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-blush-300)] lg:block">
            Administration
          </p>
          <nav className="grid gap-1" aria-label="Administration sections">
            {tabs.map((item) => (
              <Link
                key={item}
                href={tabRoutes[item]}
                aria-current={tab === item ? "page" : undefined}
                className={`${tab === item ? "rounded-lg px-[13px] py-3 text-left text-[15px] font-semibold hover:bg-white/15 bg-white/15 text-white shadow-[inset_3px_0_0_var(--color-cream-100)]" : "rounded-lg px-[13px] py-3 text-left text-[15px] font-semibold text-[#ffeef3] hover:bg-white/10"} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}
              >
                {item}
              </Link>
            ))}
          </nav>
          <div className="mt-auto mx-[7px] flex items-center gap-2.5 border-t border-white/20 pb-0 pt-4 font-sans">
            <div className="grid size-[37px] place-items-center rounded-full bg-[var(--color-cream-100)] text-[15px] font-extrabold text-[var(--color-wine-900)]">
              AR
            </div>
            <div>
              <strong className="block text-[15px]">Ananya Rao</strong>
              <small className="text-[15px] mt-1 block text-[#ffdde8]">
                System administrator
              </small>
            </div>
          </div>
          <button
            className="mt-3 rounded-lg border border-white/40 bg-[var(--color-danger)] px-[13px] py-[11px] text-center text-[15px] font-bold text-white hover:bg-[#8f1b13]"
            onClick={logout}
          >
            <span>↪</span> Log out
          </button>
        </aside>
        <main
          aria-busy={loading}
          className={`ml-[260px] ${tab === "Notifications" ? "" : "max-w-[1450px]"} p-[45px_55px_70px] max-[900px]:ml-[210px] max-[900px]:p-7 max-[620px]:ml-0 max-[620px]:p-[28px_18px]`}
        >
          {children}
        </main>
        {modal?.kind === "edit-violation" && (
          <ViolationDetailsModal
            item={modal.item}
            onClose={() => setModal(null)}
            onCancelScheduled={async (changeId) => {
              try {
                await api(
                  `/admin/violation-types/${modal.item.id}/scheduled-changes/${changeId}`,
                  { method: "DELETE" },
                );
                showAlert(
                  "success",
                  "Scheduled fine change cancelled. The current fine is unchanged.",
                );
                await reload();
              } catch (cause) {
                throw new Error(
                  cause instanceof ApiError
                    ? cause.message
                    : "Could not cancel the scheduled change.",
                );
              }
            }}
            onSave={async (value) => {
              setError("");
              try {
                await api(`/admin/violation-types/${modal.item.id}`, {
                  method: "PATCH",
                  body: JSON.stringify(value),
                });
                showAlert("success", "Violation type and fine amount updated.");
                setModal(null);
                await reload();
              } catch (err) {
                setError(
                  err instanceof ApiError
                    ? err.message
                    : "We could not save that change.",
                );
              }
            }}
          />
        )}
        {modal?.kind === "create-violation" && (
          <CreateViolationModal
            onClose={() => setModal(null)}
            onSave={async (value) => {
              setError("");
              try {
                await api<Violation>("/admin/violation-types", {
                  method: "POST",
                  body: JSON.stringify(value),
                });
                showAlert(
                  "success",
                  "Violation type created and made available to officers.",
                );
                setModal(null);
                await reload();
              } catch (err) {
                setError(
                  err instanceof ApiError
                    ? err.message
                    : "We could not save that change.",
                );
              }
            }}
          />
        )}
        {modal?.kind === "confirm-violation-status" && (
          <ConfirmViolationStatusModal
            item={modal.item}
            onClose={() => setModal(null)}
            onConfirm={() => updateViolationStatus(modal.item)}
          />
        )}
        {modal?.kind === "create-manager" && (
          <CreateManagerModal
            areas={areas}
            onClose={() => setModal(null)}
            onSave={async (value) => {
              const saved = await post(
                "/admin/area-managers",
                value,
                "Area manager account created and assigned. They can sign in immediately using the Staff portal.",
              );
              if (saved) setModal(null);
            }}
          />
        )}
        {modal?.kind === "create-area" && (
          <AreaFormModal
            onClose={() => setModal(null)}
            onSave={async (value) => {
              const saved = await post("/admin/areas", value, "Area created.");
              if (saved) setModal(null);
            }}
          />
        )}
        {modal?.kind === "edit-area" && (
          <AreaFormModal
            item={modal.item}
            onClose={() => setModal(null)}
            onSave={(value) =>
              patch(`/admin/areas/${modal.item.id}`, value, "Area updated.")
            }
          />
        )}
        {modal?.kind === "assign-manager" && (
          <AssignManagerModal
            managers={managers}
            areas={areas}
            onClose={() => setModal(null)}
            onSave={async (value) => {
              const saved = await post(
                "/admin/area-manager-assignments",
                value,
                "Area assignment saved. Its status follows the start date.",
              );
              if (saved) setModal(null);
            }}
          />
        )}
        {modal?.kind === "delete-manager" && (
          <ConfirmDeleteModal
            item={modal.item}
            onClose={() => setModal(null)}
            onConfirm={() => removeManager(modal.item.id)}
          />
        )}
        {modal?.kind === "edit-manager-area" && (
          <EditManagerAreaModal
            item={modal.item}
            areas={areas}
            onClose={() => setModal(null)}
            onRemove={() => removeManagerAssignment(modal.item.id)}
            onSave={async (value) => {
              const saved = await post(
                "/admin/area-manager-assignments",
                value,
                "Area assignment updated. Its status follows the start date.",
              );
              if (saved) setModal(null);
            }}
          />
        )}
      </div>
    );
  }
  return {
    renderShell,
    overview,
    audit,
    violations,
    setModal,
    managers,
    areas,
  };
}

export function AuditList({ audit }: { audit: Audit[] }) {
  return (
    <div className="">
      {audit.map((event) => (
        <article
          className="flex items-center gap-3 border-b border-[var(--color-border)] py-3.5"
          key={event.id}
        >
          <span className="size-2 rounded-full bg-[var(--color-rose-500)]" />
          <div>
            <strong className="text-[15px] text-[var(--color-wine-900)]">
              {event.action.replaceAll("_", " ")}
            </strong>
            <p className="m-0 text-[15px] text-[#876577]">
              {event.actor} · {event.resourceType.replaceAll("_", " ")}
            </p>
          </div>
          <time className="ml-auto text-[15px] text-[#876577] max-[620px]:hidden">
            {new Date(event.createdAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </time>
        </article>
      ))}
    </div>
  );
}
export function ModalFrame({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="!bg-black/60 fixed inset-0 z-50 grid place-items-center bg-[#390d2a75] p-5 backdrop-blur-sm"
      role="presentation"
      onMouseDown={onClose}
    >
      <section
        className="w-full max-w-[510px] rounded-[15px] border border-[var(--color-border)] bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--color-border)] p-[21px_23px]">
          <h2
            className="m-0 font-serif text-[23px] text-[var(--color-wine-900)]"
            id="modal-title"
          >
            {title}
          </h2>
          <button
            className="grid size-11 place-items-center rounded-lg text-[28px] leading-none hover:bg-[var(--color-cream-100)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function ViolationDetailsModal({
  item,
  onClose,
  onCancelScheduled,
  onSave,
}: {
  item: Violation;
  onClose: () => void;
  onCancelScheduled: (changeId: string) => Promise<void>;
  onSave: (value: {
    code: string;
    name: string;
    description: string;
    amount: number;
    effectiveFrom: string;
  }) => void;
}) {
  const [scheduled, setScheduled] = useState(item.scheduledChanges ?? []);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  async function cancelScheduled(changeId: string) {
    setCancelling(true);
    setCancelError("");
    try {
      await onCancelScheduled(changeId);
      setScheduled((changes) =>
        changes.filter((change) => change.id !== changeId),
      );
      setConfirmId(null);
    } catch (cause) {
      setCancelError(
        cause instanceof Error
          ? cause.message
          : "Could not cancel the scheduled change.",
      );
    } finally {
      setCancelling(false);
    }
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      code: String(form.get("code")),
      name: String(form.get("name")),
      description: String(form.get("description")),
      amount: Number(form.get("amount")),
      effectiveFrom: String(form.get("effectiveFrom")),
    });
  };
  return (
    <ModalFrame title="Edit violation type and fine" onClose={onClose}>
      <form
        className="max-h-[75dvh] overflow-y-auto grid gap-4 p-[23px]"
        onSubmit={submit}
      >
        <section
          aria-labelledby="scheduled-fine-heading"
          className="grid gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-cream-50)] p-4 text-[15px]"
        >
          <h3 id="scheduled-fine-heading" className="text-[16px] font-bold">
            Scheduled changes
          </h3>
          {scheduled.length ? (
            scheduled.map((change) => (
              <div
                key={change.id}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3"
              >
                <p className="text-[15px]">
                  <strong>₹{change.amount.toLocaleString("en-IN")}</strong>
                  <span className="block">
                    From {formatDate(change.effectiveFrom)}
                  </span>
                </p>
                {confirmId === change.id ? (
                  <div className="grid gap-2">
                    <p className="text-[15px]">Cancel this scheduled change?</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={cancelling}
                        onClick={() => cancelScheduled(change.id)}
                        className="min-h-11 rounded-lg bg-[var(--color-danger)] px-3 text-[15px] font-bold text-white disabled:opacity-50"
                      >
                        {cancelling ? "Cancelling…" : "Confirm"}
                      </button>
                      <button
                        type="button"
                        disabled={cancelling}
                        onClick={() => setConfirmId(null)}
                        className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
                      >
                        Keep change
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={() => {
                      setConfirmId(change.id);
                      setCancelError("");
                    }}
                    className="min-h-11 rounded-lg border border-[var(--color-danger)] px-3 text-[15px] font-semibold text-[var(--color-danger)] focus-visible:ring-2 focus-visible:ring-[var(--color-danger)]"
                  >
                    Cancel
                  </button>
                )}
              </div>
            ))
          ) : (
            <p className="text-[15px] text-[var(--color-muted)]">
              No scheduled changes.
            </p>
          )}
          {cancelError && (
            <p role="alert" className="text-[15px] text-[var(--color-danger)]">
              {cancelError}
            </p>
          )}
        </section>
        <label className="text-[15px] font-bold text-[#765566]">
          Violation name
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="name"
            defaultValue={item.name}
            required
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Unique code
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="code"
            defaultValue={item.code}
            required
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Description
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="description"
            defaultValue={item.description}
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Fine amount (INR)
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="amount"
            type="number"
            min="1"
            defaultValue={item.amount}
            required
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Effective from
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="effectiveFrom"
            type="date"
            onClick={openDatePickerOnClick}
            defaultValue={item.effectiveFrom}
            required
          />
        </label>
        <p className="self-center text-[15px] leading-relaxed text-[#765566]">
          A future date schedules a change shown in the violation list. Today
          updates the current fine immediately. Existing challan amounts stay
          unchanged.
        </p>
        <div className="mt-1 flex justify-end gap-2">
          <button
            type="button"
            className="rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            disabled={cancelling}
            className="disabled:opacity-50 rounded-lg bg-[var(--color-wine-900)] px-3.5 py-[11px] text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)]"
          >
            Save changes
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
export function ConfirmViolationStatusModal({
  item,
  onClose,
  onConfirm,
}: {
  item: Violation;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const deactivating = item.isActive;
  return (
    <ModalFrame
      title={
        deactivating ? "Deactivate violation type" : "Reactivate violation type"
      }
      onClose={onClose}
    >
      <div className="grid gap-4 p-[23px]">
        <p>
          {deactivating ? (
            <>
              Deactivate <strong>{item.name}</strong>? Officers will no longer
              be able to select it for new challans.
            </>
          ) : (
            <>
              Reactivate <strong>{item.name}</strong>? It will become available
              to officers again.
            </>
          )}
        </p>
        <div className="mt-1 flex justify-end gap-2">
          <button
            className="rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className={
              deactivating
                ? "rounded-lg bg-[var(--color-danger)] px-3.5 py-[11px] text-[15px] font-bold text-white"
                : "rounded-lg bg-[var(--color-wine-900)] px-3.5 py-[11px] text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)]"
            }
            onClick={onConfirm}
          >
            {deactivating ? "Deactivate" : "Reactivate"}
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
export function ConfirmDeleteModal({
  item,
  onClose,
  onConfirm,
}: {
  item: Manager;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };
  return (
    <ModalFrame title="Remove area manager" onClose={onClose}>
      <div className="grid gap-4 p-[23px]">
        <p>
          Permanently delete <strong>{item.name}</strong> and their area and
          officer assignments? Audit events will remain available.
        </p>
        <div className="mt-1 flex justify-end gap-2">
          <button
            className="rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="rounded-lg bg-[var(--color-danger)] px-3.5 py-[11px] text-[15px] font-bold text-white"
            onClick={confirm}
            disabled={busy}
          >
            {busy ? "Removing…" : "Remove account"}
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
export function AreaAssignments({ areas }: { areas: Area[] }) {
  const assigned = areas.filter((area) => area.assignedManagers?.length);
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-cream-50)] p-3 text-[15px] leading-6 text-[var(--color-ink)]">
      <strong className="block">Current area assignments</strong>
      {assigned.length ? (
        <ul className="mt-1 space-y-1">
          {assigned.map((area) => (
            <li key={area.id}>
              {area.name}:{" "}
              {area.assignedManagers.map((manager) => manager.name).join(", ")}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-[var(--color-muted)]">No areas are assigned.</p>
      )}
    </div>
  );
}

export function AreaFormModal({
  item,
  onClose,
  onSave,
}: {
  item?: Area;
  onClose: () => void;
  onSave: (value: {
    name: string;
    address: string;
    isActive: boolean;
  }) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await onSave({
        name: String(form.get("name")),
        address: String(form.get("address")),
        isActive: form.get("status") === "active",
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <ModalFrame title={item ? "Edit area" : "Add area"} onClose={onClose}>
      <form className="grid gap-4 p-[23px]" onSubmit={submit}>
        <label className="text-[15px] font-bold text-[#765566]">
          Area name
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="name"
            defaultValue={item?.name ?? ""}
            maxLength={100}
            required
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Address
          <textarea
            name="address"
            defaultValue={item?.address ?? ""}
            minLength={5}
            maxLength={300}
            rows={3}
            required
            className="mt-2 w-full rounded-lg border border-[var(--color-border)] p-3 text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Status
          <select
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="status"
            defaultValue={item?.isActive === false ? "inactive" : "active"}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
        <p className="self-center text-[15px] leading-relaxed text-[#765566]">
          Only active areas can receive new manager assignments. Existing
          assignments stay reserved if an area is made inactive.
        </p>
        <div className="mt-1 flex justify-end gap-2">
          <button
            type="button"
            className="rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            className="rounded-lg bg-[var(--color-wine-900)] px-3.5 py-[11px] text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)]"
            disabled={busy}
          >
            {busy ? "Saving…" : item ? "Save area" : "Add area"}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

export function EditManagerAreaModal({
  item,
  areas,
  onClose,
  onRemove,
  onSave,
}: {
  item: Manager;
  areas: Area[];
  onClose: () => void;
  onRemove: () => Promise<void>;
  onSave: (value: {
    managerId: string;
    areaId: string;
    activeFrom: string;
  }) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const availableAreas = areas.filter(
    (area) =>
      area.isActive &&
      (!area.assignedManagers?.length ||
        area.assignedManagers.every((manager) => manager.id === item.id)),
  );
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await onSave({
        managerId: item.id,
        areaId: String(form.get("areaId")),
        activeFrom: String(form.get("activeFrom")),
      });
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await onRemove();
    } finally {
      setBusy(false);
    }
  };
  return (
    <ModalFrame title="Edit assigned area" onClose={onClose}>
      <form className="grid gap-4 p-[23px]" onSubmit={submit}>
        <p className="self-center text-[15px] leading-relaxed text-[#765566]">
          Confirm the area for <strong>{item.name}</strong>, or remove the
          assignment. An unassigned manager cannot sign in until assigned again.
        </p>
        {
          <>
            <label className="text-[15px] font-bold text-[#765566]">
              Area
              <select
                className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
                name="areaId"
                defaultValue={item.areaId ?? ""}
                required
              >
                <option value="" disabled>
                  Select an area
                </option>
                {availableAreas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                    {area.id === item.areaId ? " (current)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[15px] font-bold text-[#765566]">
              Active from
              <input
                className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
                name="activeFrom"
                type="date"
                onClick={openDatePickerOnClick}
                defaultValue={
                  item.activeFrom ?? new Date().toISOString().slice(0, 10)
                }
                required
              />
            </label>
          </>
        }
        <div className="mt-1 flex justify-end gap-2">
          {item.areaId && (
            <button
              type="button"
              className="mr-auto border-red-200 text-[var(--color-danger)] rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
              onClick={remove}
              disabled={busy}
            >
              {busy ? "Working…" : "Remove assignment"}
            </button>
          )}
          <button
            type="button"
            className="rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
            onClick={onClose}
          >
            Cancel
          </button>
          {
            <button
              className="rounded-lg bg-[var(--color-wine-900)] px-3.5 py-[11px] text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)]"
              disabled={busy || !availableAreas.length}
            >
              {busy ? "Saving…" : "Save assignment"}
            </button>
          }
        </div>
      </form>
    </ModalFrame>
  );
}
export function CreateViolationModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (value: {
    code: string;
    name: string;
    description: string;
    amount: number;
    effectiveFrom: string;
  }) => void;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      code: String(form.get("code")),
      name: String(form.get("name")),
      description: String(form.get("description")),
      amount: Number(form.get("amount")),
      effectiveFrom: String(form.get("effectiveFrom")),
    });
  };
  return (
    <ModalFrame title="Add violation type" onClose={onClose}>
      <form className="grid gap-4 p-[23px]" onSubmit={submit}>
        <label className="text-[15px] font-bold text-[#765566]">
          Violation name
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="name"
            required
            placeholder="e.g. Parking in a no-parking zone"
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Unique code
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="code"
            required
            placeholder="PARK-NP"
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Description
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="description"
            placeholder="A clear explanation officers will see."
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Fine amount (INR)
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="amount"
            type="number"
            min="1"
            required
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Effective from
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="effectiveFrom"
            type="date"
            onClick={openDatePickerOnClick}
            required
          />
        </label>
        <div className="mt-1 flex justify-end gap-2">
          <button
            type="button"
            className="rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
            onClick={onClose}
          >
            Cancel
          </button>
          <button className="rounded-lg bg-[var(--color-wine-900)] px-3.5 py-[11px] text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)]">
            Save violation type
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
export function CreateManagerModal({
  areas,
  onClose,
  onSave,
}: {
  areas: Area[];
  onClose: () => void;
  onSave: (value: { name: string; mobile: string; areaId: string }) => void;
}) {
  const availableAreas = areas.filter(
    (area) => area.isActive && !area.assignedManagers?.length,
  );
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      name: String(form.get("name")),
      mobile: String(form.get("mobile")),
      areaId: String(form.get("areaId")),
    });
  };
  return (
    <ModalFrame title="Create area manager" onClose={onClose}>
      <form className="grid gap-4 p-[23px]" onSubmit={submit}>
        <label className="text-[15px] font-bold text-[#765566]">
          Full name
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="name"
            required
            placeholder="Manager name"
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Mobile number
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="mobile"
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{10}"
            maxLength={10}
            required
            placeholder="10-digit mobile number"
          />
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Jurisdiction
          <select
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="areaId"
            required
          >
            <option value="">Select an active area</option>
            {availableAreas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </select>
        </label>
        <AreaAssignments areas={areas} />
        {!availableAreas.length && (
          <p className="self-center text-[15px] leading-relaxed text-[#765566]">
            No unassigned active areas are available.
          </p>
        )}
        <div className="mt-1 flex justify-end gap-2">
          <button
            type="button"
            className="rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="rounded-lg bg-[var(--color-wine-900)] px-3.5 py-[11px] text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)]"
            disabled={!availableAreas.length}
          >
            Create account
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
export function AssignManagerModal({
  managers,
  areas,
  onClose,
  onSave,
}: {
  managers: Manager[];
  areas: Area[];
  onClose: () => void;
  onSave: (value: {
    managerId: string;
    areaId: string;
    activeFrom: string;
  }) => void;
}) {
  const availableManagers = managers;
  const availableAreas = areas.filter(
    (area) => area.isActive && !area.assignedManagers?.length,
  );
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      managerId: String(form.get("managerId")),
      areaId: String(form.get("areaId")),
      activeFrom: String(form.get("activeFrom")),
    });
  };
  return (
    <ModalFrame title="Assign area" onClose={onClose}>
      <form className="grid gap-4 p-[23px]" onSubmit={submit}>
        <label className="text-[15px] font-bold text-[#765566]">
          Area manager
          <select
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="managerId"
          >
            {availableManagers.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[15px] font-bold text-[#765566]">
          Assigned area
          <select
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="areaId"
          >
            {availableAreas.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {(!availableAreas.length || !availableManagers.length) && (
          <p className="self-center text-[15px] leading-relaxed text-[#765566]">
            A manager account and an unassigned area are required.
          </p>
        )}
        <label className="text-[15px] font-bold text-[#765566]">
          Active from
          <input
            className="mt-2 w-full rounded-lg border border-[#bd557955] p-2.5"
            name="activeFrom"
            type="date"
            onClick={openDatePickerOnClick}
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
        </label>
        <div className="mt-1 flex justify-end gap-2">
          <button
            type="button"
            className="rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-[11px] text-[15px] font-bold text-[var(--color-wine-900)]"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="rounded-lg bg-[var(--color-wine-900)] px-3.5 py-[11px] text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)]"
            disabled={!availableAreas.length || !availableManagers.length}
          >
            Save assignment
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
