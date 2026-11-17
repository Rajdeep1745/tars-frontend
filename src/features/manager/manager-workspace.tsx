"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, API_URL } from "@/lib/api";

type Officer = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  area: string;
};
type Appeal = {
  id: string;
  reference: string;
  reason: string;
  status: string;
  evidence: { id: string; name: string; type: string; size: number }[];
};
type Overview = {
  manager: { name: string; area: string };
  metrics: { label: string; value: string }[];
  recentActivity: { label: string; at: string }[];
};
type Report = {
  summary: Record<string, string | number>;
  violationRows: { label: string; value: number }[];
  paymentRows: { label: string; value: number }[];
};
const sections = [
  "Overview",
  "Officers",
  "Assignments",
  "Appeals",
  "Reports",
] as const;
type Section = (typeof sections)[number];
const status = (value: string) => (
  <span
    className={`rounded-full px-2.5 py-1 text-[15px] font-bold ${["active", "approved"].includes(value) ? "bg-emerald-50 text-emerald-800" : ["inactive", "rejected"].includes(value) ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900"}`}
  >
    {value.replaceAll("_", " ")}
  </span>
);
function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[14px] border border-[var(--color-border)] bg-white p-5 shadow-[0_10px_25px_#0b2d3f0d] sm:p-6">
      <h2 className="text-xl font-bold text-[var(--color-wine-900)]">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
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

export function ManagerWorkspace() {
  const router = useRouter();
  const [section, setSection] = useState<Section>("Overview"),
    [overview, setOverview] = useState<Overview>(),
    [officers, setOfficers] = useState<Officer[]>([]),
    [appeals, setAppeals] = useState<Appeal[]>([]),
    [report, setReport] = useState<Report>(),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  async function load() {
    setLoading(true);
    setError("");
    try {
      const [o, of, a, r] = await Promise.all([
        api<Overview>("/manager/overview"),
        api<Officer[]>("/manager/officers"),
        api<Appeal[]>("/manager/appeals"),
        api<Report>("/manager/reports"),
      ]);
      setOverview(o);
      setOfficers(of);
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
  async function logout() {
    await api("/auth/logout", { method: "POST" });
    router.replace("/");
  }
  async function createOfficer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // React may clear currentTarget after the asynchronous API request resolves.
    // Retain the form element so a successful create cannot be reported as a UI error.
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api("/manager/officers", {
        method: "POST",
        body: JSON.stringify({
          name: f.get("name"),
          email: f.get("email"),
          password: f.get("password"),
        }),
      });
      form.reset();
      setError("");
      setNotice("Officer account created and assigned to your jurisdiction.");
      void load();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Officer could not be created.",
      );
    }
  }
  async function decide(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await api(`/manager/appeals/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: f.get("status"), note: f.get("note") }),
      });
      setNotice("Appeal decision recorded and the owner has been notified.");
      void load();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Appeal could not be updated.",
      );
    }
  }
  const content = loading ? (
    <div className="grid min-h-64 place-items-center">
      <div className="size-8 animate-spin rounded-full border-4 border-[var(--color-border)] border-t-[var(--color-rose-500)]" />
    </div>
  ) : (
    <>
      {section === "Overview" && (
        <>
          <p className="max-w-2xl leading-7 text-[var(--color-muted)]">
            Monitor enforcement, officer coverage, and appeal decisions for your
            assigned jurisdiction.
          </p>
          <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {overview?.metrics.map((item) => (
              <article
                key={item.label}
                className="rounded-xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff,#f4fbfb)] p-5 shadow-[0_10px_25px_#0b2d3f0d]"
              >
                <span className="text-[15px] text-[var(--color-muted)]">
                  {item.label}
                </span>
                <strong className="mt-2 block text-3xl text-[var(--color-wine-900)]">
                  {item.value}
                </strong>
              </article>
            ))}
          </div>
          <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
            <Panel title="Recent jurisdiction activity">
              <Rows
                empty="No recent activity."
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
        <div className="grid gap-6 xl:grid-cols-[.85fr_1.5fr]">
          <Panel title="Create Police Officer">
            <form onSubmit={createOfficer} className="grid gap-4">
              {[
                ["name", "Full name", "text"],
                ["email", "Work email", "email"],
                ["password", "Initial password", "password"],
              ].map(([name, label, type]) => (
                <label key={name} className="text-[15px] font-bold">
                  {label}
                  <input
                    name={name}
                    type={type}
                    minLength={name === "password" ? 12 : undefined}
                    required
                    className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] px-3 font-normal"
                  />
                </label>
              ))}
              <button className="min-h-11 rounded-lg bg-[var(--color-wine-900)] font-bold text-white">
                Create officer
              </button>
            </form>
          </Panel>
          <Panel title="Assigned officers">
            <Rows
              empty="No officers are assigned."
              items={officers.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-4 last:border-0"
                >
                  <span>
                    <strong>{item.name}</strong>
                    <small className="mt-1 block text-[15px] text-[var(--color-muted)]">
                      {item.email} · {item.area}
                    </small>
                  </span>
                  {status(item.isActive ? "active" : "inactive")}
                </div>
              ))}
            />
          </Panel>
        </div>
      )}
      {section === "Assignments" && (
        <Panel title="Officer assignments">
          <Rows
            empty="No officers are assigned in this jurisdiction."
            items={officers.map((item) => (
              <div
                key={item.id}
                className="flex justify-between gap-3 border-b border-[var(--color-border)] pb-4 last:border-0"
              >
                <span>
                  <strong>{item.name}</strong>
                  <small className="block text-[15px] text-[var(--color-muted)]">
                    {item.email}
                  </small>
                </span>
                <span className="text-[15px] font-semibold text-[var(--color-wine-900)]">
                  {item.area}
                </span>
              </div>
            ))}
          />
        </Panel>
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
                            <a
                              href={`${API_URL}/manager/appeals/${item.id}/evidence/${file.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-11 items-center rounded-lg border border-[var(--color-border)] px-3 text-[15px] font-semibold text-[var(--color-rose-700)] underline hover:bg-[var(--color-cream-50)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
                            >
                              View {file.name}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  <select
                    name="status"
                    defaultValue={item.status}
                    className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-3"
                  >
                    <option value="under_review">Under review</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <input
                    name="note"
                    required
                    minLength={5}
                    placeholder="Decision note"
                    className="min-h-11 rounded-lg border border-[var(--color-border)] px-3"
                  />
                  <button className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-3 text-[15px] font-bold text-white">
                    Save
                  </button>
                </div>
              </form>
            ))}
          />
        </Panel>
      )}
      {section === "Reports" && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Object.entries(report?.summary ?? {}).map(([key, value]) => (
              <article
                key={key}
                className="rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-sm"
              >
                <span className="block text-[15px] capitalize text-[var(--color-muted)]">
                  {key.replace(/([A-Z])/g, " $1")}
                </span>
                <strong className="mt-2 block text-2xl text-[var(--color-wine-900)]">
                  {key.includes("fines") || key === "outstanding"
                    ? `₹${value}`
                    : value}
                </strong>
              </article>
            ))}
          </div>
          <div className="mt-7 grid gap-6 lg:grid-cols-2">
            <Panel title="Violations by type">
              <Rows
                empty="No violation data."
                items={
                  report?.violationRows.map((row) => (
                    <div key={row.label} className="flex justify-between">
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
                      <span>{row.label.replaceAll("_", " ")}</span>
                      <strong>{row.value}</strong>
                    </div>
                  )) ?? []
                }
              />
            </Panel>
          </div>
        </>
      )}
    </>
  );
  return (
    <div className="min-h-dvh bg-[radial-gradient(circle_at_85%_10%,#b9e4e84d_0%,transparent_25%),var(--color-cream-50)] lg:flex">
      <aside className="flex w-full items-center bg-[linear-gradient(165deg,var(--color-wine-950),var(--color-wine-900)_42%,var(--color-rose-700))] p-4 text-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:h-dvh lg:w-[245px] lg:flex-col lg:items-stretch lg:overflow-hidden lg:p-[25px_16px]">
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
        <nav className="ml-6 hidden gap-1 lg:grid lg:ml-0">
          {sections.map((item) => (
            <button
              key={item}
              onClick={() => setSection(item)}
              className={`min-h-11 rounded-lg px-3 text-left text-[15px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${section === item ? "bg-white/15 text-white" : "text-[var(--color-cream-100)] hover:bg-white/10"}`}
            >
              {item === "Reports" ? "Area reports" : item}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:mt-auto lg:ml-0 lg:border-t lg:border-white/15 lg:pt-4">
          <div className="grid size-8 place-items-center rounded-full bg-[var(--color-cream-100)] text-[15px] font-bold text-[var(--color-wine-900)]">
            {overview?.manager.name
              .split(" ")
              .map((x) => x[0])
              .slice(0, 2)
              .join("") ?? "AM"}
          </div>
          <div className="hidden lg:block">
            <strong className="block text-[15px]">
              {overview?.manager.name ?? "Area Manager"}
            </strong>
            <span className="text-[15px] text-[var(--color-cream-100)]">
              {overview?.manager.area}
            </span>
          </div>
          <button
            onClick={logout}
            className="ml-auto min-h-10 rounded-lg border border-white/30 px-2.5 text-[15px] font-bold hover:bg-white/10"
          >
            Log out
          </button>
        </div>
      </aside>
      <main className="w-full max-w-[1250px] p-5 sm:p-8 lg:ml-[245px] lg:p-[44px_55px]">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[15px] font-bold uppercase tracking-[.16em] text-[var(--color-wine-900)]">
              {overview?.manager.area ?? "Authorised jurisdiction"}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-[-.055em] text-[var(--color-wine-900)] sm:text-[39px]">
              {section === "Overview"
                ? "Area management overview"
                : section === "Reports"
                  ? "Area reports"
                  : section}
            </h1>
          </div>
          <span className="rounded-full border border-[var(--color-border)] bg-white px-3 py-2 text-[15px] text-[var(--color-muted)]">
            Secure session
          </span>
        </header>
        {error && (
          <p
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800"
          >
            {error}{" "}
            <button onClick={() => void load()} className="font-bold underline">
              Retry
            </button>
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-800"
          >
            {notice}
          </p>
        )}
        <section className="mt-7">{content}</section>
      </main>
    </div>
  );
}
