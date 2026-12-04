"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, API_URL } from "@/lib/api";
import { useAlert } from "@/components/alert-provider";
import { MetricCard } from "@/components/metric-card";
import { openDatePickerOnClick } from "@/lib/date-picker";

type Officer = {
  id: string;
  name: string;
  mobile: string;
  area: string;
  enabled: boolean;
  assignedAt: string;
  assignmentActive: boolean;
};
type AssignableOfficer = Pick<Officer, "id" | "name" | "mobile">;
type Appeal = {
  id: string;
  reference: string;
  reason: string;
  status: string;
  evidence: { id: string; name: string; type: string; size: number }[];
};
type Overview = {
  manager: { name: string; area: string };
  area: { id: string; name: string };
  metrics: { label: string; value: string }[];
  recentActivity: { label: string; at: string }[];
};
type Report = {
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
type ChallanFilters = {
  q: string;
  officerId: string;
  paymentStatus: string;
  from: string;
  to: string;
};
type AreaChallan = {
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
type ChallanList = {
  area: { id: string; name: string };
  items: AreaChallan[];
  officers: { id: string; name: string }[];
  total: number;
  page: number;
  pageSize: number;
};
type ActivityList = {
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
const emptyChallanFilters: ChallanFilters = {
  q: "",
  officerId: "",
  paymentStatus: "",
  from: "",
  to: "",
};
const sections = [
  "Overview",
  "Officers",
  "Challans",
  "Appeals",
  "Reports",
  "Activity",
] as const;
type Section = (typeof sections)[number];
type OfficerModal =
  | { kind: "assign" | "create" }
  | { kind: "edit" | "deactivate" | "remove"; officer: Officer };
const statusLabels: Record<string, string> = {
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
const status = (value: string) => (
  <span
    className={`rounded-full px-2.5 py-1 text-[15px] font-bold ${["active", "approved"].includes(value) ? "bg-emerald-50 text-emerald-800" : ["inactive", "rejected"].includes(value) ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900"}`}
  >
    {statusLabels[value] ?? value}
  </span>
);
function Panel({
  title,
  children,
  plain = false,
}: {
  title: string;
  children: React.ReactNode;
  plain?: boolean;
}) {
  return (
    <section
      className={`rounded-[14px] border border-[var(--color-border)] p-5 shadow-[0_10px_25px_#0b2d3f0d] sm:p-6 ${plain ? "bg-white" : "bg-[linear-gradient(145deg,#fff_0%,#f3fbfb_100%)]"}`}
    >
      <h2 className="font-serif text-xl font-semibold text-[var(--color-wine-900)]">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}
function OfficerDialog({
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
function OfficerDetailsFields({ officer }: { officer?: Officer }) {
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
function AssignmentDateField({ defaultValue }: { defaultValue?: string }) {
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
function Rows({ items, empty }: { items: React.ReactNode[]; empty: string }) {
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
function Pagination({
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
const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export function ManagerWorkspace() {
  const [appealBusy, setAppealBusy] = useState<string | null>(null);
  const router = useRouter();
  const { showAlert } = useAlert();
  const [section, setSection] = useState<Section>("Overview"),
    [overview, setOverview] = useState<Overview>(),
    [officers, setOfficers] = useState<Officer[]>([]),
    [assignableOfficers, setAssignableOfficers] = useState<AssignableOfficer[]>(
      [],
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
    [appeals, setAppeals] = useState<Appeal[]>([]),
    [report, setReport] = useState<Report>(),
    [draftFilters, setDraftFilters] =
      useState<ChallanFilters>(emptyChallanFilters),
    [appliedFilters, setAppliedFilters] =
      useState<ChallanFilters>(emptyChallanFilters),
    [challanPage, setChallanPage] = useState(1),
    [challans, setChallans] = useState<ChallanList>(),
    [challansLoading, setChallansLoading] = useState(false),
    [challansError, setChallansError] = useState(""),
    [challansReload, setChallansReload] = useState(0),
    [activityPage, setActivityPage] = useState(1),
    [activity, setActivity] = useState<ActivityList>(),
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
        if (current) setChallans(data);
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
        if (current) setActivity(data);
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
  const content = loading ? (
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
    <>
      {section === "Overview" && (
        <>
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-[15px] font-bold uppercase tracking-[.16em] text-[var(--color-rose-700)]">
                Jurisdiction workspace
              </p>
              <h1 className="font-serif text-[36px] font-semibold leading-tight tracking-tight text-[var(--color-wine-950)] sm:text-[42px]">
                Overview
              </h1>
              <p className="mt-2 max-w-2xl text-[16px] leading-7 text-[var(--color-muted)]">
                Enforcement, team coverage, and appeals in one view.
              </p>
            </div>
            <span className="rounded-full border border-[var(--color-border)] bg-white px-4 py-2 text-[15px] font-semibold text-[var(--color-wine-900)] shadow-sm">
              {overview?.manager.area ?? "Your area"}
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {overview?.metrics.map((item) => (
              <MetricCard key={item.label} {...item} />
            ))}
          </div>
          <div className="mt-5 relative overflow-hidden rounded-[22px] bg-[linear-gradient(120deg,#071b2b,#0d4453_65%,#126a79)] p-6 text-white shadow-[0_22px_45px_#0b2d3f25] sm:p-8">
            <div
              className="absolute -right-16 -top-24 size-64 rounded-full border border-white/15"
              aria-hidden="true"
            />
            <div
              className="absolute -right-8 -top-16 size-64 rounded-full border border-white/10"
              aria-hidden="true"
            />
            <p className="relative text-[15px] font-semibold uppercase tracking-[.15em] text-[var(--color-blush-300)]">
              Area command
            </p>
            <h2 className="relative mt-3 font-serif text-[27px] font-semibold tracking-tight sm:text-[32px]">
              {overview?.manager.area ?? "Your jurisdiction"}
            </h2>
            <p className="relative mt-2 max-w-xl text-[16px] leading-7 text-[var(--color-cream-100)]">
              Good decisions start with a clear view of your officers, cases,
              and pending reviews.
            </p>
            <button
              onClick={() => setSection("Officers")}
              className="relative mt-6 min-h-11 rounded-lg bg-white px-5 text-[15px] font-bold text-[var(--color-wine-900)] transition hover:bg-[var(--color-cream-100)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-wine-900)]"
            >
              Manage officer assignments <span aria-hidden="true">→</span>
            </button>
          </div>
          <div className="mt-6 grid gap-5 lg:grid-cols-[1.45fr_.85fr]">
            <Panel title="Recent jurisdiction activity">
              <Rows
                empty="No recent activity in this area yet. New challans and appeal decisions will appear here."
                items={
                  overview?.recentActivity.map((item, i) => (
                    <div
                      key={i}
                      className="flex justify-between gap-4 border-b border-[var(--color-border)] pb-3 last:border-0"
                    >
                      <span>{item.label}</span>
                      <time className="whitespace-nowrap text-[15px] text-[var(--color-muted)]">
                        {new Date(item.at).toLocaleDateString("en-IN")}
                      </time>
                    </div>
                  )) ?? []
                }
              />
            </Panel>

            <Panel title="Quick actions">
              <div className="grid gap-2">
                <button
                  onClick={() => setSection("Officers")}
                  className="min-h-12 rounded-lg bg-[var(--color-wine-900)] px-4 text-left font-bold text-white"
                >
                  Manage Police Officers
                </button>
                <button
                  onClick={() => setSection("Appeals")}
                  className="min-h-12 rounded-lg border border-[var(--color-border)] px-4 text-left font-bold text-[var(--color-wine-900)]"
                >
                  Review appeals
                </button>
                <button
                  onClick={() => setSection("Reports")}
                  className="min-h-12 rounded-lg border border-[var(--color-border)] px-4 text-left font-bold text-[var(--color-wine-900)]"
                >
                  View area reports
                </button>
              </div>
            </Panel>
          </div>
        </>
      )}
      {section === "Officers" && (
        <>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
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
            <div className="flex flex-wrap gap-2">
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
        </>
      )}
      {section === "Challans" && (
        <>
          <div className="mb-6">
            <p className="text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-rose-700)]">
              Enforcement records
            </p>
            <h1 className="mt-2 font-serif text-[34px] font-semibold tracking-tight text-[var(--color-wine-950)]">
              Challans
            </h1>
            <p className="mt-1 text-[16px] text-[var(--color-muted)]">
              All challans issued in {overview?.manager.area}, including those
              with appeals.
            </p>
          </div>
          <Panel title="Find challans">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (
                  draftFilters.from &&
                  draftFilters.to &&
                  draftFilters.from > draftFilters.to
                ) {
                  setChallansError(
                    "The start date must be before the end date.",
                  );
                  return;
                }
                setChallanPage(1);
                setAppliedFilters({ ...draftFilters });
              }}
              className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3"
            >
              <label className="text-[15px] font-semibold text-[var(--color-wine-900)]">
                Search
                <input
                  value={draftFilters.q}
                  onChange={(event) =>
                    setDraftFilters({ ...draftFilters, q: event.target.value })
                  }
                  placeholder="Challan, vehicle, officer, or location"
                  maxLength={100}
                  className="mt-2 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
                />
              </label>
              <label className="text-[15px] font-semibold text-[var(--color-wine-900)]">
                Issuing officer
                <select
                  value={draftFilters.officerId}
                  onChange={(event) =>
                    setDraftFilters({
                      ...draftFilters,
                      officerId: event.target.value,
                    })
                  }
                  className="mt-2 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
                >
                  <option value="">All officers</option>
                  {challans?.officers.map((officer) => (
                    <option key={officer.id} value={officer.id}>
                      {officer.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[15px] font-semibold text-[var(--color-wine-900)]">
                Payment status
                <select
                  value={draftFilters.paymentStatus}
                  onChange={(event) =>
                    setDraftFilters({
                      ...draftFilters,
                      paymentStatus: event.target.value,
                    })
                  }
                  className="mt-2 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
                >
                  <option value="">All statuses</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
                  <option value="awaiting_confirmation">
                    Awaiting Confirmation
                  </option>
                </select>
              </label>
              <label className="text-[15px] font-semibold text-[var(--color-wine-900)]">
                From
                <input
                  type="date"
                  onClick={openDatePickerOnClick}
                  value={draftFilters.from}
                  onChange={(event) =>
                    setDraftFilters({
                      ...draftFilters,
                      from: event.target.value,
                    })
                  }
                  className="mt-2 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
                />
              </label>
              <label className="text-[15px] font-semibold text-[var(--color-wine-900)]">
                To
                <input
                  type="date"
                  onClick={openDatePickerOnClick}
                  value={draftFilters.to}
                  onChange={(event) =>
                    setDraftFilters({ ...draftFilters, to: event.target.value })
                  }
                  className="mt-2 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
                />
              </label>
              <div className="flex flex-wrap items-end gap-2">
                <button className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-5 font-bold text-white">
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftFilters(emptyChallanFilters);
                    setAppliedFilters({ ...emptyChallanFilters });
                    setChallanPage(1);
                  }}
                  className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-5 font-semibold text-[var(--color-wine-900)]"
                >
                  Clear filters
                </button>
              </div>
            </form>
          </Panel>
          <div className="mt-6">
            <Panel title={`Area challans · ${challans?.total ?? 0}`}>
              {challansLoading ? (
                <p
                  role="status"
                  className="text-[15px] text-[var(--color-muted)]"
                >
                  Loading challans…
                </p>
              ) : challansError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-white p-4 text-[15px]"
                >
                  <p>{challansError}</p>
                  <button
                    type="button"
                    onClick={() => setChallansReload((value) => value + 1)}
                    className="mt-3 min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white"
                  >
                    Try again
                  </button>
                </div>
              ) : !challans?.items.length ? (
                <p className="text-[15px] text-[var(--color-muted)]">
                  {Object.values(appliedFilters).some(Boolean)
                    ? "No challans match these filters. Try a broader search or clear the filters."
                    : "No challans have been issued in this area yet."}
                </p>
              ) : (
                <>
                  <p className="mb-4 text-[15px] text-[var(--color-muted)]">
                    Showing {(challans.page - 1) * challans.pageSize + 1}–
                    {Math.min(
                      challans.page * challans.pageSize,
                      challans.total,
                    )}{" "}
                    of {challans.total}
                  </p>
                  <div className="grid gap-3 xl:hidden">
                    {challans.items.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-xl border border-[var(--color-border)] bg-[linear-gradient(135deg,#fff_0%,#d9f1f3_100%)] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <strong className="block text-[var(--color-wine-900)]">
                              {item.number}
                            </strong>
                            <span className="text-[15px] text-[var(--color-muted)]">
                              {formatDateTime(item.issuedAt)}
                            </span>
                          </div>
                          {status(item.paymentStatus)}
                        </div>
                        <dl className="mt-4 grid gap-2 text-[15px] sm:grid-cols-2">
                          <div>
                            <dt className="font-semibold text-[var(--color-muted)]">
                              Officer
                            </dt>
                            <dd>{item.officerName ?? "Unknown officer"}</dd>
                          </div>
                          <div>
                            <dt className="font-semibold text-[var(--color-muted)]">
                              Vehicle
                            </dt>
                            <dd>{item.registration}</dd>
                          </div>
                          <div>
                            <dt className="font-semibold text-[var(--color-muted)]">
                              Location
                            </dt>
                            <dd>{item.location}</dd>
                          </div>
                          <div>
                            <dt className="font-semibold text-[var(--color-muted)]">
                              Amount
                            </dt>
                            <dd>₹{item.total}</dd>
                          </div>
                        </dl>
                        {item.violations.length > 0 && (
                          <p className="mt-3 text-[15px] text-[var(--color-muted)]">
                            {item.violations.join(" · ")}
                          </p>
                        )}
                        {item.appealStatus && (
                          <p className="mt-3 text-[15px]">
                            Appeal:{" "}
                            {statusLabels[item.appealStatus] ??
                              item.appealStatus}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                  <div className="hidden overflow-x-auto xl:block">
                    <table className="w-full min-w-[800px] border-collapse text-left text-[15px]">
                      <thead>
                        <tr className="border-b border-[var(--color-border)] text-[var(--color-muted)]">
                          <th className="pb-3 pr-3">Challan</th>
                          <th className="pb-3 pr-3">Officer</th>
                          <th className="pb-3 pr-3">Vehicle</th>
                          <th className="pb-3 pr-3">Issued</th>
                          <th className="pb-3 pr-3">Amount</th>
                          <th className="pb-3 pr-3">Payment</th>
                          <th className="pb-3">Appeal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {challans.items.map((item) => (
                          <tr
                            key={item.id}
                            className="border-b border-[var(--color-border)] last:border-0"
                          >
                            <td className="py-4 pr-3 font-semibold text-[var(--color-wine-900)]">
                              <span className="block">{item.number}</span>
                              <span className="block font-normal text-[var(--color-muted)]">
                                {item.violations.join(" · ") || item.location}
                              </span>
                            </td>
                            <td className="py-4 pr-3">
                              {item.officerName ?? "Unknown officer"}
                            </td>
                            <td className="py-4 pr-3">{item.registration}</td>
                            <td className="py-4 pr-3 whitespace-nowrap">
                              {formatDateTime(item.issuedAt)}
                            </td>
                            <td className="py-4 pr-3 whitespace-nowrap">
                              ₹{item.total}
                            </td>
                            <td className="py-4 pr-3">
                              {status(item.paymentStatus)}
                            </td>
                            <td className="py-4">
                              {item.appealStatus
                                ? status(item.appealStatus)
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pagination
                    page={challans.page}
                    pageSize={challans.pageSize}
                    total={challans.total}
                    onChange={setChallanPage}
                  />
                </>
              )}
            </Panel>
          </div>
        </>
      )}

      {section === "Appeals" && (
        <Panel title="Appeals and complaints">
          <Rows
            empty="No appeals need review."
            items={appeals.map((item) => (
              <form
                key={item.id}
                onSubmit={(e) => decide(e, item.id)}
                className="grid gap-3 border-b border-[var(--color-border)] pb-4 last:border-0 md:grid-cols-[1fr_auto]"
              >
                <div>
                  <div className="flex justify-between gap-3">
                    <strong>{item.reference}</strong>
                    {status(item.status)}
                  </div>
                  <p className="mt-2 text-[15px] text-[var(--color-muted)]">
                    {item.reason}
                  </p>
                  {item.evidence.length > 0 && (
                    <div className="mt-3">
                      <p className="text-[15px] font-bold text-[var(--color-ink)]">
                        Submitted evidence
                      </p>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {item.evidence.map((file) => (
                          <li key={file.id}>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedEvidence({ appealId: item.id, file })
                              }
                              className="inline-flex min-h-11 items-center rounded-lg border border-[var(--color-border)] px-3 text-[15px] font-semibold text-[var(--color-rose-700)] underline hover:bg-[var(--color-cream-50)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
                            >
                              View {file.name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <AppealDecisionFields
                  key={item.status}
                  initialStatus={item.status}
                  busy={appealBusy !== null}
                />
              </form>
            ))}
          />
        </Panel>
      )}
      {section === "Reports" && (
        <>
          <div className="mb-6">
            <p className="text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-rose-700)]">
              Jurisdiction data
            </p>
            <h1 className="mt-2 font-serif text-[34px] font-semibold tracking-tight text-[var(--color-wine-950)]">
              {report?.area.name ?? overview?.manager.area} report
            </h1>
            <p className="mt-1 text-[15px] text-[var(--color-muted)]">
              Live challans, payments, violations, and officer activity for your
              assigned area.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {report &&
              (
                [
                  ["Challans issued", report.summary.challans],
                  ["Fines imposed", `₹${report.summary.finesImposed}`],
                  ["Fines collected", `₹${report.summary.finesCollected}`],
                  ["Outstanding fines", `₹${report.summary.outstanding}`],
                  ["Total violations", report.summary.totalViolations],
                  ["Pending payments", report.summary.pendingPayments],
                ] as const
              ).map(([label, value]) => (
                <MetricCard key={label} label={label} value={value} />
              ))}
          </div>
          <div className="mt-7 grid gap-5 2xl:grid-cols-3">
            <Panel title="Violations by type">
              <Rows
                empty="No violation data."
                items={
                  report?.violationRows.map((row) => (
                    <div key={row.label} className="flex justify-between gap-3">
                      <span>{row.label}</span>
                      <strong>{row.value}</strong>
                    </div>
                  )) ?? []
                }
              />
            </Panel>
            <Panel title="Payment status">
              <Rows
                empty="No payment data."
                items={
                  report?.paymentRows.map((row) => (
                    <div key={row.label} className="flex justify-between">
                      <span>{statusLabels[row.label] ?? row.label}</span>
                      <strong>{row.value}</strong>
                    </div>
                  )) ?? []
                }
              />
            </Panel>
            <Panel title="Challans by officer">
              <Rows
                empty="No officer activity in this area."
                items={
                  report?.officerRows.map((row) => (
                    <div key={row.label} className="flex justify-between gap-3">
                      <span>{row.label}</span>
                      <strong>{row.value}</strong>
                    </div>
                  )) ?? []
                }
              />
            </Panel>
          </div>
        </>
      )}
      {section === "Activity" && (
        <>
          <div className="mb-6">
            <p className="text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-rose-700)]">
              Area timeline
            </p>
            <h1 className="mt-2 font-serif text-[34px] font-semibold tracking-tight text-[var(--color-wine-950)]">
              Activity
            </h1>
            <p className="mt-1 text-[16px] text-[var(--color-muted)]">
              Challans, payments, and appeal updates in {overview?.manager.area}
              .
            </p>
          </div>
          <Panel title="Recent activity" plain>
            {activityLoading ? (
              <p
                role="status"
                className="text-[15px] text-[var(--color-muted)]"
              >
                Loading area activity…
              </p>
            ) : activityError ? (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-white p-4 text-[15px]"
              >
                <p>{activityError}</p>
                <button
                  type="button"
                  onClick={() => setActivityReload((value) => value + 1)}
                  className="mt-3 min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white"
                >
                  Try again
                </button>
              </div>
            ) : !activity?.items.length ? (
              <p className="text-[15px] text-[var(--color-muted)]">
                No activity has been recorded in this area yet.
              </p>
            ) : (
              <>
                <ol className="divide-y divide-[var(--color-border)]">
                  {activity.items.map((item) => (
                    <li
                      key={`${item.type}-${item.id}`}
                      className="flex flex-wrap items-start gap-3 py-4 first:pt-0 last:pb-0 sm:flex-nowrap"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 size-2 shrink-0 rounded-full bg-[var(--color-rose-500)]"
                      />
                      <div className="min-w-0 flex-1">
                        <strong className="block break-all text-[15px] text-[var(--color-wine-900)]">
                          {item.reference}
                        </strong>
                        <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                          {item.description}
                        </p>
                        <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                          {
                            {
                              challan: "Challan",
                              payment: "Payment",
                              appeal: "Appeal",
                            }[item.type]
                          }
                        </p>
                      </div>
                      <time
                        className="w-full pl-5 text-[15px] text-[var(--color-muted)] sm:ml-auto sm:w-auto sm:shrink-0 sm:pl-0 sm:text-right"
                        dateTime={item.occurredAt}
                      >
                        {formatDateTime(item.occurredAt)}
                      </time>
                    </li>
                  ))}
                </ol>
                <Pagination
                  page={activity.page}
                  pageSize={activity.pageSize}
                  total={activity.total}
                  onChange={setActivityPage}
                />
              </>
            )}
          </Panel>
        </>
      )}
    </>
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
            <button
              key={item}
              onClick={() => setSection(item)}
              aria-current={section === item ? "page" : undefined}
              className={`min-h-11 shrink-0 rounded-lg px-3 text-left text-[15px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${section === item ? "bg-white/15 text-white" : "text-[var(--color-cream-100)] hover:bg-white/10"}`}
            >
              {item === "Reports" ? "Area reports" : item}
            </button>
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
      <main className="min-w-0 w-full p-5 sm:p-8 lg:ml-[245px] lg:w-[calc(100%-245px)] lg:p-6 xl:p-8 2xl:p-[44px_55px]">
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
                    {officerModal.officer.area}? Their account and past challans
                    will remain.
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

function AppealDecisionFields({
  initialStatus,
  busy,
}: {
  initialStatus: string;
  busy: boolean;
}) {
  const [decision, setDecision] = useState(
    ["approved", "rejected"].includes(initialStatus)
      ? initialStatus
      : "under_review",
  );
  const rejected = decision === "rejected";
  return (
    <div className="flex flex-wrap items-start gap-3 text-[15px]">
      <label className="grid gap-1 text-[15px] font-semibold">
        Status
        <select
          name="status"
          disabled={busy}
          value={decision}
          onChange={(event) => setDecision(event.target.value)}
          className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-3 text-[15px] font-normal"
        >
          <option value="under_review">Under Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </label>
      <label className="grid max-w-full gap-1 text-[15px] font-semibold">
        {rejected ? "Rejection reason (required)" : "Decision note (optional)"}
        <input
          name="note"
          disabled={busy}
          required={rejected}
          minLength={rejected ? 5 : undefined}
          maxLength={1000}
          className="min-h-11 w-full min-w-0 rounded-lg border border-[var(--color-border)] px-3 text-[15px] font-normal"
        />
      </label>
      <button
        disabled={busy}
        className="min-h-11 self-start rounded-lg bg-[var(--color-wine-900)] px-3 text-[15px] font-bold text-white disabled:opacity-50 sm:mt-6"
      >
        {busy ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
