"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";

type Section =
  "Overview" | "Vehicle lookup" | "Issue challan" | "Issued challans";
type Vehicle = {
  id: string;
  registration: string;
  make: string;
  model: string;
  ownerName?: string;
  ownerMobile?: string;
  pendingChallans: number;
  documents: Document[];
};
type Document = {
  type: string;
  number?: string;
  validUntil?: string;
  status: string;
};
type Violation = {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  amount: string;
};
type Challan = {
  id: string;
  number: string;
  issuedAt: string;
  location: string;
  total: string;
  paymentStatus: string;
  registration: string;
  violations: string[];
};
type Overview = {
  officer: { name: string; area: string };
  metrics: { label: string; value: string }[];
  recent: Challan[];
};
type FileData = { name: string; type: string; size: number; data: string };

const sections: Section[] = [
  "Overview",
  "Vehicle lookup",
  "Issue challan",
  "Issued challans",
];
const outcomes = ["verified", "issue_found", "not_available"] as const;

function Status({ value }: { value: string }) {
  const tone =
    value === "verified" || value === "available" || value === "paid"
      ? "bg-emerald-50 text-emerald-800"
      : value === "expired" || value === "issue_found" || value === "unpaid"
        ? "bg-red-50 text-red-800"
        : "bg-amber-50 text-amber-900";
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${tone}`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}
function Panel({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[14px] border border-[var(--color-border)] bg-white p-5 shadow-[0_10px_25px_#0b2d3f0d] sm:p-6 ${className}`}
    >
      <h2 className="text-xl font-bold tracking-[-.03em] text-[var(--color-wine-900)]">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-cream-50)] p-5 text-[15px] text-[var(--color-muted)]">
      {children}
    </p>
  );
}

