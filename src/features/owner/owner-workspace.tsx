"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";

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
  reference: string;
  amount: string;
  status: string;
  createdAt: string;
};
type Appeal = {
  id: string;
  challanId: string;
  challanNumber: string;
  reference: string;
  reason: string;
  status: string;
  submittedAt: string;
  history: { status: string; note: string; at: string }[];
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
  deliveryStatus: string;
};
type Dashboard = {
  vehicles: Vehicle[];
  selectedVehicleId: string | null;
  metrics: { label: string; value: string }[];
  recentChallans: Challan[];
};
type List<T> = T[];
type OwnerProfile = {
  name: string;
  mobile: string;
  licenceNumber: string;
};

const links = [
  ["Dashboard", "/owner"],
  ["My Vehicles", "/owner/vehicles"],
  ["My Challans", "/owner/challans"],
  ["Payment History", "/owner/payments"],
  ["Violation History", "/owner/history"],
  ["My Appeals", "/owner/appeals"],
  ["Notifications", "/owner/notifications"],
  ["My Profile", "/owner/profile"],
] as const;
const label: Record<string, string> = {
  unpaid: "Unpaid",
  paid: "Paid",
  awaiting_confirmation: "Awaiting confirmation",
  successful: "Successful",
  failed: "Failed",
  pending: "Pending",
  submitted: "Submitted",
  under_review: "Under review",
  active: "Active",
  sent: "Sent",
  queued: "Queued",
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
  return ["paid", "successful", "active", "sent"].includes(status)
    ? "bg-emerald-50 text-emerald-800 ring-emerald-700/20"
    : ["unpaid", "failed"].includes(status)
      ? "bg-red-50 text-red-800 ring-red-700/20"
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

export function OwnerWorkspace({
  view,
}: {
  view:
    | "dashboard"
    | "vehicles"
    | "challans"
    | "payments"
    | "history"
    | "appeals"
    | "notifications"
    | "profile";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [dashboard, setDashboard] = useState<Dashboard>();
  const [challans, setChallans] = useState<Challan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [profile, setProfile] = useState<OwnerProfile>();
  const [sessionName, setSessionName] = useState("");
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reason, setReason] = useState("");
  const [appealChallan, setAppealChallan] = useState("");
  const [evidence, setEvidence] = useState<EvidenceUpload[]>([]);
  const [submittingAppeal, setSubmittingAppeal] = useState(false);
  const title = useMemo(
    () =>
      ({
        dashboard: "Owner dashboard",
        vehicles: "My vehicles",
        challans: "My challans",
        payments: "Payment history",
        history: "Violation history",
        appeals: "My appeals",
        notifications: "Notifications",
        profile: "My profile",
      })[view],
    [view],
  );
  const showVehicleSelector =
    view === "challans" || view === "history" || view === "appeals";
  async function load() {
    setLoading(true);
    setError("");
    try {
      const challanFilter =
        view === "challans"
          ? "?paymentStatus=pending"
          : view === "history"
            ? "?paymentStatus=paid"
            : "";
      const [dash, challanData, session] = await Promise.all([
        api<Dashboard>(
          `/dashboard${showVehicleSelector && selected ? `?vehicleId=${selected}` : ""}`,
        ),
        api<List<Challan>>(`/challans${challanFilter}`),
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
      if (view === "profile") setProfile(await api<OwnerProfile>("/profile"));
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
    await api("/auth/logout", { method: "POST" });
    router.replace("/");
  }
  async function pay(challanId: string) {
    setMessage("");
    try {
      const payment = await api<Payment & { reused: boolean }>(
        `/challans/${challanId}/payment-intents`,
        { method: "POST" },
      );
      setMessage(
        `Payment ${payment.reference} is awaiting simulator confirmation. It will not be marked paid until a validated callback arrives.`,
      );
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Payment could not be started.",
      );
    }
  }
  async function submitAppeal(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setSubmittingAppeal(true);
    try {
      const appeal = await api<Appeal>("/appeals", {
        method: "POST",
        body: JSON.stringify({ challanId: appealChallan, reason, evidence }),
      });
      setReason("");
      setAppealChallan("");
      setEvidence([]);
      setMessage(`Appeal ${appeal.reference} was submitted for review.`);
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
          className="mt-3 min-h-11 w-full rounded-lg border border-white/30 px-3 text-[15px] font-semibold hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Log out
        </button>
      </aside>
      <main
        id="owner-content"
        className="w-full max-w-7xl p-5 sm:p-8 lg:ml-64 lg:p-12"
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
          {dashboard && showVehicleSelector && (
            <label className="block text-[15px] font-semibold text-[var(--color-ink)]">
              Selected vehicle
              <select
                value={selected}
                onChange={(event) => setSelected(event.target.value)}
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
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-900"
          >
            {error}{" "}
            <button
              onClick={() => void load()}
              className="ml-2 font-bold underline"
            >
              Retry
            </button>
          </div>
        )}
        {message && (
          <p
            role="status"
            className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
          >
            {message}
          </p>
        )}
        {loading ? (
          <div className="mt-10 grid min-h-60 place-items-center">
            <div
              className="size-9 animate-spin rounded-full border-4 border-[var(--color-border)] border-t-[var(--color-rose-500)]"
              aria-label="Loading"
            />
          </div>
        ) : (
          <section className="mt-8">
            {view === "dashboard" && (
              <>
                <p className="max-w-2xl leading-7 text-[var(--color-muted)]">
                  Review your linked vehicle records, unpaid challans and
                  account activity.
                </p>
                <div className="mt-6 grid gap-4 md:grid-cols-3">
                  {dashboard?.metrics.map((metric) => (
                    <article
                      key={metric.label}
                      className="rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-sm"
                    >
                      <p className="text-[15px] text-[var(--color-muted)]">
                        {metric.label}
                      </p>
                      <p className="mt-2 text-3xl font-bold text-[var(--color-wine-900)]">
                        {metric.value}
                      </p>
                    </article>
                  ))}
                </div>
                <Records
                  records={dashboard?.recentChallans ?? []}
                  vehicles={dashboard?.vehicles ?? []}
                  onPay={pay}
                />
              </>
            )}
            {view === "vehicles" && (
              <div className="grid gap-4 md:grid-cols-2">
                {dashboard?.vehicles.map((vehicle) => (
                  <article
                    key={vehicle.id}
                    className="rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-sm"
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
                    <Link
                      href="/owner/challans"
                      onClick={() => setSelected(vehicle.id)}
                      className="mt-5 inline-flex min-h-11 items-center font-semibold text-[var(--color-rose-700)] underline"
                    >
                      View challans
                    </Link>
                  </article>
                ))}
              </div>
            )}
            {(view === "challans" || view === "history") && (
              <Records
                records={visibleChallans}
                vehicles={dashboard?.vehicles ?? []}
                onPay={pay}
                history={view === "history"}
              />
            )}
            {view === "payments" && (
              <SimpleList
                items={payments}
                empty="No payment attempts have been recorded."
                render={(item) => (
                  <>
                    <div>
                      <strong>{item.reference}</strong>
                      <p>
                        {money(item.amount)} · {date(item.createdAt)}
                      </p>
                    </div>
                    <Badge status={item.status} />
                  </>
                )}
              />
            )}
            {view === "appeals" && (
              <div className="grid gap-6 lg:grid-cols-[1fr_1.25fr]">
                <form
                  onSubmit={submitAppeal}
                  className="rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-sm"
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
                    {evidence.length > 0 && (
                      <ul
                        className="mt-3 grid gap-2"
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
                  </div>
                  <button
                    disabled={submittingAppeal}
                    className="mt-4 min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white hover:bg-[var(--color-wine-800)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submittingAppeal ? "Submitting appeal…" : "Submit appeal"}
                  </button>
                </form>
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
                                <span className="block">{date(entry.at)}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </div>
                  )}
                />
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
            {view === "profile" && profile && (
              <article className="max-w-xl rounded-xl border border-[var(--color-border)] bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold text-[var(--color-wine-900)]">
                  Verified account details
                </h2>
                <dl className="mt-5 grid gap-4 text-[var(--color-muted)]">
                  <div>
                    <dt className="text-[15px] font-bold text-[var(--color-ink)]">
                      Name
                    </dt>
                    <dd>{profile.name}</dd>
                  </div>
                  <div>
                    <dt className="text-[15px] font-bold text-[var(--color-ink)]">
                      Registered mobile
                    </dt>
                    <dd>{profile.mobile}</dd>
                  </div>
                  <div>
                    <dt className="text-[15px] font-bold text-[var(--color-ink)]">
                      Driving licence
                    </dt>
                    <dd>{profile.licenceNumber}</dd>
                  </div>
                </dl>
              </article>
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
  history = false,
}: {
  records: Challan[];
  vehicles: Vehicle[];
  onPay: (id: string) => Promise<void>;
  history?: boolean;
}) {
  if (!records.length)
    return (
      <Empty
        text={
          history
            ? "No violation history for the selected vehicle."
            : "No challans match the selected vehicle."
        }
      />
    );
  return (
    <div className="mt-6 grid gap-5 md:grid-cols-2">
      {records.map((item) => (
        <article
          className="flex min-h-[270px] flex-col rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-sm"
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
            <div className="grid grid-cols-[88px_1fr] gap-2">
              <dt className="font-semibold text-[var(--color-muted)]">
                Vehicle
              </dt>
              <dd>
                {vehicles.find((vehicle) => vehicle.id === item.vehicleId)
                  ?.registration ?? "Linked vehicle"}
              </dd>
            </div>
            <div className="grid grid-cols-[88px_1fr] gap-2">
              <dt className="font-semibold text-[var(--color-muted)]">
                Date & time
              </dt>
              <dd>{date(item.issuedAt)}</dd>
            </div>
            <div className="grid grid-cols-[88px_1fr] gap-2">
              <dt className="font-semibold text-[var(--color-muted)]">Venue</dt>
              <dd>{item.location}</dd>
            </div>
            <div className="grid grid-cols-[88px_1fr] gap-2">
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
                  : "Traffic violation recorded"}
              </dd>
            </div>
          </dl>
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
            <strong className="text-lg text-[var(--color-wine-900)]">
              {money(item.total)}
            </strong>
            {!history && item.paymentStatus === "unpaid" && (
              <button
                onClick={() => void onPay(item.id)}
                className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 text-[15px] font-bold text-white hover:bg-[var(--color-wine-800)]"
              >
                Pay challan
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
          className="flex items-start justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-sm"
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
