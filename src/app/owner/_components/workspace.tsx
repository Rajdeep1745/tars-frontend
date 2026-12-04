"use client";
import { useWorkspaceData } from "@/components/workspace-data";

import { useAlert } from "@/components/alert-provider";
import { OwnerAddVehicle } from "@/features/owner/owner-add-vehicle";
import { api, ApiError } from "@/lib/api";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

export type Vehicle = {
  id: string;
  registration: string;
  make: string;
  type: string;
  status: string;
};
export type Challan = {
  id: string;
  vehicleId: string;
  number: string;
  issuedAt: string;
  location: string;
  total: string;
  paymentStatus: string;
  violations: { type: string; amount: string }[];
};
export type Payment = {
  id: string;
  challanId: string;
  challanNumber: string;
  amount: string;
  paidAt: string;
};
export type Appeal = {
  id: string;
  challanId: string;
  challanNumber: string;
  reference: string;
  reason: string;
  status: string;
  submittedAt: string;
  history: { status: string; note: string | null; at: string }[];
};
export type EvidenceUpload = {
  name: string;
  type: string;
  size: number;
  data: string;
};
export type Notification = {
  id: string;
  title: string;
  message: string;
  type: string;
  reference: string;
  target: string;
  read: boolean;
  createdAt: string;
};
export type Dashboard = {
  vehicles: Vehicle[];
  selectedVehicleId: string | null;
  metrics: { label: string; value: string }[];
  recentChallans: Challan[];
};
export type List<T> = T[];
export const links = [
  ["Overview", "/owner/overview"],
  ["My Vehicles", "/owner/vehicles"],
  ["My Challans", "/owner/challans"],
  ["Payment History", "/owner/payments"],
  ["My Appeals", "/owner/appeals"],
  ["Notifications", "/owner/notifications"],
] as const;
export const label: Record<string, string> = {
  unpaid: "Unpaid",
  paid: "Paid",
  awaiting_confirmation: "Awaiting Confirmation",
  successful: "Successful",
  failed: "Failed",
  pending: "Pending",
  submitted: "Submitted",
  under_review: "Under Review",
  active: "Active",
  sent: "Sent",
  queued: "Queued",
  approved: "Approved",
  rejected: "Rejected",
  resolved: "Resolved",
  withdrawn: "Withdrawn",
  expired: "Expired",
  inactive: "Inactive",
};
export function money(value: string) {
  return `₹${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
}
export function date(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
export function tone(status: string) {
  return ["paid", "active", "approved", "resolved"].includes(status)
    ? "bg-emerald-50 text-emerald-800 ring-emerald-700/20"
    : ["unpaid", "failed", "rejected"].includes(status)
      ? "bg-red-50 text-red-800 ring-red-700/20"
      : ["under_review", "pending"].includes(status)
        ? "bg-sky-50 text-sky-900 ring-sky-700/25"
        : ["withdrawn", "inactive"].includes(status)
          ? "bg-slate-100 text-slate-700 ring-slate-500/25"
          : "bg-amber-50 text-amber-900 ring-amber-700/20";
}
export function Badge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center self-start rounded-full px-2.5 py-1 text-center text-[15px] font-semibold leading-5 ring-1 ring-inset ${tone(status)}`}
    >
      {label[status] ?? status}
    </span>
  );
}

export async function loadAllChallans(filter: string): Promise<Challan[]> {
  const all: Challan[] = [];
  for (let page = 1; ; page += 1) {
    const separator = filter ? "&" : "?";
    const batch = await api<Challan[]>(
      `/challans${filter}${separator}page=${page}&limit=50`,
    );
    all.push(...batch);
    if (batch.length < 50) return all;
  }
}

