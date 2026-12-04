"use client";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faPenToSquare,
  faTrash,
  faUserTie,
} from "@fortawesome/free-solid-svg-icons";
import { api, ApiError } from "@/lib/api";
import { useAlert } from "@/components/alert-provider";
import { openDatePickerOnClick } from "@/lib/date-picker";

type Violation = {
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
type Area = {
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
type Manager = {
  id: string;
  name: string;
  mobile: string;
  area: string;
  areaId: string | null;
  activeFrom: string | null;
  status: "active" | "scheduled" | "unassigned";
};
type Audit = {
  id: string;
  actor: string;
  action: string;
  resourceType: string;
  createdAt: string;
};
type Overview = {
  assignmentSummary: { assigned: string; scheduled: string };
  metrics: { label: string; value: string; detail: string }[];
  recentAudit: Audit[];
};
type ModalState =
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
const tabs = [
  "Overview",
  "Violation types",
  "Areas",
  "Area managers",
  "Audit trail",
] as const;
type Tab = (typeof tabs)[number];

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const adminShellClass = `min-h-dvh bg-[var(--color-cream-50)] text-[var(--color-ink)]
  [&_.admin-sidebar]:fixed [&_.admin-sidebar]:inset-y-0 [&_.admin-sidebar]:left-0 [&_.admin-sidebar]:z-10 [&_.admin-sidebar]:flex [&_.admin-sidebar]:w-[260px] [&_.admin-sidebar]:flex-col [&_.admin-sidebar]:overflow-hidden [&_.admin-sidebar]:bg-[linear-gradient(180deg,var(--color-wine-950)_0%,var(--color-wine-900)_42%,var(--color-rose-700)_75%,var(--color-rose-500)_100%)] [&_.admin-sidebar]:p-[27px_17px_20px] [&_.admin-sidebar]:text-white
  [&_.admin-brand]:flex [&_.admin-brand]:items-center [&_.admin-brand]:gap-2 [&_.admin-brand]:px-2 [&_.admin-brand]:font-sans [&_.admin-brand]:font-bold [&_.admin-brand]:tracking-[0.1em] [&_.admin-brand_span]:grid [&_.admin-brand_span]:size-[30px] [&_.admin-brand_span]:place-items-center [&_.admin-brand_span]:rounded-lg [&_.admin-brand_span]:bg-[var(--color-cream-100)] [&_.admin-brand_span]:text-[var(--color-wine-900)]
  [&_.admin-user]:mt-auto [&_.admin-user]:mx-[7px] [&_.admin-user]:flex [&_.admin-user]:items-center [&_.admin-user]:gap-2.5 [&_.admin-user]:border-t [&_.admin-user]:border-white/20 [&_.admin-user]:pb-0 [&_.admin-user]:pt-4 [&_.admin-user]:font-sans [&_.admin-avatar]:grid [&_.admin-avatar]:size-[37px] [&_.admin-avatar]:place-items-center [&_.admin-avatar]:rounded-full [&_.admin-avatar]:bg-[var(--color-cream-100)] [&_.admin-avatar]:text-[15px] [&_.admin-avatar]:font-extrabold [&_.admin-avatar]:text-[var(--color-wine-900)] [&_.admin-user_strong]:block [&_.admin-user_strong]:text-[15px] [&_.admin-user_small]:mt-1 [&_.admin-user_small]:block [&_.admin-user_small]:text-[15px] [&_.admin-user_small]:text-[#ffdde8]
  [&_.admin-sidebar_nav]:grid [&_.admin-sidebar_nav]:gap-1 [&_.admin-nav]:rounded-lg [&_.admin-nav]:px-[13px] [&_.admin-nav]:py-3 [&_.admin-nav]:text-left [&_.admin-nav]:text-[15px] [&_.admin-nav]:font-semibold [&_.admin-nav]:text-[#ffeef3] [&_.admin-nav:hover]:bg-white/10 [&_.admin-nav.active]:bg-white/15 [&_.admin-nav.active]:text-white [&_.admin-nav.active]:shadow-[inset_3px_0_0_var(--color-cream-100)] [&_.admin-logout]:mt-3 [&_.admin-logout]:rounded-lg [&_.admin-logout]:border [&_.admin-logout]:border-white/40 [&_.admin-logout]:bg-[var(--color-danger)] [&_.admin-logout]:px-[13px] [&_.admin-logout]:py-[11px] [&_.admin-logout]:text-center [&_.admin-logout]:text-[15px] [&_.admin-logout]:font-bold [&_.admin-logout]:text-white [&_.admin-logout:hover]:bg-[#8f1b13]
  [&_.admin-main]:ml-[260px] [&_.admin-main]:max-w-[1450px] [&_.admin-main]:p-[45px_55px_70px] [&_.admin-head]:flex [&_.admin-head]:items-start [&_.admin-head]:justify-between [&_.admin-head]:gap-5 [&_.admin-kicker]:m-0 [&_.admin-kicker]:text-[15px] [&_.admin-kicker]:font-bold [&_.admin-kicker]:uppercase [&_.admin-kicker]:tracking-[0.15em] [&_.admin-kicker]:text-[var(--color-rose-500)] [&_.admin-head_h1]:my-2 [&_.admin-head_h1]:font-serif [&_.admin-head_h1]:text-[42px] [&_.admin-head_h1]:font-semibold [&_.admin-head_h1]:tracking-[-0.055em] [&_.admin-head_h1]:text-[var(--color-wine-900)] [&_.admin-head_>_div_>_p:not(.admin-kicker)]:m-0 [&_.admin-head_>_div_>_p:not(.admin-kicker)]:text-[15px] [&_.admin-head_>_div_>_p:not(.admin-kicker)]:text-[#765566] [&_.admin-live]:rounded-full [&_.admin-live]:border [&_.admin-live]:border-[var(--color-border)] [&_.admin-live]:bg-white [&_.admin-live]:px-3 [&_.admin-live]:py-[9px] [&_.admin-live]:text-[15px] [&_.admin-live]:text-[#654254] [&_.admin-live_i]:mr-1.5 [&_.admin-live_i]:inline-block [&_.admin-live_i]:size-2 [&_.admin-live_i]:rounded-full [&_.admin-live_i]:bg-[var(--color-success)]
  [&_.admin-metrics]:my-[34px] [&_.admin-metrics]:grid [&_.admin-metrics]:gap-3.5 [&_.admin-metrics]:md:grid-cols-2 [&_.admin-metrics]:xl:grid-cols-4 [&_.admin-metrics_article]:min-h-[135px] [&_.admin-metrics_article]:rounded-[14px] [&_.admin-metrics_article]:border [&_.admin-metrics_article]:border-[var(--color-border)] [&_.admin-metrics_article]:bg-[linear-gradient(135deg,#fff_0%,#b9e4e8_100%)] [&_.admin-metrics_article]:p-5 [&_.admin-metrics_article]:shadow-sm [&_.admin-metrics_article:nth-child(2)]:bg-[linear-gradient(135deg,#fff_0%,#167d8d30_100%)] [&_.admin-metrics_span]:block [&_.admin-metrics_span]:text-[15px] [&_.admin-metrics_span]:text-[var(--color-muted)] [&_.admin-metrics_strong]:my-2 [&_.admin-metrics_strong]:block [&_.admin-metrics_strong]:font-serif [&_.admin-metrics_strong]:text-[31px] [&_.admin-metrics_strong]:text-[var(--color-wine-900)] [&_.admin-metrics_small]:block [&_.admin-metrics_small]:text-[15px] [&_.admin-metrics_small]:text-[var(--color-muted)]
  [&_.admin-panel]:mt-[22px] [&_.admin-panel]:rounded-[15px] [&_.admin-panel]:border [&_.admin-panel]:border-[var(--color-border)] [&_.admin-panel]:bg-white [&_.admin-panel]:p-[25px] [&_.admin-panel]:shadow-sm [&_.admin-panel-head]:flex [&_.admin-panel-head]:items-start [&_.admin-panel-head]:justify-between [&_.admin-panel_h2]:mt-2 [&_.admin-panel_h2]:font-serif [&_.admin-panel_h2]:text-[25px] [&_.admin-panel_h2]:font-semibold [&_.admin-panel_h2]:tracking-[-0.04em] [&_.admin-panel_h2]:text-[var(--color-wine-900)]
  [&_.admin-toolbar]:my-[34px] [&_.admin-toolbar]:flex [&_.admin-toolbar]:items-start [&_.admin-toolbar]:justify-between [&_.admin-toolbar]:gap-5 [&_.admin-toolbar_h2]:m-0 [&_.admin-toolbar_h2]:font-serif [&_.admin-toolbar_h2]:text-[25px] [&_.admin-toolbar_h2]:font-semibold [&_.admin-toolbar_h2]:text-[var(--color-wine-900)] [&_.admin-toolbar_p]:mt-2 [&_.admin-toolbar_p]:text-[15px] [&_.admin-toolbar_p]:text-[#765566] [&_.admin-primary]:rounded-lg [&_.admin-primary]:bg-[var(--color-wine-900)] [&_.admin-primary]:px-3.5 [&_.admin-primary]:py-[11px] [&_.admin-primary]:text-[15px] [&_.admin-primary]:font-bold [&_.admin-primary]:text-white [&_.admin-primary:hover]:bg-[var(--color-wine-800)] [&_.admin-secondary]:rounded-lg [&_.admin-secondary]:border [&_.admin-secondary]:border-[var(--color-border)] [&_.admin-secondary]:bg-white [&_.admin-secondary]:px-3.5 [&_.admin-secondary]:py-[11px] [&_.admin-secondary]:text-[15px] [&_.admin-secondary]:font-bold [&_.admin-secondary]:text-[var(--color-wine-900)] [&_.toolbar-buttons]:flex [&_.toolbar-buttons]:gap-2
  [&_.admin-action-grid]:mt-5 [&_.admin-action-grid]:grid [&_.admin-action-grid]:gap-3 [&_.admin-action-grid]:md:grid-cols-3 [&_.admin-action-grid_button]:min-h-[145px] [&_.admin-action-grid_button]:rounded-xl [&_.admin-action-grid_button]:border [&_.admin-action-grid_button]:border-[var(--color-border)] [&_.admin-action-grid_button]:bg-[linear-gradient(135deg,#fff,#b9e4e8)] [&_.admin-action-grid_button]:p-[19px] [&_.admin-action-grid_button]:text-left [&_.admin-action-grid_button]:text-[var(--color-wine-900)] [&_.admin-action-grid_button:hover]:border-[var(--color-rose-500)] [&_.admin-action-grid_span]:block [&_.admin-action-grid_span]:text-xl [&_.admin-action-grid_strong]:my-2 [&_.admin-action-grid_strong]:block [&_.admin-action-grid_strong]:font-serif [&_.admin-action-grid_strong]:text-[17px] [&_.admin-action-grid_p]:m-0 [&_.admin-action-grid_p]:text-[15px] [&_.admin-action-grid_p]:text-[var(--color-muted)]
  [&_.table-panel]:overflow-x-auto [&_.table-panel]:p-0 [&_.table-panel_table]:min-w-[730px] [&_.table-panel_table]:w-full [&_.table-panel_table]:border-collapse [&_.table-panel_th]:bg-[var(--color-blush-300)] [&_.table-panel_th]:px-5 [&_.table-panel_th]:py-[15px] [&_.table-panel_th]:text-left [&_.table-panel_th]:text-[15px] [&_.table-panel_th]:uppercase [&_.table-panel_th]:tracking-[0.1em] [&_.table-panel_th]:text-[var(--color-wine-950)] [&_.table-panel_td]:border-t [&_.table-panel_td]:border-[var(--color-border)] [&_.table-panel_td]:px-5 [&_.table-panel_td]:py-[18px] [&_.table-panel_td]:text-[15px] [&_.table-panel_td]:text-[var(--color-ink)] [&_.table-panel_td_small]:mt-1 [&_.table-panel_td_small]:block [&_.table-panel_td_small]:max-w-[350px] [&_.table-panel_td_small]:text-[15px] [&_.table-panel_td_small]:text-[var(--color-muted)] [&_.status]:inline-block [&_.status]:rounded-full [&_.status]:px-2 [&_.status]:py-1 [&_.status]:text-[15px] [&_.status]:font-bold [&_.status.active]:bg-[#e5f8eb] [&_.status.active]:text-[#14643c] [&_.status.inactive]:bg-[#ffe9e6] [&_.status.inactive]:text-[#8d1d1d] [&_.row-actions]:flex [&_.row-actions]:gap-2.5 [&_.admin-row-action]:text-[15px] [&_.admin-row-action]:font-bold [&_.admin-row-action]:text-[var(--color-ink)] [&_.admin-row-action.danger]:text-[var(--color-danger)]
  [&_.admin-form]:mb-5 [&_.admin-form]:grid [&_.admin-form]:gap-3.5 [&_.admin-form]:rounded-[13px] [&_.admin-form]:border [&_.admin-form]:border-[var(--color-border)] [&_.admin-form]:bg-[linear-gradient(120deg,#fff9ee,#fff)] [&_.admin-form]:p-5 [&_.admin-form]:md:grid-cols-2 [&_.admin-form]:xl:grid-cols-3 [&_.admin-form.compact]:xl:grid-cols-4 [&_.admin-form_label]:text-[15px] [&_.admin-form_label]:font-bold [&_.admin-form_label]:text-[#674256] [&_.admin-form_input]:mt-2 [&_.admin-form_input]:w-full [&_.admin-form_input]:rounded-lg [&_.admin-form_input]:border [&_.admin-form_input]:border-[#bd557955] [&_.admin-form_input]:p-2.5 [&_.admin-form_input]:focus-visible:ring-2 [&_.admin-form_input]:focus-visible:ring-[var(--color-rose-500)]/30 [&_.admin-form_select]:mt-2 [&_.admin-form_select]:w-full [&_.admin-form_select]:rounded-lg [&_.admin-form_select]:border [&_.admin-form_select]:border-[#bd557955] [&_.admin-form_select]:p-2.5 [&_.form-hint]:self-center [&_.form-hint]:text-[15px] [&_.form-hint]:leading-relaxed [&_.form-hint]:text-[#765566]
  [&_.manager-grid]:grid [&_.manager-grid]:gap-3.5 [&_.manager-grid]:md:grid-cols-2 [&_.manager-grid]:xl:grid-cols-3 [&_.manager-grid_article]:relative [&_.manager-grid_article]:rounded-[13px] [&_.manager-grid_article]:border [&_.manager-grid_article]:border-[var(--color-border)] [&_.manager-grid_article]:bg-[linear-gradient(145deg,#fff,#d9f1f3)] [&_.manager-grid_article]:p-[21px] [&_.manager-grid_article]:shadow-[0_12px_24px_#0b2d3f0d] [&_.manager-card-actions]:absolute [&_.manager-card-actions]:right-4 [&_.manager-card-actions]:top-4 [&_.manager-card-actions]:flex [&_.manager-card-actions]:gap-2 [&_.manager-card-actions_button]:grid [&_.manager-card-actions_button]:size-9 [&_.manager-card-actions_button]:place-items-center [&_.manager-card-actions_button]:rounded-full [&_.manager-card-actions_button]:transition [&_.manager-card-actions_button:hover]:-translate-y-0.5 [&_.manager-edit]:border [&_.manager-edit]:border-[var(--color-border)] [&_.manager-edit]:bg-white [&_.manager-edit]:text-[var(--color-wine-900)] [&_.manager-delete]:border [&_.manager-delete]:border-red-200 [&_.manager-delete]:bg-red-50 [&_.manager-delete]:text-[var(--color-danger)] [&_.manager-avatar]:grid [&_.manager-avatar]:size-[42px] [&_.manager-avatar]:place-items-center [&_.manager-avatar]:rounded-full [&_.manager-avatar]:bg-[linear-gradient(135deg,var(--color-wine-950),var(--color-rose-500))] [&_.manager-avatar]:text-[15px] [&_.manager-avatar]:font-bold [&_.manager-avatar]:text-white [&_.manager-grid_h3]:mb-1 [&_.manager-grid_h3]:mt-4 [&_.manager-grid_h3]:text-[19px] [&_.manager-grid_h3]:font-bold [&_.manager-grid_h3]:text-[var(--color-wine-900)] [&_.manager-grid_p]:m-0 [&_.manager-grid_p]:text-[15px] [&_.manager-grid_p]:text-[var(--color-muted)] [&_.manager-area]:mt-5 [&_.manager-area]:border-t [&_.manager-area]:border-[var(--color-border)] [&_.manager-area]:pt-3.5 [&_.manager-area_small]:block [&_.manager-area_small]:text-[15px] [&_.manager-area_small]:uppercase [&_.manager-area_small]:text-[var(--color-muted)] [&_.manager-area_strong]:mt-1 [&_.manager-area_strong]:block [&_.manager-area_strong]:text-[15px] [&_.manager-area_strong]:text-[var(--color-wine-900)]
  [&_.audit-list_article]:flex [&_.audit-list_article]:items-center [&_.audit-list_article]:gap-3 [&_.audit-list_article]:border-b [&_.audit-list_article]:border-[var(--color-border)] [&_.audit-list_article]:py-3.5 [&_.audit-dot]:size-2 [&_.audit-dot]:rounded-full [&_.audit-dot]:bg-[var(--color-rose-500)] [&_.audit-list_strong]:text-[15px] [&_.audit-list_strong]:text-[var(--color-wine-900)] [&_.audit-list_p]:m-0 [&_.audit-list_p]:text-[15px] [&_.audit-list_p]:text-[#876577] [&_.audit-list_time]:ml-auto [&_.audit-list_time]:text-[15px] [&_.audit-list_time]:text-[#876577]
  [&_.modal-backdrop]:fixed [&_.modal-backdrop]:inset-0 [&_.modal-backdrop]:z-50 [&_.modal-backdrop]:grid [&_.modal-backdrop]:place-items-center [&_.modal-backdrop]:bg-[#390d2a75] [&_.modal-backdrop]:p-5 [&_.modal-backdrop]:backdrop-blur-sm [&_.admin-modal]:w-full [&_.admin-modal]:max-w-[510px] [&_.admin-modal]:rounded-[15px] [&_.admin-modal]:border [&_.admin-modal]:border-[var(--color-border)] [&_.admin-modal]:bg-white [&_.admin-modal]:shadow-2xl [&_.modal-head]:flex [&_.modal-head]:items-center [&_.modal-head]:justify-between [&_.modal-head]:border-b [&_.modal-head]:border-[var(--color-border)] [&_.modal-head]:p-[21px_23px] [&_.modal-head_h2]:m-0 [&_.modal-head_h2]:font-serif [&_.modal-head_h2]:text-[23px] [&_.modal-head_h2]:text-[var(--color-wine-900)] [&_.modal-form]:grid [&_.modal-form]:gap-4 [&_.modal-form]:p-[23px] [&_.confirm-content]:grid [&_.confirm-content]:gap-4 [&_.confirm-content]:p-[23px] [&_.modal-form_label]:text-[15px] [&_.modal-form_label]:font-bold [&_.modal-form_label]:text-[#765566] [&_.modal-form_input]:mt-2 [&_.modal-form_input]:w-full [&_.modal-form_input]:rounded-lg [&_.modal-form_input]:border [&_.modal-form_input]:border-[#bd557955] [&_.modal-form_input]:p-2.5 [&_.modal-form_select]:mt-2 [&_.modal-form_select]:w-full [&_.modal-form_select]:rounded-lg [&_.modal-form_select]:border [&_.modal-form_select]:border-[#bd557955] [&_.modal-form_select]:p-2.5 [&_.modal-actions]:mt-1 [&_.modal-actions]:flex [&_.modal-actions]:justify-end [&_.modal-actions]:gap-2 [&_.admin-danger]:rounded-lg [&_.admin-danger]:bg-[var(--color-danger)] [&_.admin-danger]:px-3.5 [&_.admin-danger]:py-[11px] [&_.admin-danger]:text-[15px] [&_.admin-danger]:font-bold [&_.admin-danger]:text-white
  max-[900px]:[&_.admin-sidebar]:w-[210px] max-[900px]:[&_.admin-main]:ml-[210px] max-[900px]:[&_.admin-main]:p-7 max-[620px]:[&_.admin-sidebar]:relative max-[620px]:[&_.admin-sidebar]:w-full max-[620px]:[&_.admin-sidebar]:min-h-0 max-[620px]:[&_.admin-main]:ml-0 max-[620px]:[&_.admin-main]:p-[28px_18px] max-[620px]:[&_.admin-head]:block max-[620px]:[&_.admin-live]:mt-4 max-[620px]:[&_.admin-live]:inline-block max-[620px]:[&_.admin-toolbar]:block max-[620px]:[&_.toolbar-buttons]:mt-3.5 max-[620px]:[&_.audit-list_time]:hidden`;

export function AdminConsole() {
  const router = useRouter();
  const { showAlert } = useAlert();
  const [tab, setTab] = useState<Tab>("Overview");
  const [overview, setOverview] = useState<Overview>();
  const [violations, setViolations] = useState<Violation[]>([]);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [audit, setAudit] = useState<Audit[]>([]);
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
  if (loading && !overview)
    return (
      <main className="grid min-h-dvh place-content-center gap-3.5 bg-[var(--color-cream-50)] text-[var(--color-wine-900)]">
        <span className="mx-auto size-[30px] animate-spin rounded-full border-[3px] border-[var(--color-rose-500)]/20 border-t-[var(--color-wine-900)]" />{" "}
        Loading administration workspace…
      </main>
    );
  return (
    <div className={adminShellClass}>
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/">
          <span>T</span>
          <b>TARS</b>
        </a>
        <p className="mb-3 mt-10 hidden text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-blush-300)] lg:block">
          Administration
        </p>
        <nav>
          {tabs.map((item) => (
            <button
              key={item}
              className={tab === item ? "admin-nav active" : "admin-nav"}
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ))}
        </nav>
        <div className="admin-user">
          <div className="admin-avatar">AR</div>
          <div>
            <strong>Ananya Rao</strong>
            <small className="text-[15px]">System administrator</small>
          </div>
        </div>
        <button className="admin-logout" onClick={logout}>
          <span>↪</span> Log out
        </button>
      </aside>
      <main className="admin-main">
        {tab === "Overview" && (
          <OverviewPanel
            metrics={overview?.metrics ?? []}
            assignmentSummary={overview?.assignmentSummary}
            audit={overview?.recentAudit ?? []}
            setTab={setTab}
          />
        )}
        {tab === "Violation types" && (
          <ViolationsPanel
            violations={violations}
            onCreate={() => setModal({ kind: "create-violation" })}
            onChangeStatus={(item) =>
              setModal({ kind: "confirm-violation-status", item })
            }
            onEdit={(item) => setModal({ kind: "edit-violation", item })}
          />
        )}
        {tab === "Area managers" && (
          <ManagersPanel
            managers={managers}
            areas={areas}
            onCreate={() => setModal({ kind: "create-manager" })}
            onAssign={() => setModal({ kind: "assign-manager" })}
            onEditArea={(item) => setModal({ kind: "edit-manager-area", item })}
            onDelete={(item) => setModal({ kind: "delete-manager", item })}
          />
        )}
        {tab === "Areas" && (
          <AreasPanel
            areas={areas}
            onCreate={() => setModal({ kind: "create-area" })}
            onEdit={(item) => setModal({ kind: "edit-area", item })}
          />
        )}
        {tab === "Audit trail" && <AuditPanel audit={audit} />}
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

function OverviewPanel({
  metrics,
  assignmentSummary,
  audit,
  setTab,
}: {
  metrics: Overview["metrics"];
  assignmentSummary?: Overview["assignmentSummary"];
  audit: Audit[];
  setTab: (tab: Tab) => void;
}) {
  const valueFor = (label: string) =>
    metrics.find((metric) => metric.label === label)?.value ?? "0";

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-3 border-b border-[var(--color-border)] pb-7">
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
            <button
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--color-wine-900)] px-4 py-2.5 text-[15px] font-bold text-white transition hover:bg-[var(--color-wine-800)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] focus-visible:ring-offset-2"
              onClick={() => setTab("Violation types")}
            >
              Manage types
              <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
            </button>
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
          <button
            className="mt-8 inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-white/40 px-4 py-2.5 text-[15px] font-bold transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            onClick={() => setTab("Area managers")}
          >
            Manage area managers
            <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
          </button>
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
          <button
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-[15px] font-bold text-[var(--color-rose-700)] transition hover:bg-[var(--color-cream-100)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
            onClick={() => setTab("Audit trail")}
          >
            View full log
            <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
          </button>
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
      <section className="admin-toolbar">
        <div>
          <h2>Traffic violation catalogue</h2>
          <p>
            Active types are available when police officers issue an e-challan.
          </p>
        </div>
        <button className="admin-primary" onClick={onCreate}>
          + Add violation type
        </button>
      </section>
      <section className="admin-panel table-panel">
        <table>
          <thead>
            <tr>
              <th>Violation</th>
              <th>Code</th>
              <th>Current fine</th>
              <th>Scheduled changes</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {violations.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.name}</strong>
                  <small className="text-[15px]">{item.description}</small>
                </td>
                <td>
                  <code>{item.code}</code>
                </td>
                <td className="money">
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
                <td className="min-w-[170px] text-[15px]">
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
                <td>
                  <span
                    className={
                      !item.isActive
                        ? "status inactive"
                        : item.fineStatus === "scheduled"
                          ? "status bg-[#fff4d6] text-[#785900]"
                          : "status active"
                    }
                  >
                    {!item.isActive
                      ? "Inactive"
                      : item.fineStatus === "scheduled"
                        ? "Scheduled"
                        : "Active"}
                  </span>
                </td>
                <td>
                  <div className="row-actions flex-wrap">
                    <button
                      className="admin-row-action"
                      onClick={() => onEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      className={
                        item.isActive
                          ? "admin-row-action danger"
                          : "admin-row-action"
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
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-border)] pb-6">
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
        <button className="admin-primary min-h-11" onClick={onCreate}>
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
                  className="admin-secondary min-h-11"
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
      <section className="admin-toolbar">
        <div>
          <h2>Area manager accounts</h2>
          <p>
            Review current assignments, clear outdated records, and assign each
            area to one manager.
          </p>
        </div>
        <div className="toolbar-buttons">
          <button className="admin-secondary" onClick={onAssign}>
            Assign area
          </button>
          <button className="admin-primary" onClick={onCreate}>
            + Create manager
          </button>
        </div>
      </section>
      {areas.some((area) => (area.assignedManagers?.length ?? 0) > 1) && (
        <section className="admin-panel">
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
        <div className="admin-panel text-[15px] text-[var(--color-muted)]">
          No area managers are available. Create an account to assign a
          jurisdiction.
        </div>
      )}
    </>
  );
}
function AuditPanel({ audit }: { audit: Audit[] }) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <p className="admin-kicker">Immutable activity</p>
          <h2>Administration audit trail</h2>
        </div>
      </div>
      {audit.length ? (
        <AuditList audit={audit} />
      ) : (
        <p className="admin-empty">
          No changes have been recorded in this session yet.
        </p>
      )}
    </section>
  );
}
function AuditList({ audit }: { audit: Audit[] }) {
  return (
    <div className="audit-list">
      {audit.map((event) => (
        <article key={event.id}>
          <span className="audit-dot" />
          <div>
            <strong>{event.action.replaceAll("_", " ")}</strong>
            <p>
              {event.actor} · {event.resourceType.replaceAll("_", " ")}
            </p>
          </div>
          <time>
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
function ModalFrame({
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
      className="modal-backdrop !bg-black/60"
      role="presentation"
      onMouseDown={onClose}
    >
      <section
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h2 id="modal-title">{title}</h2>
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
function ViolationDetailsModal({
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
        className="modal-form max-h-[75dvh] overflow-y-auto"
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
                        className="admin-secondary min-h-11"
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
        <label>
          Violation name
          <input name="name" defaultValue={item.name} required />
        </label>
        <label>
          Unique code
          <input name="code" defaultValue={item.code} required />
        </label>
        <label>
          Description
          <input name="description" defaultValue={item.description} />
        </label>
        <label>
          Fine amount (INR)
          <input
            name="amount"
            type="number"
            min="1"
            defaultValue={item.amount}
            required
          />
        </label>
        <label>
          Effective from
          <input
            name="effectiveFrom"
            type="date"
            onClick={openDatePickerOnClick}
            defaultValue={item.effectiveFrom}
            required
          />
        </label>
        <p className="form-hint">
          A future date schedules a change shown in the violation list. Today
          updates the current fine immediately. Existing challan amounts stay
          unchanged.
        </p>
        <div className="modal-actions">
          <button type="button" className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            disabled={cancelling}
            className="admin-primary disabled:opacity-50"
          >
            Save changes
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
function ConfirmViolationStatusModal({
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
      <div className="confirm-content">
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
        <div className="modal-actions">
          <button className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className={deactivating ? "admin-danger" : "admin-primary"}
            onClick={onConfirm}
          >
            {deactivating ? "Deactivate" : "Reactivate"}
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
function ConfirmDeleteModal({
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
      <div className="confirm-content">
        <p>
          Permanently delete <strong>{item.name}</strong> and their area and
          officer assignments? Audit events will remain available.
        </p>
        <div className="modal-actions">
          <button className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="admin-danger" onClick={confirm} disabled={busy}>
            {busy ? "Removing…" : "Remove account"}
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
function AreaAssignments({ areas }: { areas: Area[] }) {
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

function AreaFormModal({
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
      <form className="modal-form" onSubmit={submit}>
        <label>
          Area name
          <input
            name="name"
            defaultValue={item?.name ?? ""}
            maxLength={100}
            required
          />
        </label>
        <label>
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
        <label>
          Status
          <select
            name="status"
            defaultValue={item?.isActive === false ? "inactive" : "active"}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
        <p className="form-hint">
          Only active areas can receive new manager assignments. Existing
          assignments stay reserved if an area is made inactive.
        </p>
        <div className="modal-actions">
          <button
            type="button"
            className="admin-secondary"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button className="admin-primary" disabled={busy}>
            {busy ? "Saving…" : item ? "Save area" : "Add area"}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

function EditManagerAreaModal({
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
      <form className="modal-form" onSubmit={submit}>
        <p className="form-hint">
          Confirm the area for <strong>{item.name}</strong>, or remove the
          assignment. An unassigned manager cannot sign in until assigned again.
        </p>
        {
          <>
            <label>
              Area
              <select name="areaId" defaultValue={item.areaId ?? ""} required>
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
            <label>
              Active from
              <input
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
        <div className="modal-actions">
          {item.areaId && (
            <button
              type="button"
              className="admin-secondary mr-auto border-red-200 text-[var(--color-danger)]"
              onClick={remove}
              disabled={busy}
            >
              {busy ? "Working…" : "Remove assignment"}
            </button>
          )}
          <button type="button" className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          {
            <button
              className="admin-primary"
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
function CreateViolationModal({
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
      <form className="modal-form" onSubmit={submit}>
        <label>
          Violation name
          <input
            name="name"
            required
            placeholder="e.g. Parking in a no-parking zone"
          />
        </label>
        <label>
          Unique code
          <input name="code" required placeholder="PARK-NP" />
        </label>
        <label>
          Description
          <input
            name="description"
            placeholder="A clear explanation officers will see."
          />
        </label>
        <label>
          Fine amount (INR)
          <input name="amount" type="number" min="1" required />
        </label>
        <label>
          Effective from
          <input
            name="effectiveFrom"
            type="date"
            onClick={openDatePickerOnClick}
            required
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="admin-primary">Save violation type</button>
        </div>
      </form>
    </ModalFrame>
  );
}
function CreateManagerModal({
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
      <form className="modal-form" onSubmit={submit}>
        <label>
          Full name
          <input name="name" required placeholder="Manager name" />
        </label>
        <label>
          Mobile number
          <input
            name="mobile"
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{10}"
            maxLength={10}
            required
            placeholder="10-digit mobile number"
          />
        </label>
        <label>
          Jurisdiction
          <select name="areaId" required>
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
          <p className="form-hint">No unassigned active areas are available.</p>
        )}
        <div className="modal-actions">
          <button type="button" className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="admin-primary" disabled={!availableAreas.length}>
            Create account
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
function AssignManagerModal({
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
      <form className="modal-form" onSubmit={submit}>
        <label>
          Area manager
          <select name="managerId">
            {availableManagers.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Assigned area
          <select name="areaId">
            {availableAreas.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {(!availableAreas.length || !availableManagers.length) && (
          <p className="form-hint">
            A manager account and an unassigned area are required.
          </p>
        )}
        <label>
          Active from
          <input
            name="activeFrom"
            type="date"
            onClick={openDatePickerOnClick}
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="admin-primary"
            disabled={!availableAreas.length || !availableManagers.length}
          >
            Save assignment
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
