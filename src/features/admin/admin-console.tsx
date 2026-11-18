"use client";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPenToSquare, faTrash } from "@fortawesome/free-solid-svg-icons";
import { api, ApiError } from "@/lib/api";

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
};
type Area = { id: string; name: string; code: string; isActive: boolean };
type Manager = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  area: string;
  areaId: string | null;
  temporaryPassword?: string;
};
type Audit = {
  id: string;
  actor: string;
  action: string;
  resourceType: string;
  createdAt: string;
};
type Overview = {
  metrics: { label: string; value: string; detail: string }[];
  recentAudit: Audit[];
};
type ModalState =
  | { kind: "create-violation" }
  | { kind: "edit-violation"; item: Violation }
  | { kind: "confirm-violation-status"; item: Violation }
  | { kind: "create-manager" }
  | { kind: "assign-manager" }
  | { kind: "delete-manager"; item: Manager }
  | { kind: "edit-manager-area"; item: Manager }
  | null;
const tabs = [
  "Overview",
  "Violation types",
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
  [&_.admin-notice]:mt-[22px] [&_.admin-notice]:rounded-lg [&_.admin-notice]:p-3 [&_.admin-notice]:text-[15px] [&_.admin-notice.success]:border [&_.admin-notice.success]:border-[#8cd4a9] [&_.admin-notice.success]:bg-[#e9f8ed] [&_.admin-notice.success]:text-[#155934] [&_.admin-notice.error]:border [&_.admin-notice.error]:border-[#f2a49d] [&_.admin-notice.error]:bg-[#fff0ef] [&_.admin-notice.error]:text-[#8d1d1d]
  [&_.admin-action-grid]:mt-5 [&_.admin-action-grid]:grid [&_.admin-action-grid]:gap-3 [&_.admin-action-grid]:md:grid-cols-3 [&_.admin-action-grid_button]:min-h-[145px] [&_.admin-action-grid_button]:rounded-xl [&_.admin-action-grid_button]:border [&_.admin-action-grid_button]:border-[var(--color-border)] [&_.admin-action-grid_button]:bg-[linear-gradient(135deg,#fff,#b9e4e8)] [&_.admin-action-grid_button]:p-[19px] [&_.admin-action-grid_button]:text-left [&_.admin-action-grid_button]:text-[var(--color-wine-900)] [&_.admin-action-grid_button:hover]:border-[var(--color-rose-500)] [&_.admin-action-grid_span]:block [&_.admin-action-grid_span]:text-xl [&_.admin-action-grid_strong]:my-2 [&_.admin-action-grid_strong]:block [&_.admin-action-grid_strong]:font-serif [&_.admin-action-grid_strong]:text-[17px] [&_.admin-action-grid_p]:m-0 [&_.admin-action-grid_p]:text-[15px] [&_.admin-action-grid_p]:text-[var(--color-muted)]
  [&_.table-panel]:overflow-x-auto [&_.table-panel]:p-0 [&_.table-panel_table]:min-w-[730px] [&_.table-panel_table]:w-full [&_.table-panel_table]:border-collapse [&_.table-panel_th]:bg-[var(--color-blush-300)] [&_.table-panel_th]:px-5 [&_.table-panel_th]:py-[15px] [&_.table-panel_th]:text-left [&_.table-panel_th]:text-[15px] [&_.table-panel_th]:uppercase [&_.table-panel_th]:tracking-[0.1em] [&_.table-panel_th]:text-[var(--color-wine-950)] [&_.table-panel_td]:border-t [&_.table-panel_td]:border-[var(--color-border)] [&_.table-panel_td]:px-5 [&_.table-panel_td]:py-[18px] [&_.table-panel_td]:text-[15px] [&_.table-panel_td]:text-[var(--color-ink)] [&_.table-panel_td_small]:mt-1 [&_.table-panel_td_small]:block [&_.table-panel_td_small]:max-w-[350px] [&_.table-panel_td_small]:text-[15px] [&_.table-panel_td_small]:text-[var(--color-muted)] [&_.status]:inline-block [&_.status]:rounded-full [&_.status]:px-2 [&_.status]:py-1 [&_.status]:text-[15px] [&_.status]:font-bold [&_.status.active]:bg-[#e5f8eb] [&_.status.active]:text-[#14643c] [&_.status.inactive]:bg-[#ffe9e6] [&_.status.inactive]:text-[#8d1d1d] [&_.row-actions]:flex [&_.row-actions]:gap-2.5 [&_.admin-row-action]:text-[15px] [&_.admin-row-action]:font-bold [&_.admin-row-action]:text-[var(--color-ink)] [&_.admin-row-action.danger]:text-[var(--color-danger)]
  [&_.admin-form]:mb-5 [&_.admin-form]:grid [&_.admin-form]:gap-3.5 [&_.admin-form]:rounded-[13px] [&_.admin-form]:border [&_.admin-form]:border-[var(--color-border)] [&_.admin-form]:bg-[linear-gradient(120deg,#fff9ee,#fff)] [&_.admin-form]:p-5 [&_.admin-form]:md:grid-cols-2 [&_.admin-form]:xl:grid-cols-3 [&_.admin-form.compact]:xl:grid-cols-4 [&_.admin-form_label]:text-[15px] [&_.admin-form_label]:font-bold [&_.admin-form_label]:text-[#674256] [&_.admin-form_input]:mt-2 [&_.admin-form_input]:w-full [&_.admin-form_input]:rounded-lg [&_.admin-form_input]:border [&_.admin-form_input]:border-[#bd557955] [&_.admin-form_input]:p-2.5 [&_.admin-form_input]:focus-visible:ring-2 [&_.admin-form_input]:focus-visible:ring-[var(--color-rose-500)]/30 [&_.admin-form_select]:mt-2 [&_.admin-form_select]:w-full [&_.admin-form_select]:rounded-lg [&_.admin-form_select]:border [&_.admin-form_select]:border-[#bd557955] [&_.admin-form_select]:p-2.5 [&_.form-hint]:self-center [&_.form-hint]:text-[15px] [&_.form-hint]:leading-relaxed [&_.form-hint]:text-[#765566]
  [&_.manager-grid]:grid [&_.manager-grid]:gap-3.5 [&_.manager-grid]:md:grid-cols-2 [&_.manager-grid]:xl:grid-cols-3 [&_.manager-grid_article]:relative [&_.manager-grid_article]:rounded-[13px] [&_.manager-grid_article]:border [&_.manager-grid_article]:border-[var(--color-border)] [&_.manager-grid_article]:bg-[linear-gradient(145deg,#fff,#d9f1f3)] [&_.manager-grid_article]:p-[21px] [&_.manager-grid_article]:shadow-[0_12px_24px_#0b2d3f0d] [&_.manager-card-actions]:absolute [&_.manager-card-actions]:right-4 [&_.manager-card-actions]:top-4 [&_.manager-card-actions]:flex [&_.manager-card-actions]:gap-2 [&_.manager-card-actions_button]:grid [&_.manager-card-actions_button]:size-9 [&_.manager-card-actions_button]:place-items-center [&_.manager-card-actions_button]:rounded-full [&_.manager-card-actions_button]:transition [&_.manager-card-actions_button:hover]:-translate-y-0.5 [&_.manager-edit]:border [&_.manager-edit]:border-[var(--color-border)] [&_.manager-edit]:bg-white [&_.manager-edit]:text-[var(--color-wine-900)] [&_.manager-delete]:border [&_.manager-delete]:border-red-200 [&_.manager-delete]:bg-red-50 [&_.manager-delete]:text-[var(--color-danger)] [&_.manager-avatar]:grid [&_.manager-avatar]:size-[42px] [&_.manager-avatar]:place-items-center [&_.manager-avatar]:rounded-full [&_.manager-avatar]:bg-[linear-gradient(135deg,var(--color-wine-950),var(--color-rose-500))] [&_.manager-avatar]:text-[15px] [&_.manager-avatar]:font-bold [&_.manager-avatar]:text-white [&_.manager-grid_h3]:mb-1 [&_.manager-grid_h3]:mt-4 [&_.manager-grid_h3]:text-[19px] [&_.manager-grid_h3]:font-bold [&_.manager-grid_h3]:text-[var(--color-wine-900)] [&_.manager-grid_p]:m-0 [&_.manager-grid_p]:text-[15px] [&_.manager-grid_p]:text-[var(--color-muted)] [&_.manager-area]:mt-5 [&_.manager-area]:border-t [&_.manager-area]:border-[var(--color-border)] [&_.manager-area]:pt-3.5 [&_.manager-area_small]:block [&_.manager-area_small]:text-[15px] [&_.manager-area_small]:uppercase [&_.manager-area_small]:text-[var(--color-muted)] [&_.manager-area_strong]:mt-1 [&_.manager-area_strong]:block [&_.manager-area_strong]:text-[15px] [&_.manager-area_strong]:text-[var(--color-wine-900)]
  [&_.audit-list_article]:flex [&_.audit-list_article]:items-center [&_.audit-list_article]:gap-3 [&_.audit-list_article]:border-b [&_.audit-list_article]:border-[var(--color-border)] [&_.audit-list_article]:py-3.5 [&_.audit-dot]:size-2 [&_.audit-dot]:rounded-full [&_.audit-dot]:bg-[var(--color-rose-500)] [&_.audit-list_strong]:text-[15px] [&_.audit-list_strong]:text-[var(--color-wine-900)] [&_.audit-list_p]:m-0 [&_.audit-list_p]:text-[15px] [&_.audit-list_p]:text-[#876577] [&_.audit-list_time]:ml-auto [&_.audit-list_time]:text-[15px] [&_.audit-list_time]:text-[#876577]
  [&_.modal-backdrop]:fixed [&_.modal-backdrop]:inset-0 [&_.modal-backdrop]:z-50 [&_.modal-backdrop]:grid [&_.modal-backdrop]:place-items-center [&_.modal-backdrop]:bg-[#390d2a75] [&_.modal-backdrop]:p-5 [&_.modal-backdrop]:backdrop-blur-sm [&_.admin-modal]:w-full [&_.admin-modal]:max-w-[510px] [&_.admin-modal]:rounded-[15px] [&_.admin-modal]:border [&_.admin-modal]:border-[var(--color-border)] [&_.admin-modal]:bg-white [&_.admin-modal]:shadow-2xl [&_.modal-head]:flex [&_.modal-head]:items-center [&_.modal-head]:justify-between [&_.modal-head]:border-b [&_.modal-head]:border-[var(--color-border)] [&_.modal-head]:p-[21px_23px] [&_.modal-head_h2]:m-0 [&_.modal-head_h2]:font-serif [&_.modal-head_h2]:text-[23px] [&_.modal-head_h2]:text-[var(--color-wine-900)] [&_.modal-form]:grid [&_.modal-form]:gap-4 [&_.modal-form]:p-[23px] [&_.confirm-content]:grid [&_.confirm-content]:gap-4 [&_.confirm-content]:p-[23px] [&_.modal-form_label]:text-[15px] [&_.modal-form_label]:font-bold [&_.modal-form_label]:text-[#765566] [&_.modal-form_input]:mt-2 [&_.modal-form_input]:w-full [&_.modal-form_input]:rounded-lg [&_.modal-form_input]:border [&_.modal-form_input]:border-[#bd557955] [&_.modal-form_input]:p-2.5 [&_.modal-form_select]:mt-2 [&_.modal-form_select]:w-full [&_.modal-form_select]:rounded-lg [&_.modal-form_select]:border [&_.modal-form_select]:border-[#bd557955] [&_.modal-form_select]:p-2.5 [&_.modal-actions]:mt-1 [&_.modal-actions]:flex [&_.modal-actions]:justify-end [&_.modal-actions]:gap-2 [&_.admin-danger]:rounded-lg [&_.admin-danger]:bg-[var(--color-danger)] [&_.admin-danger]:px-3.5 [&_.admin-danger]:py-[11px] [&_.admin-danger]:text-[15px] [&_.admin-danger]:font-bold [&_.admin-danger]:text-white
  max-[900px]:[&_.admin-sidebar]:w-[210px] max-[900px]:[&_.admin-main]:ml-[210px] max-[900px]:[&_.admin-main]:p-7 max-[620px]:[&_.admin-sidebar]:relative max-[620px]:[&_.admin-sidebar]:w-full max-[620px]:[&_.admin-sidebar]:min-h-0 max-[620px]:[&_.admin-main]:ml-0 max-[620px]:[&_.admin-main]:p-[28px_18px] max-[620px]:[&_.admin-head]:block max-[620px]:[&_.admin-live]:mt-4 max-[620px]:[&_.admin-live]:inline-block max-[620px]:[&_.admin-toolbar]:block max-[620px]:[&_.toolbar-buttons]:mt-3.5 max-[620px]:[&_.audit-list_time]:hidden`;

export function AdminConsole() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("Overview");
  const [overview, setOverview] = useState<Overview>();
  const [violations, setViolations] = useState<Violation[]>([]);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [audit, setAudit] = useState<Audit[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<ModalState>(null);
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
    await api("/auth/logout", { method: "POST" });
    router.replace("/");
  }
  async function post(path: string, body: unknown, successMessage: string) {
    setError("");
    setNotice("");
    try {
      await api(path, { method: "POST", body: JSON.stringify(body) });
      setNotice(successMessage);
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "We could not save that change.",
      );
    }
  }
  async function updateViolationStatus(item: Violation) {
    setError("");
    try {
      await api(`/admin/violation-types/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      setNotice(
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
    setNotice("");
    try {
      await api(path, { method: "PATCH", body: JSON.stringify(body) });
      setNotice(message);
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
      setNotice("Area manager account and active area assignments removed.");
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
        {notice && <div className="admin-notice success">{notice}</div>}
        {error && <div className="admin-notice error">{error}</div>}
        {tab === "Overview" && (
          <OverviewPanel
            metrics={overview?.metrics ?? []}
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
        {tab === "Audit trail" && <AuditPanel audit={audit} />}
      </main>
      {modal?.kind === "edit-violation" && (
        <ViolationDetailsModal
          item={modal.item}
          onClose={() => setModal(null)}
          onSave={async (value) => {
            setError("");
            try {
              await api(`/admin/violation-types/${modal.item.id}`, {
                method: "PATCH",
                body: JSON.stringify(value),
              });
              setNotice("Violation type and fine amount updated.");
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
              setNotice(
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
          onSave={(value) =>
            post(
              "/admin/area-managers",
              value,
              "Area manager account created and assigned. They can sign in immediately using the Staff portal.",
            ).then(() => setModal(null))
          }
        />
      )}
      {modal?.kind === "assign-manager" && (
        <AssignManagerModal
          managers={managers}
          areas={areas}
          onClose={() => setModal(null)}
          onSave={(value) =>
            post(
              "/admin/area-manager-assignments",
              value,
              "Area assignment saved and applied immediately.",
            ).then(() => setModal(null))
          }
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
          onSave={async (value) => {
            await post(
              "/admin/area-manager-assignments",
              value,
              "Area assignment updated and applied immediately.",
            );
            setModal(null);
          }}
        />
      )}
    </div>
  );
}

function OverviewPanel({
  metrics,
  audit,
  setTab,
}: {
  metrics: Overview["metrics"];
  audit: Audit[];
  setTab: (tab: Tab) => void;
}) {
  return (
    <>
      <header className="mb-8">
        <h1 className="font-serif text-[32px] font-semibold tracking-tight text-[var(--color-wine-900)]">
          Overview
        </h1>
      </header>
      <section className="admin-metrics">
        {metrics.map((metric) => (
          <article key={metric.label}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            <small className="text-[15px]">{metric.detail}</small>
          </article>
        ))}
      </section>
      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <p className="admin-kicker">Administration tools</p>
            <h2>Safely manage system policy</h2>
          </div>
        </div>
        <div className="admin-action-grid">
          {[
            [
              "Violation types",
              "Manage violations and their effective-dated fine amounts.",
            ],
            [
              "Area managers",
              "Provision managers and assign their jurisdiction.",
            ],
          ].map(([name, detail]) => (
            <button key={name} onClick={() => setTab(name as Tab)}>
              <span>↗</span>
              <strong>{name}</strong>
              <p>{detail}</p>
            </button>
          ))}
        </div>
      </section>
      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <p className="admin-kicker">Recent activity</p>
            <h2>Audit timeline</h2>
          </div>
          <button
            className="admin-text-link"
            onClick={() => setTab("Audit trail")}
          >
            View all
          </button>
        </div>
        {audit.length ? (
          <AuditList audit={audit} />
        ) : (
          <p className="admin-empty">
            Configuration changes will appear here with their actor and
            timestamp.
          </p>
        )}
      </section>
    </>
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
              <th>Fine amount</th>
              <th>Active from</th>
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
                </td>
                <td>
                  {item.effectiveFrom ? formatDate(item.effectiveFrom) : "—"}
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
                  <div className="row-actions">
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
            Provision credentials and immediately assign each manager to an
            active jurisdiction.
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
      <section className="manager-grid">
        {managers.map((manager) => (
          <article key={manager.id}>
            <div className="manager-card-actions">
              <button
                className="manager-edit"
                aria-label={`Edit ${manager.name} area`}
                onClick={() => onEditArea(manager)}
              >
                <FontAwesomeIcon icon={faPenToSquare} aria-hidden="true" />
              </button>
              <button
                className="manager-delete"
                aria-label={`Remove ${manager.name}`}
                onClick={() => onDelete(manager)}
              >
                <FontAwesomeIcon icon={faTrash} aria-hidden="true" />
              </button>
            </div>
            <div className="manager-avatar">
              {manager.name
                .split(" ")
                .map((part) => part[0])
                .slice(0, 2)
                .join("")}
            </div>
            <h3>{manager.name}</h3>
            <p>{manager.email}</p>
            <div className="manager-area">
              <small className="text-[15px]">Assigned area</small>
              <strong>{manager.area}</strong>
            </div>
          </article>
        ))}
      </section>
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
  onSave,
}: {
  item: Violation;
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
    <ModalFrame title="Edit violation type and fine" onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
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
            defaultValue={item.effectiveFrom}
            required
          />
        </label>
        <p className="form-hint">
          A future date schedules the new amount while preserving the currently
          effective fine and all historic challan snapshots.
        </p>
        <div className="modal-actions">
          <button type="button" className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="admin-primary">Save changes</button>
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
  onConfirm: () => void;
}) {
  return (
    <ModalFrame title="Remove area manager" onClose={onClose}>
      <div className="confirm-content">
        <p>
          Remove <strong>{item.name}</strong> and their active area assignment?
          This account will no longer be able to sign in.
        </p>
        <div className="modal-actions">
          <button className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="admin-danger" onClick={onConfirm}>
            Remove account
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
function EditManagerAreaModal({
  item,
  areas,
  onClose,
  onSave,
}: {
  item: Manager;
  areas: Area[];
  onClose: () => void;
  onSave: (value: {
    managerId: string;
    areaId: string;
    activeFrom: string;
  }) => void;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      managerId: item.id,
      areaId: String(form.get("areaId")),
      activeFrom: String(form.get("activeFrom")),
    });
  };
  return (
    <ModalFrame title="Edit assigned area" onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <p className="form-hint">
          Updating <strong>{item.name}</strong>. Only the area assignment can be
          changed here.
        </p>
        <label>
          Assigned area
          <select name="areaId" defaultValue={item.areaId ?? ""} required>
            <option value="" disabled>
              Select an area
            </option>
            {areas
              .filter((area) => area.isActive)
              .map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          Active from
          <input
            name="activeFrom"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="admin-primary">Save assignment</button>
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
          <input name="effectiveFrom" type="date" required />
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
  onSave: (value: {
    name: string;
    email: string;
    password: string;
    areaId: string;
  }) => void;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      name: String(form.get("name")),
      email: String(form.get("email")),
      password: String(form.get("password")),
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
          Work email
          <input
            name="email"
            type="email"
            required
            placeholder="manager@tars.local"
          />
        </label>
        <label>
          Initial password
          <input
            name="password"
            type="password"
            minLength={12}
            autoComplete="new-password"
            required
          />
        </label>
        <label>
          Jurisdiction
          <select name="areaId" required>
            <option value="">Select an active area</option>
            {areas
              .filter((area) => area.isActive)
              .map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
          </select>
        </label>
        <p className="form-hint">
          Use a unique, secure password. TARS never returns or displays it after
          account creation.
        </p>
        <div className="modal-actions">
          <button type="button" className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="admin-primary">Create account</button>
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
            {managers.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Assigned area
          <select name="areaId">
            {areas
              .filter((item) => item.isActive)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          Active from
          <input
            name="activeFrom"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="admin-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="admin-primary">Save assignment</button>
        </div>
      </form>
    </ModalFrame>
  );
}