export function useOwnerWorkspace({
  view,
  documentVehicleId,
}: {
  view:
    | "dashboard"
    | "vehicles"
    | "documents"
    | "challans"
    | "payments"
    | "history"
    | "appeals"
    | "notifications";
  documentVehicleId?: string;
}) {
  const { snapshot, saveSnapshot } = useWorkspaceData<{
    dashboard: Dashboard;
    challans: Challan[];
    payments?: Payment[];
    appeals?: Appeal[];
    notifications?: Notification[];
    sessionName: string;
  }>("owner");
  const router = useRouter();
  const { showAlert } = useAlert();
  const pathname = usePathname();
  const [dashboard, setDashboard] = useState<Dashboard | undefined>(
    snapshot?.dashboard,
  );
  const [challans, setChallans] = useState<Challan[]>(snapshot?.challans ?? []);
  const [payments, setPayments] = useState<Payment[]>(snapshot?.payments ?? []);
  const [appeals, setAppeals] = useState<Appeal[]>(snapshot?.appeals ?? []);
  const [notifications, setNotifications] = useState<Notification[]>(
    snapshot?.notifications ?? [],
  );
  const [sessionName, setSessionName] = useState(snapshot?.sessionName ?? "");
  const [selected, setSelected] = useState("");
  useEffect(() => {
    if (view !== "challans") return;
    const vehicleId = new URLSearchParams(window.location.search).get(
      "vehicleId",
    );
    if (vehicleId) setSelected(vehicleId);
  }, [view]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (error) showAlert("danger", error);
  }, [error, showAlert]);
  const [reason, setReason] = useState("");
  const [appealChallan, setAppealChallan] = useState("");
  const [evidence, setEvidence] = useState<EvidenceUpload[]>([]);
  const [submittingAppeal, setSubmittingAppeal] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [challanSearch, setChallanSearch] = useState("");
  const [challanStatus, setChallanStatus] = useState("all");
  const title = useMemo(
    () =>
      ({
        dashboard: "Overview",
        vehicles: "My vehicles",
        documents: "Vehicle documents",
        challans: "My challans",
        payments: "Payment history",
        history: "Violation history",
        appeals: "My Appeals",
        notifications: "Notifications",
      })[view],
    [view],
  );
  const showVehicleSelector =
    view === "challans" || view === "history" || view === "appeals";
  async function load() {
    setLoading(true);
    setError("");
    try {
      const challanFilter = view === "history" ? "?paymentStatus=paid" : "";
      const [dash, challanData, session, additional] = await Promise.all([
        api<Dashboard>(
          `/dashboard${showVehicleSelector && selected ? `?vehicleId=${selected}` : ""}`,
        ),
        loadAllChallans(challanFilter),
        api<{ name: string }>("/auth/session"),
        Promise.allSettled([
          api<Payment[]>("/payments"),
          api<Appeal[]>("/appeals"),
          api<Notification[]>("/notifications"),
        ]),
      ]);
      setDashboard(dash);
      setChallans(challanData);
      setSessionName(session.name);
      if (showVehicleSelector && !selected && dash.selectedVehicleId)
        setSelected(dash.selectedVehicleId);
      const [paymentResult, appealResult, notificationResult] = additional;
      const nextPayments =
        paymentResult.status === "fulfilled"
          ? paymentResult.value
          : snapshot?.payments;
      const nextAppeals =
        appealResult.status === "fulfilled"
          ? appealResult.value
          : snapshot?.appeals;
      const nextNotifications =
        notificationResult.status === "fulfilled"
          ? notificationResult.value
          : snapshot?.notifications;
      saveSnapshot({
        dashboard:
          showVehicleSelector && selected
            ? (snapshot?.dashboard ?? dash)
            : dash,
        challans: challanData,
        sessionName: session.name,
        payments: nextPayments,
        appeals: nextAppeals,
        notifications: nextNotifications,
      });
      if (nextPayments) setPayments(nextPayments);
      if (nextAppeals) setAppeals(nextAppeals);
      if (nextNotifications) setNotifications(nextNotifications);
      const pageResult =
        view === "payments"
          ? paymentResult
          : view === "appeals"
            ? appealResult
            : view === "notifications"
              ? notificationResult
              : undefined;
      if (pageResult?.status === "rejected") throw pageResult.reason;
    } catch (err) {
      const issue = err as ApiError;
      if (
        issue.code === "AUTHENTICATION_REQUIRED" ||
        issue.code === "FORBIDDEN"
      )
        return router.replace("/owner/sign-in");
      setError(
        issue.message ?? "We could not load your account. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, selected]);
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
  async function pay(challanId: string) {
    if (payingId) return;
    setPayingId(challanId);
    try {
      const payment = await api<Payment>(
        `/challans/${challanId}/simulated-payment`,
        { method: "POST" },
      );
      showAlert(
        "success",
        `Demo payment for ${payment.challanNumber} recorded. The challan is paid.`,
      );
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Demo payment could not be recorded.",
      );
    } finally {
      setPayingId(null);
    }
  }
  async function submitAppeal(event: FormEvent) {
    event.preventDefault();
    setSubmittingAppeal(true);
    try {
      const appeal = await api<Appeal>("/appeals", {
        method: "POST",
        body: JSON.stringify({ challanId: appealChallan, reason, evidence }),
      });
      setReason("");
      setAppealChallan("");
      setEvidence([]);
      showAlert(
        "success",
        `Appeal ${appeal.reference} was submitted for review.`,
      );
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Appeal could not be submitted.",
      );
    } finally {
      setSubmittingAppeal(false);
    }
  }
  async function selectEvidence(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (selected.length > 5 || evidence.length + selected.length > 5) {
      setError("You can attach up to five evidence files.");
      return;
    }
    const unsupported = selected.find(
      (file) =>
        !(
          file.type === "application/pdf" ||
          file.type === "image/png" ||
          file.type.startsWith("video/")
        ) || file.size > 15 * 1024 * 1024,
    );
    if (unsupported) {
      setError(
        "Evidence must be a PDF, PNG or video file no larger than 15 MB.",
      );
      return;
    }
    try {
      const uploads = await Promise.all(selected.map(fileToEvidence));
      setEvidence((current) => [...current, ...uploads]);
      setError("");
    } catch {
      setError(
        "One of the evidence files could not be read. Please try again.",
      );
    }
  }
  async function markAllRead() {
    await api("/notifications/read-all", { method: "POST" });
    showAlert("success", "All notifications marked as read.");
    await load();
  }
  async function readNotification(item: Notification) {
    if (!item.read)
      await api(`/notifications/${item.id}/read`, { method: "PATCH" });
    router.push(item.target);
  }
  const visibleChallans = selected
    ? challans.filter((item) => item.vehicleId === selected)
    : challans;
  const filteredChallans = visibleChallans.filter((item) => {
    const matchesStatus =
      challanStatus === "all" ||
      (challanStatus === "unpaid"
        ? item.paymentStatus !== "paid"
        : item.paymentStatus === "paid");
    const registration =
      dashboard?.vehicles.find((vehicle) => vehicle.id === item.vehicleId)
        ?.registration ?? "";
    const query = challanSearch.trim().toLowerCase();
    return (
      matchesStatus &&
      (!query ||
        [
          item.number,
          registration,
          item.location,
          ...item.violations.map((violation) => violation.type),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query))
    );
  });
  const unpaidChallans = challans.filter(
    (item) => item.paymentStatus !== "paid",
  );
  const outstandingTotal = unpaidChallans.reduce(
    (sum, item) => sum + Number(item.total),
    0,
  );
  function renderShell(children: React.ReactNode) {
    return (
      <div className="min-h-dvh bg-[var(--color-cream-50)] lg:flex">
        <a
          href="#owner-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:rounded focus:bg-white focus:p-3 focus:text-[var(--color-wine-900)]"
        >
          Skip to content
        </a>
        <aside className="bg-[linear-gradient(165deg,var(--color-wine-950),var(--color-wine-900)_55%,var(--color-rose-700))] p-4 text-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:h-dvh lg:w-64 lg:flex-col lg:overflow-hidden lg:p-6">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 font-bold tracking-[.08em]"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-[var(--color-cream-100)] text-[var(--color-wine-900)]">
              T
            </span>
            TARS
          </Link>
          <p className="mt-7 hidden text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-blush-300)] lg:block">
            Vehicle owner
          </p>
          <nav
            className="mt-3 flex gap-1 overflow-x-auto pb-1 lg:grid lg:overflow-visible"
            aria-label="Owner navigation"
          >
            {links.map(([name, href]) => (
              <Link
                key={href}
                href={href}
                aria-current={
                  pathname === href ||
                  (href === "/owner/vehicles" && view === "documents")
                    ? "page"
                    : undefined
                }
                className={`min-h-11 whitespace-nowrap rounded-lg px-3 py-3 text-[15px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${pathname === href || (href === "/owner/vehicles" && view === "documents") ? "bg-white/15 text-white" : "text-[var(--color-cream-100)] hover:bg-white/10"}`}
              >
                {name}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center gap-3 border-t border-white/15 pt-4 lg:mt-auto">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--color-cream-100)] text-[15px] font-bold text-[var(--color-wine-900)]">
              {sessionName
                .split(" ")
                .map((part) => part[0])
                .slice(0, 2)
                .join("") || "VO"}
            </div>
            <div className="min-w-0">
              <strong className="block truncate text-[15px]">
                {sessionName || "Vehicle owner"}
              </strong>
              <span className="block text-[15px] text-[var(--color-cream-100)]">
                Vehicle owner
              </span>
            </div>
          </div>
          <button
            onClick={logout}
            className="mt-3 min-h-11 w-full rounded-lg bg-[var(--color-danger)] px-3 text-[15px] font-semibold text-white transition hover:bg-[#8f1b13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Log out
          </button>
        </aside>
        <main
          aria-busy={loading}
          id="owner-content"
          className="min-w-0 w-full p-5 sm:p-8 lg:ml-64 lg:w-[calc(100%-256px)] lg:p-6 xl:p-8 2xl:p-12"
        >
          <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[15px] font-bold uppercase tracking-[.16em] text-[var(--color-rose-700)]">
                Personal account
              </p>
              <h1 className="mt-2 text-4xl font-bold tracking-[-.04em] text-[var(--color-wine-900)]">
                {title}
              </h1>
            </div>
            {view === "vehicles" && <OwnerAddVehicle onCreated={load} />}
            {dashboard && showVehicleSelector && (
              <label className="block text-[15px] font-semibold text-[var(--color-ink)]">
                Selected vehicle
                <select
                  value={selected}
                  onChange={(event) => {
                    const vehicleId = event.target.value;
                    setSelected(vehicleId);
                    if (view === "challans")
                      router.replace(
                        vehicleId
                          ? `/owner/challans?vehicleId=${encodeURIComponent(vehicleId)}`
                          : "/owner/challans",
                        { scroll: false },
                      );
                  }}
                  className="mt-1 block min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus:outline-none focus:ring-2 focus:ring-[var(--color-rose-500)]"
                >
                  <option value="">All linked vehicles</option>
                  {dashboard.vehicles.map((vehicle) => (
                    <option value={vehicle.id} key={vehicle.id}>
                      {vehicle.registration} · {vehicle.make}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </header>
          {loading && !dashboard ? (
            <div className="mt-10 grid min-h-60 place-items-center">
              <div
                className="size-9 animate-spin rounded-full border-4 border-[var(--color-border)] border-t-[var(--color-rose-500)]"
                aria-label="Loading"
              />
            </div>
          ) : (
            <section className="mt-8">{children}</section>
          )}
        </main>
      </div>
    );
  }
  return {
    renderShell,
    dashboard,
    outstandingTotal,
    unpaidChallans,
    challanSearch,
    setChallanSearch,
    challanStatus,
    setChallanStatus,
    filteredChallans,
    visibleChallans,
    pay,
    payingId,
    payments,
    submitAppeal,
    appealChallan,
    setAppealChallan,
    challans,
    selected,
    appeals,
    reason,
    setReason,
    evidence,
    setEvidence,
    selectEvidence,
    submittingAppeal,
    markAllRead,
    notifications,
    readNotification,
    title,
  };
}
export function fileToEvidence(file: File): Promise<EvidenceUpload> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string")
        return reject(new Error("File could not be read."));
      resolve({
        name: file.name,
        type: file.type,
        size: file.size,
        data: result.split(",", 2)[1] ?? "",
      });
    };
    reader.readAsDataURL(file);
  });
}
export function Records({
  records,
  vehicles,
  onPay,
  payingId,
  history = false,
  empty,
}: {
  records: Challan[];
  vehicles: Vehicle[];
  onPay: (id: string) => Promise<void>;
  payingId: string | null;
  history?: boolean;
  empty?: string;
}) {
  if (!records.length)
    return (
      <Empty
        text={
          empty ??
          (history
            ? "No violation history for the selected vehicle."
            : "No challans match the selected vehicle.")
        }
      />
    );
  return (
    <div className="mt-6 grid max-w-[1500px] gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {records.map((item) => (
        <article
          className="flex flex-col rounded-xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#f0fafb_100%)] p-5 shadow-[0_12px_24px_#0b2d3f0d]"
          key={item.id}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[15px] font-bold uppercase tracking-[.12em] text-[var(--color-rose-700)]">
                Traffic challan
              </p>
              <h2 className="mt-2 text-lg font-bold text-[var(--color-wine-900)]">
                {item.number}
              </h2>
            </div>
            <Badge status={item.paymentStatus} />
          </div>
          <dl className="mt-5 grid gap-3 text-[15px]">
            <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-2">
              <dt className="font-semibold text-[var(--color-muted)]">
                Vehicle
              </dt>
              <dd>
                {vehicles.find((vehicle) => vehicle.id === item.vehicleId)
                  ?.registration ?? "Linked vehicle"}
              </dd>
            </div>
            <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-2">
              <dt className="font-semibold text-[var(--color-muted)]">
                Date & time
              </dt>
              <dd>{date(item.issuedAt)}</dd>
            </div>
            <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-2">
              <dt className="font-semibold text-[var(--color-muted)]">Venue</dt>
              <dd>{item.location}</dd>
            </div>
            <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-2 mb-2">
              <dt className="font-semibold text-[var(--color-muted)]">
                Violation
              </dt>
              <dd>
                {item.violations.length
                  ? item.violations
                      .map(
                        (violation) =>
                          `${violation.type} (${money(violation.amount)})`,
                      )
                      .join(" · ")
                  : "Violation details unavailable"}
              </dd>
            </div>
          </dl>
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
            <strong className="text-lg text-[var(--color-wine-900)]">
              {money(item.total)}
            </strong>
            {!history && item.paymentStatus !== "paid" && (
              <button
                onClick={() => void onPay(item.id)}
                disabled={Boolean(payingId)}
                className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {payingId === item.id ? "Recording payment…" : "Pay challan"}
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
export function SimpleList<T>({
  items,
  empty,
  render,
}: {
  items: T[];
  empty: string;
  render: (item: T) => React.ReactNode;
}) {
  return items.length ? (
    <div className="grid gap-3">
      {items.map((item, index) => (
        <article
          key={index}
          className="flex items-start justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#f3fbfb_100%)] p-5 shadow-[0_12px_24px_#0b2d3f0d]"
        >
          {render(item)}
        </article>
      ))}
    </div>
  ) : (
    <Empty text={empty} />
  );
}
export function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-white p-10 text-center text-[var(--color-muted)]">
      {text}
    </div>
  );
}
