"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useAlert } from "@/components/alert-provider";
import { OwnerDocuments } from "./owner-documents";
import { OwnerAddVehicle } from "./owner-add-vehicle";

type Vehicle = {
  id: string;
  registration: string;
  make: string;
  type: string;
  status: string;
};
type Challan = {
  id: string;
  vehicleId: string;
  number: string;
  issuedAt: string;
  location: string;
  total: string;
  paymentStatus: string;
  violations: { type: string; amount: string }[];
};
type Payment = {
  id: string;
  challanId: string;
  challanNumber: string;
  amount: string;
  paidAt: string;
};
type Appeal = {
  id: string;
  challanId: string;
  challanNumber: string;
  reference: string;
  reason: string;
  status: string;
  submittedAt: string;
  history: { status: string; note: string | null; at: string }[];
};
type EvidenceUpload = {
  name: string;
  type: string;
  size: number;
  data: string;
};
type Notification = {
  id: string;
  title: string;
  message: string;
  type: string;
  reference: string;
  target: string;
  read: boolean;
  createdAt: string;
};
type Dashboard = {
  vehicles: Vehicle[];
  selectedVehicleId: string | null;
  metrics: { label: string; value: string }[];
  recentChallans: Challan[];
};
type List<T> = T[];
const links = [
  ["Dashboard", "/owner"],
  ["My Vehicles", "/owner/vehicles"],
  ["My Challans", "/owner/challans"],
  ["Payment History", "/owner/payments"],
  ["My Appeals", "/owner/appeals"],
  ["Notifications", "/owner/notifications"],
] as const;
const label: Record<string, string> = {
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
function money(value: string) {
  return `₹${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
}
function date(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
function tone(status: string) {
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
function Badge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center self-start rounded-full px-2.5 py-1 text-center text-[15px] font-semibold leading-5 ring-1 ring-inset ${tone(status)}`}
    >
      {label[status] ?? status}
    </span>
  );
}

