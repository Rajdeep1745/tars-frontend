"use client";
import { useWorkspaceData } from "@/components/workspace-data";

import { useAlert } from "@/components/alert-provider";
import { api, API_URL, ApiError } from "@/lib/api";
import { openDatePickerOnClick } from "@/lib/date-picker";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";

export type Officer = {
  id: string;
  name: string;
  mobile: string;
  area: string;
  enabled: boolean;
  assignedAt: string;
  assignmentActive: boolean;
};
export type AssignableOfficer = Pick<Officer, "id" | "name" | "mobile">;
export type Appeal = {
  id: string;
  reference: string;
  reason: string;
  status: string;
  evidence: { id: string; name: string; type: string; size: number }[];
};
export type Overview = {
  manager: { name: string; area: string };
  area: { id: string; name: string };
  metrics: { label: string; value: string }[];
  recentActivity: { label: string; at: string }[];
};
export type Report = {
  area: { id: string; name: string };
  summary: {
    challans: number;
    finesImposed: string;
    finesCollected: string;
    totalViolations: number;
    pendingPayments: number;
    outstanding: string;
  };
  violationRows: { label: string; value: number }[];
  paymentRows: { label: string; value: number }[];
  officerRows: { label: string; value: number }[];
  records: {
    id: string;
    number: string;
    issuedAt: string;
    total: string;
    paymentStatus: string;
  }[];
  generatedAt: string;
};
export type ChallanFilters = {
  q: string;
  officerId: string;
  paymentStatus: string;
  from: string;
  to: string;
};
export type AreaChallan = {
  id: string;
  number: string;
  issuedAt: string;
  location: string;
  total: string;
  paymentStatus: string;
  registration: string;
  officerName: string | null;
  officerId: string | null;
  appealStatus: string | null;
  violations: string[];
};
export type ChallanList = {
  area: { id: string; name: string };
  items: AreaChallan[];
  officers: { id: string; name: string }[];
  total: number;
  page: number;
  pageSize: number;
};
export type ActivityList = {
  area: { id: string; name: string };
  items: {
    id: string;
    type: "challan" | "payment" | "appeal";
    reference: string;
    description: string;
    occurredAt: string;
  }[];
  total: number;
  page: number;
  pageSize: number;
};
export const emptyChallanFilters: ChallanFilters = {
  q: "",
  officerId: "",
  paymentStatus: "",
  from: "",
  to: "",
};
export const sections = [
  "Overview",
  "Officers",
  "Challans",
  "Appeals",
  "Reports",
  "Activity",
] as const;
export type Section = (typeof sections)[number] | "Notifications";

export const sectionRoutes: Record<Section, string> = {
  Notifications: "/manager/notifications",
  Overview: "/manager/overview",
  Officers: "/manager/officers",
  Challans: "/manager/challans",
  Appeals: "/manager/appeals",
  Reports: "/manager/reports",
  Activity: "/manager/activity",
};
export type OfficerModal =
  | { kind: "assign" | "create" }
  | { kind: "edit" | "deactivate" | "remove"; officer: Officer };