export function OfficerWorkspace() {
  const router = useRouter();
  const [section, setSection] = useState<Section>("Overview");
  const [overview, setOverview] = useState<Overview>();
  const [violations, setViolations] = useState<Violation[]>([]);
  const [issued, setIssued] = useState<Challan[]>([]);
  const [vehicle, setVehicle] = useState<Vehicle>();
  const [registration, setRegistration] = useState("");
  const [selectedViolationIds, setSelectedViolationIds] = useState<string[]>(
    [],
  );
  const [location, setLocation] = useState("");
  const [observations, setObservations] = useState("");
  const [evidence, setEvidence] = useState<FileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [dashboard, types, challans] = await Promise.all([
        api<Overview>("/officer/overview"),
        api<Violation[]>("/officer/violations"),
        api<Challan[]>("/officer/challans"),
      ]);
      setOverview(dashboard);
      setViolations(types);
      setIssued(challans);
    } catch (cause) {
      const issue = cause as ApiError;
      if (
        issue.code === "AUTHENTICATION_REQUIRED" ||
        issue.code === "FORBIDDEN"
      )
        return router.replace("/staff/sign-in");
      setError(issue.message || "We could not load your field workspace.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  const selectedViolations = useMemo(
    () => violations.filter((item) => selectedViolationIds.includes(item.id)),
    [violations, selectedViolationIds],
  );
  const total = selectedViolations.reduce(
    (sum, item) => sum + Number(item.amount),
    0,
  );
  async function searchVehicle(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setVehicle(undefined);
    setSubmitting(true);
    try {
      const result = await api<Vehicle>(
        `/officer/vehicles?registration=${encodeURIComponent(registration)}`,
      );
      setVehicle(result);
      setNotice(`Vehicle ${result.registration} is ready for review.`);
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : "Vehicle search failed.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  async function saveVerification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!vehicle) return;
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setError("");
    try {
      await api(`/officer/vehicles/${vehicle.id}/verifications`, {
        method: "POST",
        body: JSON.stringify({
          verifications: vehicle.documents.map((document) => ({
            documentType: document.type,
            outcome: form.get(`outcome-${document.type}`),
            note: form.get(`note-${document.type}`) || undefined,
          })),
        }),
      });
      setNotice(
        "Document verification was recorded in the enforcement audit trail.",
      );
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Document verification could not be saved.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  async function readEvidence(event: ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(event.target.files ?? []);
    setError("");
    if (incoming.length + evidence.length > 5) {
      setError("You can attach up to five evidence files.");
      event.target.value = "";
      return;
    }
    try {
      const files = await Promise.all(
        incoming.map(async (file) => ({
          name: file.name,
          type: file.type,
          size: file.size,
          data: await fileToBase64(file),
        })),
      );
      setEvidence((current) => [...current, ...files]);
    } catch {
      setError("Evidence files could not be read. Please try again.");
    } finally {
      event.target.value = "";
    }
  }
  async function issueChallan(event: FormEvent) {
    event.preventDefault();
    if (!vehicle) {
      setError("Search and select a vehicle before issuing an e-challan.");
      setSection("Vehicle lookup");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const challan = await api<Challan>("/officer/challans", {
        method: "POST",
        body: JSON.stringify({
          vehicleId: vehicle.id,
          violationIds: selectedViolationIds,
          location,
          observations: observations || undefined,
          evidence,
        }),
      });
      setNotice(
        `E-challan ${challan.number} was issued and the owner was notified.`,
      );
      setIssued((current) => [challan, ...current]);
      setSelectedViolationIds([]);
      setLocation("");
      setObservations("");
      setEvidence([]);
      setSection("Issued challans");
      void load();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "The e-challan could not be issued.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  async function logout() {
    await api("/auth/logout", { method: "POST" });
    router.replace("/");
  }
  const isReadyToIssue = Boolean(
    vehicle && selectedViolationIds.length && location.trim(),
  );
  const content = loading ? (
    <div className="grid min-h-64 place-items-center" aria-busy="true">
      <div className="size-8 animate-spin rounded-full border-4 border-[var(--color-border)] border-t-[var(--color-rose-500)]" />
      <span className="sr-only">Loading officer workspace</span>
    </div>
  ) : (
    <>
      {section === "Overview" && (
        <>
          <p className="max-w-2xl leading-7 text-[var(--color-muted)]">
            Search registered vehicles, verify documents, and issue traceable
            e-challans within {overview?.officer.area ?? "your assigned area"}.
          </p>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {overview?.metrics.map((metric) => (
              <article
                key={metric.label}
                className="rounded-xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff,#f4fbfb)] p-5 shadow-[0_10px_25px_#0b2d3f0d]"
              >
                <span className="text-[15px] text-[var(--color-muted)]">
                  {metric.label}
                </span>
                <strong className="mt-2 block text-3xl tracking-[-.05em] text-[var(--color-wine-900)]">
                  {metric.value}
                </strong>
              </article>
            ))}
          </div>
          <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_.7fr]">
            <Panel title="Recent enforcement records">
              {overview?.recent.length ? (
                <ChallanTable records={overview.recent} />
              ) : (
                <Empty>No challans have been issued yet.</Empty>
              )}
            </Panel>
            <Panel title="Field actions">
              <div className="grid gap-3">
                <button
                  onClick={() => setSection("Vehicle lookup")}
                  className="min-h-12 rounded-lg bg-[var(--color-wine-900)] px-4 text-left font-bold text-white transition hover:bg-[var(--color-wine-950)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
                >
                  Search and verify vehicle
                </button>
                <button
                  onClick={() => setSection("Issue challan")}
                  className="min-h-12 rounded-lg border border-[var(--color-border)] px-4 text-left font-bold text-[var(--color-wine-900)] transition hover:bg-[var(--color-cream-50)]"
                >
                  Issue e-challan
                </button>
              </div>
            </Panel>
          </div>
        </>
      )}
      {section === "Vehicle lookup" && (
        <div className="grid gap-6 xl:grid-cols-[.72fr_1.28fr]">
          <Panel title="Find a vehicle">
            <form onSubmit={searchVehicle} className="grid gap-4">
              <label className="text-[15px] font-bold" htmlFor="registration">
                Vehicle registration number
                <input
                  id="registration"
                  value={registration}
                  onChange={(event) =>
                    setRegistration(event.target.value.toUpperCase())
                  }
                  placeholder="KA 01 AB 1234"
                  required
                  minLength={3}
                  className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] px-3 font-normal uppercase focus:outline-none focus:ring-2 focus:ring-[var(--color-rose-500)]"
                />
              </label>
              <p className="text-[13px] leading-5 text-[var(--color-muted)]">
                Use the registration number shown on the vehicle certificate.
              </p>
              <button
                disabled={submitting}
                className="min-h-11 rounded-lg bg-[var(--color-wine-900)] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Searching…" : "Search vehicle"}
              </button>
            </form>
          </Panel>
          <Panel title="Vehicle record">
            {vehicle ? (
              <div className="grid gap-6">
                <div className="grid gap-4 rounded-xl bg-[var(--color-cream-50)] p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[.12em] text-[var(--color-muted)]">
                      Registration
                    </p>
                    <strong className="text-xl tracking-[.04em] text-[var(--color-wine-900)]">
                      {vehicle.registration}
                    </strong>
                    <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                      {vehicle.make} {vehicle.model}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-xs font-bold uppercase tracking-[.12em] text-[var(--color-muted)]">
                      Pending challans
                    </p>
                    <strong className="text-2xl text-[var(--color-wine-900)]">
                      {vehicle.pendingChallans}
                    </strong>
                    <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                      Owner: {vehicle.ownerName ?? "Not linked"}
                    </p>
                  </div>
                </div>
                <form onSubmit={saveVerification}>
                  <fieldset>
                    <legend className="font-bold text-[var(--color-wine-900)]">
                      Document verification
                    </legend>
                    <div className="mt-3 grid gap-3">
                      {vehicle.documents.length ? (
                        vehicle.documents.map((document) => (
                          <div
                            key={document.type}
                            className="grid gap-3 rounded-xl border border-[var(--color-border)] p-4 md:grid-cols-[1fr_160px_1fr]"
                          >
                            <div>
                              <strong className="capitalize">
                                {document.type.replaceAll("_", " ")}
                              </strong>
                              <p className="mt-1 text-[13px] text-[var(--color-muted)]">
                                {document.number ?? "Number unavailable"}
                                {document.validUntil
                                  ? ` · valid until ${new Date(document.validUntil).toLocaleDateString("en-IN")}`
                                  : ""}
                              </p>
                              <div className="mt-2">
                                <Status value={document.status} />
                              </div>
                            </div>
                            <label className="text-[13px] font-bold">
                              Outcome
                              <select
                                name={`outcome-${document.type}`}
                                defaultValue={
                                  document.status === "available"
                                    ? "verified"
                                    : "issue_found"
                                }
                                className="mt-1 min-h-10 w-full rounded-lg border border-[var(--color-border)] bg-white px-2 font-normal"
                              >
                                {outcomes.map((outcome) => (
                                  <option key={outcome} value={outcome}>
                                    {outcome.replaceAll("_", " ")}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label className="text-[13px] font-bold">
                              Note
                              <input
                                name={`note-${document.type}`}
                                maxLength={500}
                                placeholder="Optional observation"
                                className="mt-1 min-h-10 w-full rounded-lg border border-[var(--color-border)] px-3 font-normal"
                              />
                            </label>
                          </div>
                        ))
                      ) : (
                        <Empty>
                          No vehicle documents are available in the connected
                          records.
                        </Empty>
                      )}
                    </div>
                  </fieldset>
                  {vehicle.documents.length > 0 && (
                    <button
                      disabled={submitting}
                      className="mt-4 min-h-11 rounded-lg border border-[var(--color-wine-900)] px-4 font-bold text-[var(--color-wine-900)] disabled:opacity-50"
                    >
                      {submitting ? "Saving…" : "Save verification"}
                    </button>
                  )}
                </form>
                <button
                  onClick={() => setSection("Issue challan")}
                  className="min-h-11 w-fit rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white"
                >
                  Issue e-challan for this vehicle
                </button>
              </div>
            ) : (
              <Empty>
                Search a registration number to review vehicle details,
                documents, and pending challans.
              </Empty>
            )}
          </Panel>
        </div>
      )}
      {section === "Issue challan" && (
        <div className="grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
          <Panel title="Issue e-challan">
            <form onSubmit={issueChallan} className="grid gap-6">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-cream-50)] p-4">
                <p className="text-xs font-bold uppercase tracking-[.12em] text-[var(--color-muted)]">
                  Vehicle
                </p>
                {vehicle ? (
                  <>
                    <strong className="mt-1 block text-xl tracking-[.04em] text-[var(--color-wine-900)]">
                      {vehicle.registration}
                    </strong>
                    <p className="text-[15px] text-[var(--color-muted)]">
                      {vehicle.make} {vehicle.model} · {vehicle.pendingChallans}{" "}
                      pending challan{vehicle.pendingChallans === 1 ? "" : "s"}
                    </p>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSection("Vehicle lookup")}
                    className="mt-2 font-bold text-[var(--color-rose-700)] underline"
                  >
                    Search a vehicle first
                  </button>
                )}
              </div>
              <fieldset>
                <legend className="font-bold text-[var(--color-wine-900)]">
                  Violations
                </legend>
                <p className="mt-1 text-[13px] text-[var(--color-muted)]">
                  Select every applicable violation. The configured fine is
                  captured as an immutable snapshot.
                </p>
                <div className="mt-3 grid gap-2">
                  {violations.map((item) => (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--color-border)] p-3 transition hover:border-[var(--color-rose-500)]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedViolationIds.includes(item.id)}
                        onChange={() =>
                          setSelectedViolationIds((current) =>
                            current.includes(item.id)
                              ? current.filter((id) => id !== item.id)
                              : [...current, item.id],
                          )
                        }
                        className="size-4 accent-[var(--color-wine-900)]"
                      />
                      <span className="min-w-0 flex-1">
                        <strong>{item.name}</strong>
                        <small className="mt-0.5 block text-[13px] text-[var(--color-muted)]">
                          {item.code} · {item.description}
                        </small>
                      </span>
                      <span className="font-bold tabular-nums text-[var(--color-wine-900)]">
                        ₹{Number(item.amount).toFixed(2)}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="text-[15px] font-bold" htmlFor="location">
                Location
                <input
                  id="location"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  required
                  minLength={3}
                  maxLength={250}
                  placeholder="e.g. MG Road Junction"
                  className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] px-3 font-normal"
                />
              </label>
              <label className="text-[15px] font-bold" htmlFor="observations">
                Observations{" "}
                <span className="font-normal text-[var(--color-muted)]">
                  (optional)
                </span>
                <textarea
                  id="observations"
                  value={observations}
                  onChange={(event) => setObservations(event.target.value)}
                  maxLength={1000}
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] p-3 font-normal"
                />
              </label>
              <label className="text-[15px] font-bold" htmlFor="evidence">
                Evidence{" "}
                <span className="font-normal text-[var(--color-muted)]">
                  (optional, up to 5 PNG/JPEG/PDF files, 15 MB each)
                </span>
                <input
                  id="evidence"
                  type="file"
                  accept="image/png,image/jpeg,application/pdf"
                  multiple
                  onChange={readEvidence}
                  className="mt-2 block w-full text-[15px]"
                />
              </label>
              {evidence.length > 0 && (
                <ul className="grid gap-2">
                  {evidence.map((file, index) => (
                    <li
                      key={`${file.name}-${index}`}
                      className="flex items-center justify-between rounded-lg bg-[var(--color-cream-50)] px-3 py-2 text-[13px]"
                    >
                      <span className="truncate">{file.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setEvidence((current) =>
                            current.filter(
                              (_, itemIndex) => itemIndex !== index,
                            ),
                          )
                        }
                        className="ml-3 font-bold text-[var(--color-rose-700)] underline"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button
                disabled={!isReadyToIssue || submitting}
                className="min-h-12 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white transition hover:bg-[var(--color-wine-950)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Issuing e-challan…" : "Issue e-challan"}
              </button>
            </form>
          </Panel>
          <Panel title="Issue review">
            <dl className="grid gap-4">
              <div>
                <dt className="text-[13px] font-bold uppercase tracking-[.1em] text-[var(--color-muted)]">
                  Vehicle
                </dt>
                <dd className="mt-1 font-bold text-[var(--color-wine-900)]">
                  {vehicle?.registration ?? "Not selected"}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] font-bold uppercase tracking-[.1em] text-[var(--color-muted)]">
                  Selected violations
                </dt>
                <dd className="mt-1 text-[15px]">
                  {selectedViolations.length
                    ? selectedViolations.map((item) => item.name).join(", ")
                    : "None selected"}
                </dd>
              </div>
              <div className="border-t border-[var(--color-border)] pt-4">
                <dt className="text-[13px] font-bold uppercase tracking-[.1em] text-[var(--color-muted)]">
                  Total fine
                </dt>
                <dd className="mt-1 text-3xl font-bold tabular-nums text-[var(--color-wine-900)]">
                  ₹{total.toFixed(2)}
                </dd>
              </div>
            </dl>
            <p className="mt-6 text-[13px] leading-5 text-[var(--color-muted)]">
              Issuing saves the challan, its fine snapshots and any evidence,
              writes an audit record, and notifies the linked vehicle owner.
            </p>
          </Panel>
        </div>
      )}
      {section === "Issued challans" && (
        <Panel title="Issued challans">
          <p className="mb-5 text-[15px] text-[var(--color-muted)]">
            Review challans you have issued and their latest payment status.
          </p>
          {issued.length ? (
            <ChallanTable records={issued} />
          ) : (
            <Empty>You have not issued any challans yet.</Empty>
          )}
        </Panel>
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
          Field operations
        </p>
        <nav className="hidden gap-1 lg:grid">
          {sections.map((item) => (
            <button
              key={item}
              onClick={() => setSection(item)}
              className={`min-h-11 rounded-lg px-3 text-left text-[15px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${section === item ? "bg-white/15 text-white" : "text-[var(--color-cream-100)] hover:bg-white/10"}`}
            >
              {item}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:mt-auto lg:ml-0 lg:border-t lg:border-white/15 lg:pt-4">
          <div className="grid size-8 place-items-center rounded-full bg-[var(--color-cream-100)] text-[15px] font-bold text-[var(--color-wine-900)]">
            {overview?.officer.name
              .split(" ")
              .map((part) => part[0])
              .slice(0, 2)
              .join("") ?? "PO"}
          </div>
          <div className="hidden lg:block">
            <strong className="block text-[15px]">
              {overview?.officer.name ?? "Police Officer"}
            </strong>
            <span className="text-[13px] text-[var(--color-cream-100)]">
              {overview?.officer.area ?? "Authorised area"}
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
              {overview?.officer.area ?? "Authorised jurisdiction"}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-[-.055em] text-[var(--color-wine-900)] sm:text-[39px]">
              {section === "Overview" ? "Field operations overview" : section}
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

function ChallanTable({ records }: { records: Challan[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-[15px]">
        <thead className="border-b border-[var(--color-border)] text-xs uppercase tracking-[.08em] text-[var(--color-muted)]">
          <tr>
            <th className="px-2 py-3 font-bold">Challan</th>
            <th className="px-2 py-3 font-bold">Vehicle & violations</th>
            <th className="px-2 py-3 font-bold">Issued</th>
            <th className="px-2 py-3 font-bold">Fine</th>
            <th className="px-2 py-3 font-bold">Payment</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr
              key={record.id}
              className="border-b border-[var(--color-border)] last:border-0"
            >
              <td className="px-2 py-4 font-bold text-[var(--color-wine-900)]">
                {record.number}
              </td>
              <td className="px-2 py-4">
                <strong className="block tracking-[.03em]">
                  {record.registration}
                </strong>
                <span className="text-[13px] text-[var(--color-muted)]">
                  {record.violations.join(", ")}
                </span>
              </td>
              <td className="px-2 py-4 whitespace-nowrap text-[13px] text-[var(--color-muted)]">
                {new Date(record.issuedAt).toLocaleDateString("en-IN")}
              </td>
              <td className="px-2 py-4 font-bold tabular-nums">
                ₹{Number(record.total).toFixed(2)}
              </td>
              <td className="px-2 py-4">
                <Status value={record.paymentStatus} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