async function loadAllChallans(filter: string): Promise<Challan[]> {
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

export function OwnerWorkspace({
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
  const router = useRouter();
  const { showAlert } = useAlert();
  const pathname = usePathname();
  const [dashboard, setDashboard] = useState<Dashboard>();
  const [challans, setChallans] = useState<Challan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [sessionName, setSessionName] = useState("");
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
        dashboard: "Owner dashboard",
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
      const [dash, challanData, session] = await Promise.all([
        api<Dashboard>(
          `/dashboard${showVehicleSelector && selected ? `?vehicleId=${selected}` : ""}`,
        ),
        loadAllChallans(challanFilter),
        api<{ name: string }>("/auth/session"),
      ]);
      setDashboard(dash);
      setChallans(challanData);
      setSessionName(session.name);
      if (showVehicleSelector && !selected && dash.selectedVehicleId)
        setSelected(dash.selectedVehicleId);
      if (view === "payments")
        setPayments(await api<List<Payment>>("/payments"));
      if (view === "appeals") setAppeals(await api<List<Appeal>>("/appeals"));
      if (view === "notifications")
        setNotifications(await api<List<Notification>>("/notifications"));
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
              className={`min-h-11 whitespace-nowrap rounded-lg px-3 py-3 text-[15px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${pathname === href ? "bg-white/15 text-white" : "text-[var(--color-cream-100)] hover:bg-white/10"}`}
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
        {loading ? (
          <div className="mt-10 grid min-h-60 place-items-center">
            <div
              className="size-9 animate-spin rounded-full border-4 border-[var(--color-border)] border-t-[var(--color-rose-500)]"
              aria-label="Loading"
            />
          </div>
        ) : (
          <section className="mt-8">
            {view === "dashboard" &&
              (dashboard ? (
                <div className="grid gap-6">
                  <section
                    className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]"
                    aria-label="Account summary"
                  >
                    <div className="rounded-2xl bg-[var(--color-wine-900)] p-6 text-white shadow-[0_18px_32px_#0b2d3f24] sm:p-8">
                      <p className="text-[15px] font-semibold uppercase tracking-[0.12em] text-teal-100">
                        Needs your attention
                      </p>
                      <p className="mt-3 text-[32px] font-bold leading-tight sm:text-[40px]">
                        {money(String(outstandingTotal))}
                      </p>
                      <p className="mt-2 text-[16px] text-teal-50">
                        {unpaidChallans.length} unpaid{" "}
                        {unpaidChallans.length === 1 ? "challan" : "challans"}{" "}
                        across your vehicles
                      </p>
                      <Link
                        href="/owner/challans"
                        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-white px-5 text-[15px] font-bold text-[var(--color-wine-900)] transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        Review challans
                      </Link>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                      <Link
                        href="/owner/vehicles"
                        className="flex min-h-28 items-center justify-between rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-[0_12px_24px_#0b2d3f0d] transition hover:border-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
                      >
                        <span>
                          <span className="block text-[15px] text-[var(--color-muted)]">
                            My vehicles
                          </span>
                          <strong className="mt-1 block text-[28px] text-[var(--color-wine-900)]">
                            {dashboard.vehicles.length}
                          </strong>
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-2xl text-teal-800"
                        >
                          →
                        </span>
                      </Link>
                      <Link
                        href="/owner/notifications"
                        className="flex min-h-28 items-center justify-between rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-[0_12px_24px_#0b2d3f0d] transition hover:border-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
                      >
                        <span>
                          <span className="block text-[15px] text-[var(--color-muted)]">
                            Unread notifications
                          </span>
                          <strong className="mt-1 block text-[28px] text-[var(--color-wine-900)]">
                            {dashboard.metrics.find(
                              (metric) =>
                                metric.label === "Unread notifications",
                            )?.value ?? "0"}
                          </strong>
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-2xl text-teal-800"
                        >
                          →
                        </span>
                      </Link>
                    </div>
                  </section>
                  <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
                    <section
                      aria-labelledby="recent-challans-title"
                      className="rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-[0_12px_24px_#0b2d3f0d] sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2
                          id="recent-challans-title"
                          className="text-xl font-bold text-[var(--color-wine-900)]"
                        >
                          Recent challans
                        </h2>
                        <Link
                          href="/owner/challans"
                          className="min-h-11 content-center text-[15px] font-bold text-teal-800 hover:underline"
                        >
                          View all challans
                        </Link>
                      </div>
                      {dashboard.recentChallans.length ? (
                        <ul className="mt-3 divide-y divide-[var(--color-border)]">
                          {dashboard.recentChallans.map((item) => (
                            <li
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-3 py-4"
                            >
                              <div className="min-w-0">
                                <p className="break-words font-bold text-[var(--color-wine-900)]">
                                  {item.number}
                                </p>
                                <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                                  {dashboard.vehicles.find(
                                    (vehicle) => vehicle.id === item.vehicleId,
                                  )?.registration ?? "Vehicle"}{" "}
                                  · {date(item.issuedAt)}
                                </p>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-bold tabular-nums">
                                  {money(item.total)}
                                </span>
                                <Badge status={item.paymentStatus} />
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-5 text-[15px] text-[var(--color-muted)]">
                          No challans have been issued for your vehicles.
                        </p>
                      )}
                    </section>
                    <section
                      aria-labelledby="dashboard-vehicles-title"
                      className="rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-[0_12px_24px_#0b2d3f0d] sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2
                          id="dashboard-vehicles-title"
                          className="text-xl font-bold text-[var(--color-wine-900)]"
                        >
                          Your vehicles
                        </h2>
                        <Link
                          href="/owner/vehicles"
                          className="min-h-11 content-center text-[15px] font-bold text-teal-800 hover:underline"
                        >
                          Manage vehicles
                        </Link>
                      </div>
                      {dashboard.vehicles.length ? (
                        <ul className="mt-3 divide-y divide-[var(--color-border)]">
                          {dashboard.vehicles.slice(0, 4).map((vehicle) => (
                            <li
                              key={vehicle.id}
                              className="flex flex-wrap items-center justify-between gap-3 py-4"
                            >
                              <div>
                                <p className="font-bold text-[var(--color-wine-900)]">
                                  {vehicle.registration}
                                </p>
                                <p className="text-[15px] text-[var(--color-muted)]">
                                  {vehicle.make} · {vehicle.type}
                                </p>
                              </div>
                              <Link
                                href={`/owner/vehicles/${vehicle.id}/documents`}
                                className="inline-flex min-h-11 items-center rounded-lg border border-teal-700 px-3 text-[15px] font-bold text-teal-900 hover:bg-teal-50"
                              >
                                Documents
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-5 text-[15px] text-[var(--color-muted)]">
                          Add a vehicle to see its documents and challans here.
                        </p>
                      )}
                    </section>
                  </div>
                </div>
              ) : (
                <Empty text="Dashboard data is unavailable. Please try again." />
              ))}
            {view === "vehicles" && (
              <div className="grid max-w-[1500px] gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {!dashboard?.vehicles.length && (
                  <Empty text="No vehicles are linked to this account yet." />
                )}
                {dashboard?.vehicles.map((vehicle) => (
                  <article
                    key={vehicle.id}
                    className="rounded-xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#d9f1f3_100%)] p-5 shadow-[0_12px_24px_#0b2d3f0d]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-bold text-[var(--color-wine-900)]">
                          {vehicle.registration}
                        </h2>
                        <p className="mt-1 text-[var(--color-muted)]">
                          {vehicle.make} · {vehicle.type}
                        </p>
                      </div>
                      <Badge status={vehicle.status} />
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Link
                        href={`/owner/challans?vehicleId=${encodeURIComponent(vehicle.id)}`}
                        className="inline-flex min-h-11 items-center rounded-lg border border-teal-800 px-4 text-[15px] font-bold text-teal-900 transition hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                      >
                        View challans
                      </Link>
                      <Link
                        href={`/owner/vehicles/${vehicle.id}/documents`}
                        className="inline-flex min-h-11 items-center rounded-lg bg-[var(--color-wine-900)] px-4 text-[15px] font-bold text-white transition hover:bg-[var(--color-wine-950)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                      >
                        View documents
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
            {view === "documents" && documentVehicleId && (
              <OwnerDocuments
                vehicleId={documentVehicleId}
                registration={
                  dashboard?.vehicles.find(
                    (item) => item.id === documentVehicleId,
                  )?.registration
                }
              />
            )}
            {view === "challans" && (
              <>
                <div className="grid max-w-3xl gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
                  <label className="text-[15px] font-semibold">
                    Search challans
                    <input
                      type="search"
                      value={challanSearch}
                      onChange={(event) => setChallanSearch(event.target.value)}
                      placeholder="Challan number, vehicle or violation"
                      className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
                    />
                  </label>
                  <label className="text-[15px] font-semibold">
                    Payment status
                    <select
                      value={challanStatus}
                      onChange={(event) => setChallanStatus(event.target.value)}
                      className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
                    >
                      <option value="all">All statuses</option>
                      <option value="unpaid">Unpaid</option>
                      <option value="paid">Paid</option>
                    </select>
                  </label>
                </div>
                <p
                  role="status"
                  className="mt-3 text-[15px] text-[var(--color-muted)]"
                >
                  {filteredChallans.length} of {visibleChallans.length} challans
                  shown
                </p>
                <Records
                  records={filteredChallans}
                  vehicles={dashboard?.vehicles ?? []}
                  onPay={pay}
                  payingId={payingId}
                  empty="No challans match your search or filters."
                />
              </>
            )}
            {view === "history" && (
              <Records
                records={visibleChallans}
                vehicles={dashboard?.vehicles ?? []}
                onPay={pay}
                payingId={payingId}
                history
              />
            )}
            {view === "payments" &&
              (payments.length ? (
                <div className="grid max-w-[1500px] gap-4 md:grid-cols-2 2xl:grid-cols-3">
                  {payments.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#f0fafb_100%)] p-5 shadow-[0_12px_24px_#0b2d3f0d]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="min-w-0 break-words text-lg font-bold text-[var(--color-wine-900)]">
                          {item.challanNumber}
                        </h2>
                        <Badge status="paid" />
                      </div>
                      <dl className="mt-5 grid gap-3 text-[15px]">
                        <div>
                          <dt className="font-bold text-[var(--color-muted)]">
                            Payment date
                          </dt>
                          <dd>
                            {item.paidAt ? date(item.paidAt) : "Not paid yet"}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-bold text-[var(--color-muted)]">
                            Amount
                          </dt>
                          <dd className="font-bold">{money(item.amount)}</dd>
                        </div>
                      </dl>
                    </article>
                  ))}
                </div>
              ) : (
                <Empty text="No payments have been recorded." />
              ))}
            {view === "appeals" && (
              <div className="grid gap-6">
                <form
                  onSubmit={submitAppeal}
                  className="rounded-xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#f3fbfb_100%)] p-5 shadow-[0_12px_24px_#0b2d3f0d]"
                >
                  <h2 className="text-xl font-bold text-[var(--color-wine-900)]">
                    Raise an appeal
                  </h2>
                  <label className="mt-4 block text-[15px] font-semibold">
                    Challan
                    <select
                      required
                      value={appealChallan}
                      onChange={(event) => setAppealChallan(event.target.value)}
                      className="mt-1 block min-h-11 w-full rounded-lg border border-[var(--color-border)] px-3"
                    >
                      <option value="">Select eligible challan</option>
                      {challans
                        .filter(
                          (item) =>
                            (!selected || item.vehicleId === selected) &&
                            item.paymentStatus !== "paid" &&
                            !appeals.some(
                              (appeal) => appeal.challanId === item.id,
                            ),
                        )
                        .map((item) => (
                          <option value={item.id} key={item.id}>
                            {item.number}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="mt-4 block text-[15px] font-semibold">
                    Reason
                    <textarea
                      required
                      minLength={20}
                      maxLength={2000}
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      className="mt-1 min-h-32 w-full rounded-lg border border-[var(--color-border)] p-3"
                    />
                  </label>
                  <p className="mt-2 text-[15px] text-[var(--color-muted)]">
                    Attach up to five PDF, PNG or video files (15 MB each) to
                    support your appeal.
                  </p>
                  <div className="mt-4">
                    {evidence.length > 0 && (
                      <ul
                        className="mb-3 grid gap-2"
                        aria-label="Selected evidence files"
                      >
                        {evidence.map((file) => (
                          <li
                            key={`${file.name}-${file.size}`}
                            className="flex items-center justify-between gap-3 rounded-lg bg-[var(--color-cream-50)] px-3 py-2 text-[15px]"
                          >
                            <span className="min-w-0 break-words">
                              {file.name}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setEvidence((current) =>
                                  current.filter((item) => item !== file),
                                )
                              }
                              className="min-h-11 shrink-0 font-semibold text-[var(--color-rose-700)] underline"
                              aria-label={`Remove ${file.name}`}
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="flex flex-wrap justify-end gap-3">
                      <label
                        htmlFor="appeal-evidence"
                        className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-[var(--color-wine-900)] px-4 text-[15px] font-bold text-[var(--color-wine-900)] transition hover:bg-[var(--color-cream-100)] focus-within:outline-none focus-within:ring-2 focus-within:ring-[var(--color-rose-500)]"
                      >
                        Upload evidence
                      </label>
                      <input
                        id="appeal-evidence"
                        type="file"
                        multiple
                        accept="application/pdf,image/png,video/*"
                        onChange={(event) =>
                          void selectEvidence(event.target.files)
                        }
                        className="sr-only"
                      />
                      <button
                        disabled={submittingAppeal}
                        className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white hover:bg-[var(--color-wine-800)] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {submittingAppeal
                          ? "Submitting appeal…"
                          : "Submit appeal"}
                      </button>
                    </div>
                  </div>
                </form>
                <section aria-labelledby="appeals-list-title">
                  <h2
                    id="appeals-list-title"
                    className="mb-4 text-xl font-bold text-[var(--color-wine-900)]"
                  >
                    Submitted appeals
                  </h2>
                  <SimpleList
                    items={appeals}
                    empty="No appeals have been submitted."
                    render={(item) => (
                      <div className="w-full">
                        <div className="flex justify-between gap-3">
                          <div className="min-w-0">
                            <strong className="block break-words text-[var(--color-wine-900)]">
                              Challan {item.challanNumber}
                            </strong>
                            <span className="mt-1 block text-[15px] text-[var(--color-muted)]">
                              Appeal {item.reference}
                            </span>
                          </div>
                          <Badge status={item.status} />
                        </div>
                        <p className="mt-2 text-[var(--color-muted)]">
                          {item.reason}
                        </p>
                        <p className="mt-2 text-[15px] text-[var(--color-muted)]">
                          Submitted {date(item.submittedAt)}
                        </p>
                        {item.history.length > 0 && (
                          <div className="mt-4 border-l-2 border-[var(--color-blush-300)] pl-3">
                            <p className="text-[15px] font-bold text-[var(--color-ink)]">
                              Appeal updates
                            </p>
                            <ol className="mt-2 grid gap-2">
                              {item.history.map((entry) => (
                                <li
                                  key={`${entry.status}-${entry.at}`}
                                  className="text-[15px] text-[var(--color-muted)]"
                                >
                                  <strong className="font-semibold text-[var(--color-ink)]">
                                    {label[entry.status] ?? entry.status}
                                  </strong>
                                  {entry.note ? ` — ${entry.note}` : ""}
                                  <span className="block">
                                    {date(entry.at)}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>
                    )}
                  />
                </section>
              </div>
            )}
            {view === "notifications" && (
              <>
                <div className="mb-4 flex justify-end">
                  <button
                    onClick={markAllRead}
                    className="min-h-11 rounded-lg border border-[var(--color-border)] px-4 font-semibold text-[var(--color-wine-900)] hover:bg-white"
                  >
                    Mark all as read
                  </button>
                </div>
                <SimpleList
                  items={notifications}
                  empty="You have no notifications."
                  render={(item) => (
                    <button
                      onClick={() => void readNotification(item)}
                      className={`w-full rounded-lg p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] ${item.read ? "" : "font-bold"}`}
                    >
                      <div className="flex justify-between gap-4">
                        <strong>{item.title}</strong>
                        <span className="text-[15px] font-normal text-[var(--color-muted)]">
                          {date(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 font-normal text-[var(--color-muted)]">
                        {item.message}
                      </p>
                      <span className="mt-2 inline-block text-[15px] font-normal text-[var(--color-rose-700)]">
                        {item.read ? "Read" : "Unread"} · {item.reference}
                      </span>
                    </button>
                  )}
                />
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
function fileToEvidence(file: File): Promise<EvidenceUpload> {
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
function Records({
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
function SimpleList<T>({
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
function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-white p-10 text-center text-[var(--color-muted)]">
      {text}
    </div>
  );
}