export const statusLabels: Record<string, string> = {
  active: "Active",
  inactive: "Inactive",
  scheduled: "Scheduled",
  approved: "Approved",
  rejected: "Rejected",
  submitted: "Submitted",
  under_review: "Under Review",
  paid: "Paid",
  unpaid: "Unpaid",
  awaiting_confirmation: "Awaiting Confirmation",
};
export const status = (value: string) => (
  <span
    className={`rounded-full px-2.5 py-1 text-[15px] font-bold ${["active", "approved"].includes(value) ? "bg-emerald-50 text-emerald-800" : ["inactive", "rejected"].includes(value) ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900"}`}
  >
    {statusLabels[value] ?? value}
  </span>
);
export function Panel({
  title,
  children,
  plain = false,
  action,
}: {
  title: string;
  children: React.ReactNode;
  plain?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <section
      className={`rounded-[14px] border border-[var(--color-border)] p-5 shadow-[0_10px_25px_#0b2d3f0d] sm:p-6 ${plain ? "bg-white" : "bg-[linear-gradient(145deg,#fff_0%,#f3fbfb_100%)]"}`}
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-xl font-semibold text-[var(--color-wine-900)]">
          {title}
        </h2>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}
export function OfficerDialog({
  title,
  children,
  onClose,
  busy = false,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  busy?: boolean;
  wide?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="officer-dialog-title"
      onCancel={(event) => {
        if (busy) event.preventDefault();
        else onClose();
      }}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) onClose();
      }}
      className={`w-[calc(100%-2rem)] rounded-2xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#f3fbfb_100%)] p-0 text-[var(--color-ink)] shadow-[0_30px_80px_#071b2b55] backdrop:bg-[#071b2b]/65 ${wide ? "max-w-4xl" : "max-w-[540px]"}`}
    >
      <div className="flex items-center justify-between gap-4 border-b border-[var(--color-border)] px-5 py-4 sm:px-6">
        <h2
          id="officer-dialog-title"
          className="font-serif text-xl font-semibold text-[var(--color-wine-900)]"
        >
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close dialog"
          onClick={onClose}
          disabled={busy}
          className="grid size-11 shrink-0 place-items-center rounded-lg text-[26px] hover:bg-[var(--color-cream-100)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)] disabled:opacity-50"
        >
          ×
        </button>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </dialog>
  );
}
export function OfficerDetailsFields({ officer }: { officer?: Officer }) {
  return (
    <div className="grid gap-4">
      <label className="text-[15px] font-bold text-[var(--color-wine-900)]">
        Full name
        <input
          name="name"
          type="text"
          defaultValue={officer?.name}
          minLength={3}
          required
          className="mt-2 min-h-12 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
        />
      </label>
      <label className="text-[15px] font-bold text-[var(--color-wine-900)]">
        Mobile number
        <input
          name="mobile"
          type="tel"
          defaultValue={officer?.mobile}
          inputMode="numeric"
          pattern="[0-9]{10}"
          maxLength={10}
          required
          className="mt-2 min-h-12 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
        />
      </label>
    </div>
  );
}
export function AssignmentDateField({
  defaultValue,
}: {
  defaultValue?: string;
}) {
  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return (
    <label className="text-[15px] font-bold text-[var(--color-wine-900)]">
      Assignment starts
      <input
        name="activeFrom"
        type="date"
        onClick={openDatePickerOnClick}
        required
        defaultValue={defaultValue ?? localToday}
        className="mt-2 min-h-12 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
      />
    </label>
  );
}
export function Rows({
  items,
  empty,
}: {
  items: React.ReactNode[];
  empty: string;
}) {
  return (
    <div className="grid gap-4">
      {items.length ? (
        items
      ) : (
        <p className="text-[var(--color-muted)]">{empty}</p>
      )}
    </div>
  );
}
export function Pagination({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  if (total <= pageSize) return null;
  const lastPage = Math.ceil(total / pageSize);
  return (
    <nav
      aria-label="Results pages"
      className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-5"
    >
      <span className="text-[15px] text-[var(--color-muted)]">
        Page {page} of {lastPage}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
          className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-4 font-semibold text-[var(--color-wine-900)] disabled:opacity-50"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= lastPage}
          onClick={() => onChange(page + 1)}
          className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-4 font-semibold text-[var(--color-wine-900)] disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </nav>
  );
}
export const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export function useManagerWorkspace({ section }: { section: Section }) {
  const { snapshot, saveSnapshot } = useWorkspaceData<{
    overview: Overview;
    officers: Officer[];
    assignableOfficers: AssignableOfficer[];
    appeals: Appeal[];
    report: Report;
    initialChallans?: ChallanList;
    initialActivity?: ActivityList;
  }>("manager");
  const [appealBusy, setAppealBusy] = useState<string | null>(null);
  const router = useRouter();
  const { showAlert } = useAlert();
  const [overview, setOverview] = useState<Overview | undefined>(
      () => snapshot?.overview ?? undefined,
    ),
    [officers, setOfficers] = useState<Officer[]>(
      () => snapshot?.officers ?? [],
    ),
    [assignableOfficers, setAssignableOfficers] = useState<AssignableOfficer[]>(
      snapshot?.assignableOfficers ?? [],
    ),
    [assigning, setAssigning] = useState(false),
    [creating, setCreating] = useState(false),
    [officerModal, setOfficerModal] = useState<OfficerModal | null>(null),
    [officerBusy, setOfficerBusy] = useState<string | null>(null),
    [selectedEvidence, setSelectedEvidence] = useState<{
      appealId: string;
      file: Appeal["evidence"][number];
    } | null>(null),
    [evidenceUrl, setEvidenceUrl] = useState(""),
    [evidenceError, setEvidenceError] = useState(""),
    [evidenceLoading, setEvidenceLoading] = useState(false),
    [appeals, setAppeals] = useState<Appeal[]>(() => snapshot?.appeals ?? []),
    [report, setReport] = useState<Report | undefined>(
      () => snapshot?.report ?? undefined,
    ),
    [draftFilters, setDraftFilters] =
      useState<ChallanFilters>(emptyChallanFilters),
    [appliedFilters, setAppliedFilters] =
      useState<ChallanFilters>(emptyChallanFilters),
    [challanPage, setChallanPage] = useState(1),
    [challans, setChallans] = useState<ChallanList | undefined>(
      snapshot?.initialChallans,
    ),
    [challansLoading, setChallansLoading] = useState(false),
    [challansError, setChallansError] = useState(""),
    [challansReload, setChallansReload] = useState(0),
    [activityPage, setActivityPage] = useState(1),
    [activity, setActivity] = useState<ActivityList | undefined>(
      snapshot?.initialActivity,
    ),
    [activityLoading, setActivityLoading] = useState(false),
    [activityError, setActivityError] = useState(""),
    [activityReload, setActivityReload] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    if (error) showAlert("danger", error);
  }, [error, showAlert]);
  useEffect(() => {
    if (!selectedEvidence) return;
    const controller = new AbortController();
    let objectUrl = "";
    setEvidenceLoading(true);
    setEvidenceError("");
    setEvidenceUrl("");
    void fetch(
      `${API_URL}/manager/appeals/${selectedEvidence.appealId}/evidence/${selectedEvidence.file.id}`,
      { credentials: "include", signal: controller.signal },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("Evidence could not be loaded.");
        return response.blob();
      })
      .then((blob) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setEvidenceUrl(objectUrl);
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setEvidenceError(
            cause instanceof Error
              ? cause.message
              : "Evidence could not be loaded.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setEvidenceLoading(false);
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedEvidence]);
  async function load() {
    setLoading(true);
    setError("");
    try {
      const [o, of, available, a, r] = await Promise.all([
        api<Overview>("/manager/overview"),
        api<Officer[]>("/manager/officers"),
        api<AssignableOfficer[]>("/manager/assignable-officers"),
        api<Appeal[]>("/manager/appeals"),
        api<Report>("/manager/reports"),
      ]);
      saveSnapshot({
        overview: o,
        officers: of,
        assignableOfficers: available,
        appeals: a,
        report: r,
      });
      setOverview(o);
      setOfficers(of);
      setAssignableOfficers(available);
      setAppeals(a);
      setReport(r);
    } catch (cause) {
      const issue = cause as ApiError;
      if (issue.code === "AUTHENTICATION_REQUIRED")
        return router.replace("/staff/sign-in");
      setError(issue.message ?? "We could not load this jurisdiction.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    if (section !== "Challans") return;
    let current = true;
    const query = new URLSearchParams({ page: String(challanPage) });
    for (const [key, value] of Object.entries(appliedFilters)) {
      if (value) query.set(key, value);
    }
    setChallansLoading(true);
    setChallansError("");
    void api<ChallanList>(`/manager/challans?${query}`)
      .then((data) => {
        if (current) {
          setChallans(data);
          if (
            challanPage === 1 &&
            Object.values(appliedFilters).every((value) => !value)
          )
            saveSnapshot({ initialChallans: data });
        }
      })
      .catch((cause) => {
        if (current)
          setChallansError(
            cause instanceof ApiError
              ? cause.message
              : "Could not load challans.",
          );
      })
      .finally(() => {
        if (current) setChallansLoading(false);
      });
    return () => {
      current = false;
    };
  }, [section, appliedFilters, challanPage, challansReload]);
  useEffect(() => {
    if (section !== "Activity") return;
    let current = true;
    setActivityLoading(true);
    setActivityError("");
    void api<ActivityList>(`/manager/activity?page=${activityPage}`)
      .then((data) => {
        if (current) {
          setActivity(data);
          if (activityPage === 1) saveSnapshot({ initialActivity: data });
        }
      })
      .catch((cause) => {
        if (current)
          setActivityError(
            cause instanceof ApiError
              ? cause.message
              : "Could not load area activity.",
          );
      })
      .finally(() => {
        if (current) setActivityLoading(false);
      });
    return () => {
      current = false;
    };
  }, [section, activityPage, activityReload]);
  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      showAlert("danger", "You have logged out.");
      router.replace("/");
    } catch (cause) {
      showAlert(
        "danger",
        cause instanceof ApiError ? cause.message : "Could not log out.",
      );
    }
  }
  async function createOfficer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // React may clear currentTarget after the asynchronous API request resolves.
    // Retain the form element so a successful create cannot be reported as a UI error.
    const form = e.currentTarget;
    const f = new FormData(form);
    setCreating(true);
    try {
      await api("/manager/officers", {
        method: "POST",
        body: JSON.stringify({
          name: f.get("name"),
          mobile: f.get("mobile"),
          activeFrom: f.get("activeFrom"),
        }),
      });
      form.reset();
      setOfficerModal(null);
      setError("");
      showAlert(
        "success",
        "Officer account created and assigned to your jurisdiction.",
      );
      void load();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Officer could not be created.",
      );
    } finally {
      setCreating(false);
    }
  }
  async function assignOfficer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!overview?.area.id) return;
    const form = e.currentTarget;
    const officerId = String(new FormData(form).get("officerId"));
    const activeFrom = String(new FormData(form).get("activeFrom"));
    setAssigning(true);
    try {
      await api("/manager/assignments", {
        method: "POST",
        body: JSON.stringify({ officerId, activeFrom }),
      });
      form.reset();
      setOfficerModal(null);
      showAlert("success", "Officer assignment saved.");
      await load();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Assignment could not be saved.",
      );
    } finally {
      setAssigning(false);
    }
  }
  async function saveOfficer(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setOfficerBusy(id);
    try {
      await api(`/manager/officers/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: form.get("name"),
          mobile: form.get("mobile"),
          activeFrom: form.get("activeFrom"),
        }),
      });
      setOfficerModal(null);
      showAlert("success", "Officer details and assignment updated.");
      await load();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Officer details could not be saved.",
      );
    } finally {
      setOfficerBusy(null);
    }
  }
  async function toggleOfficer(item: Officer) {
    setOfficerBusy(item.id);
    try {
      await api(`/manager/officers/${item.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ enabled: !item.enabled }),
      });
      setOfficerModal(null);
      showAlert(
        "success",
        item.enabled
          ? "Officer account deactivated."
          : "Officer account activated.",
      );
      await load();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Officer status could not be updated.",
      );
    } finally {
      setOfficerBusy(null);
    }
  }
  async function unassignOfficer(item: Officer) {
    setOfficerBusy(item.id);
    try {
      await api(`/manager/officers/${item.id}/assignment`, {
        method: "DELETE",
      });
      setOfficerModal(null);
      showAlert(
        "success",
        "Officer removed from your area. Their account remains available for reassignment.",
      );
      await load();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Officer could not be removed from the assignment.",
      );
    } finally {
      setOfficerBusy(null);
    }
  }
  async function decide(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    if (appealBusy) return;
    const f = new FormData(e.currentTarget);
    const note = String(f.get("note") ?? "").trim();
    if (f.get("status") === "rejected" && note.length < 5) {
      setError("Explain the rejection in at least 5 characters.");
      return;
    }
    setError("");
    setAppealBusy(id);
    try {
      await api(`/manager/appeals/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: f.get("status"), note }),
      });
      showAlert(
        "success",
        "Appeal decision recorded and the owner has been notified.",
      );
      void load();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Appeal could not be updated.",
      );
    } finally {
      setAppealBusy(null);
    }
  }
  function renderShell(children: React.ReactNode) {
    const content =
      loading && !overview ? (
        <div className="grid min-h-64 place-items-center">
          <div
            role="status"
            aria-label="Loading manager workspace"
            className="size-8 animate-spin rounded-full border-4 border-[var(--color-border)] border-t-[var(--color-rose-500)]"
          />
        </div>
      ) : error && !overview ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm"
        >
          <h1 className="font-serif text-2xl font-semibold text-[var(--color-wine-900)]">
            Workspace unavailable
          </h1>
          <p className="mt-2 text-[15px] text-[var(--color-muted)]">{error}</p>
          <button
            onClick={() => void load()}
            className="mt-4 min-h-11 rounded-lg bg-[var(--color-wine-900)] px-5 font-bold text-white"
          >
            Try again
          </button>
        </div>
      ) : (
        <>{children}</>
      );
    return (
      <div className="min-h-dvh bg-[radial-gradient(circle_at_85%_10%,#b9e4e84d_0%,transparent_25%),var(--color-cream-50)] lg:flex">
        <aside className="flex w-full flex-col bg-[linear-gradient(165deg,var(--color-wine-950),var(--color-wine-900)_42%,var(--color-rose-700))] p-4 text-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:h-dvh lg:w-[245px] lg:overflow-hidden lg:p-[25px_16px]">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-[15px] font-bold tracking-[.08em]"
          >
            <span className="grid size-[29px] place-items-center rounded-[9px] bg-[var(--color-cream-100)] text-[var(--color-wine-900)]">
              T
            </span>
            TARS
          </Link>
          <p className="mb-3 mt-10 hidden text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-blush-300)] lg:block">
            Management
          </p>
          <nav
            aria-label="Manager sections"
            className="mt-4 flex gap-1 overflow-x-auto pb-1 lg:ml-0 lg:mt-0 lg:grid lg:overflow-visible"
          >
            {sections.map((item) => (
              <Link
                key={item}
                href={sectionRoutes[item]}
                aria-current={section === item ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center rounded-lg px-3 text-left text-[15px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${section === item ? "bg-white/15 text-white" : "text-[var(--color-cream-100)] hover:bg-white/10"}`}
              >
                {item === "Reports" ? "Area reports" : item}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center gap-2 border-t border-white/15 pt-4 lg:mt-auto">
            <div className="grid size-8 place-items-center rounded-full bg-[var(--color-cream-100)] text-[15px] font-bold text-[var(--color-wine-900)]">
              {overview?.manager.name
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("") ?? "AM"}
            </div>
            <div className="min-w-0">
              <strong className="block text-[15px]">
                {overview?.manager.name ?? "Area Manager"}
              </strong>
              <span className="text-[15px] text-[var(--color-cream-100)]">
                {overview?.manager.area}
              </span>
            </div>
          </div>
          <button
            onClick={logout}
            className="mt-3 min-h-11 w-full rounded-lg bg-[var(--color-danger)] px-3 text-[15px] font-bold text-white transition hover:bg-[#8f1b13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Log out
          </button>
        </aside>
        <main
          aria-busy={loading}
          className="min-w-0 w-full p-5 sm:p-8 lg:ml-[245px] lg:w-[calc(100%-245px)] lg:p-6 xl:p-8 2xl:p-[44px_55px]"
        >
          <section className="mt-7">{content}</section>
        </main>
        {officerModal && (
          <OfficerDialog
            title={
              officerModal.kind === "assign"
                ? "Assign an officer"
                : officerModal.kind === "create"
                  ? "Create an officer"
                  : officerModal.kind === "edit"
                    ? "Edit officer"
                    : officerModal.kind === "deactivate"
                      ? "Deactivate officer account"
                      : "Remove officer assignment"
            }
            onClose={() => setOfficerModal(null)}
            busy={assigning || creating || officerBusy !== null}
          >
            {officerModal.kind === "assign" && (
              <form onSubmit={assignOfficer} className="grid gap-4">
                <p className="text-[15px] text-[var(--color-muted)]">
                  Assign an available officer to {overview?.manager.area}.
                </p>
                <label className="text-[15px] font-bold text-[var(--color-wine-900)]">
                  Officer
                  <select
                    name="officerId"
                    defaultValue=""
                    required
                    className="mt-2 min-h-12 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
                  >
                    <option value="" disabled>
                      Select an available officer
                    </option>
                    {assignableOfficers.map((officer) => (
                      <option key={officer.id} value={officer.id}>
                        {officer.name} · {officer.mobile}
                      </option>
                    ))}
                  </select>
                </label>
                <AssignmentDateField />
                <p className="text-[15px] text-[var(--color-muted)]">
                  {assignableOfficers.length
                    ? "Only unassigned officers appear here."
                    : "All available officers are already assigned."}
                </p>
                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setOfficerModal(null)}
                    className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-4 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={assigning || !assignableOfficers.length}
                    className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white disabled:opacity-50"
                  >
                    {assigning ? "Assigning…" : "Assign officer"}
                  </button>
                </div>
              </form>
            )}
            {officerModal.kind === "create" && (
              <form onSubmit={createOfficer} className="grid gap-4">
                <p className="text-[15px] text-[var(--color-muted)]">
                  The new officer will be assigned to {overview?.manager.area}.
                </p>
                <OfficerDetailsFields />
                <AssignmentDateField />
                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setOfficerModal(null)}
                    className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-4 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={creating}
                    className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white disabled:opacity-50"
                  >
                    {creating ? "Creating…" : "Create officer"}
                  </button>
                </div>
              </form>
            )}
            {officerModal.kind === "edit" && (
              <form
                onSubmit={(event) =>
                  void saveOfficer(event, officerModal.officer.id)
                }
                className="grid gap-4"
              >
                <OfficerDetailsFields officer={officerModal.officer} />

                <AssignmentDateField
                  defaultValue={officerModal.officer.assignedAt.slice(0, 10)}
                />
                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setOfficerModal(null)}
                    className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-4 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={officerBusy !== null}
                    className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white disabled:opacity-50"
                  >
                    {officerBusy ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>
            )}
            {(officerModal.kind === "deactivate" ||
              officerModal.kind === "remove") && (
              <div className="grid gap-5">
                <p className="text-[16px] leading-7 text-[var(--color-ink)]">
                  {officerModal.kind === "deactivate" ? (
                    <>
                      Deactivate <strong>{officerModal.officer.name}</strong>?
                      They will lose access until their account is activated
                      again.
                    </>
                  ) : (
                    <>
                      Remove <strong>{officerModal.officer.name}</strong> from{" "}
                      {officerModal.officer.area}? Their account and past
                      challans will remain.
                    </>
                  )}
                </p>
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOfficerModal(null)}
                    className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-4 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={officerBusy !== null}
                    onClick={() =>
                      void (officerModal.kind === "deactivate"
                        ? toggleOfficer(officerModal.officer)
                        : unassignOfficer(officerModal.officer))
                    }
                    className="min-h-11 rounded-lg bg-[var(--color-danger)] px-4 font-bold text-white hover:bg-[#8f1b13] disabled:opacity-50"
                  >
                    {officerBusy
                      ? "Working…"
                      : officerModal.kind === "deactivate"
                        ? "Deactivate"
                        : "Remove assignment"}
                  </button>
                </div>
              </div>
            )}
          </OfficerDialog>
        )}
        {selectedEvidence && (
          <OfficerDialog
            title={`Appeal evidence · ${selectedEvidence.file.name}`}
            onClose={() => setSelectedEvidence(null)}
            wide
          >
            <div className="grid gap-4">
              {evidenceLoading && (
                <p role="status" className="text-[15px]">
                  Loading evidence…
                </p>
              )}
              {evidenceError && (
                <p
                  role="alert"
                  className="text-[15px] text-[var(--color-danger)]"
                >
                  {evidenceError}
                </p>
              )}
              {evidenceUrl &&
                (selectedEvidence.file.type.startsWith("image/") ? (
                  <img
                    src={evidenceUrl}
                    alt={`Appeal evidence: ${selectedEvidence.file.name}`}
                    className="max-h-[65vh] w-full rounded-lg object-contain"
                  />
                ) : selectedEvidence.file.type.startsWith("video/") ? (
                  <video
                    src={evidenceUrl}
                    controls
                    className="max-h-[65vh] w-full rounded-lg"
                  />
                ) : (
                  <iframe
                    src={evidenceUrl}
                    title={`Evidence file ${selectedEvidence.file.name}`}
                    className="h-[65vh] w-full rounded-lg border border-[var(--color-border)]"
                  />
                ))}
              {evidenceUrl && (
                <a
                  href={evidenceUrl}
                  download={selectedEvidence.file.name}
                  className="min-h-11 w-fit rounded-lg border border-[var(--color-border)] bg-white px-4 py-3 text-[15px] font-semibold text-[var(--color-wine-900)]"
                >
                  Download evidence
                </a>
              )}
            </div>
          </OfficerDialog>
        )}
      </div>
    );
  }
  return {
    renderShell,
    overview,
    router,
    setOfficerModal,
    officers,
    officerBusy,
    toggleOfficer,
    draftFilters,
    setChallansError,
    setChallanPage,
    setAppliedFilters,
    setDraftFilters,
    challans,
    challansLoading,
    challansError,
    setChallansReload,
    appliedFilters,
    appeals,
    decide,
    setSelectedEvidence,
    appealBusy,
    report,
    activityLoading,
    activityError,
    setActivityReload,
    activity,
    setActivityPage,
  };
}
