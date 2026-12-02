"use client";

import Link from "next/link";
import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useAlert } from "@/components/alert-provider";
import { MetricCard } from "@/components/metric-card";
import { openDatePickerOnClick } from "@/lib/date-picker";
import { OfficerDocumentPreview } from "./officer-document-preview";

type Section =
  "Overview" | "Vehicle details" | "Issue challan" | "Issued challans";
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
  id: string;
  type: string;
  label?: string;
  fileName?: string;
  number?: string;
  validUntil?: string;
  status: string;
  verificationNote?: string;
};
type Violation = {
  id: string;
  code: string;
  name: string;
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
type UnpaidChallan = Pick<
  Challan,
  | "id"
  | "number"
  | "issuedAt"
  | "location"
  | "total"
  | "paymentStatus"
  | "violations"
>;
type Overview = {
  officer: { name: string; area: string };
  metrics: { label: string; value: string }[];
  recent: Challan[];
};
type FileData = { name: string; type: string; size: number; data: string };

const sections: Section[] = [
  "Overview",
  "Vehicle details",
  "Issue challan",
  "Issued challans",
];
const sectionDescriptions: Record<Section, string> = {
  Overview: "Your area, recent enforcement records, and field actions.",
  "Vehicle details": "Find a vehicle and review its documents and history.",
  "Issue challan": "Record a violation and issue an e-challan.",
  "Issued challans": "Review your issued challans and payment status.",
};
const outcomes = ["verified", "issue_found", "not_available"] as const;
const statusLabels: Record<string, string> = {
  available: "Available",
  expired: "Expired",
  verified: "Verified",
  issue_found: "Issue Found",
  not_available: "Not Available",
  paid: "Paid",
  unpaid: "Unpaid",
  awaiting_confirmation: "Awaiting Confirmation",
};

function Status({ value }: { value: string }) {
  const tone =
    value === "verified" || value === "available" || value === "paid"
      ? "bg-emerald-50 text-emerald-800"
      : value === "expired" || value === "issue_found" || value === "unpaid"
        ? "bg-red-50 text-red-800"
        : "bg-amber-50 text-amber-900";
  return (
    <span className={`rounded-full px-2.5 py-1 text-[15px] font-bold ${tone}`}>
      {statusLabels[value] ?? value}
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
      className={`rounded-[14px] border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#f3fbfb_100%)] p-5 shadow-[0_10px_25px_#0b2d3f0d] sm:p-6 ${className}`}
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
  const { showAlert } = useAlert();
  const [section, setSection] = useState<Section>("Overview");
  const [overview, setOverview] = useState<Overview>();
  const [violations, setViolations] = useState<Violation[]>([]);
  const [issued, setIssued] = useState<Challan[]>([]);
  const [vehicle, setVehicle] = useState<Vehicle>();
  const [registration, setRegistration] = useState("");
  const [selectedViolationIds, setSelectedViolationIds] = useState<string[]>(
    [],
  );
  const [violationQuery, setViolationQuery] = useState("");
  const [preview, setPreview] = useState<FileData>();
  const [documentPreview, setDocumentPreview] = useState<{
    vehicleId: string;
    documentId: string;
    fileName: string;
  }>();
  const [location, setLocation] = useState("");
  const [observations, setObservations] = useState("");
  const [evidence, setEvidence] = useState<FileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [unpaidVisible, setUnpaidVisible] = useState(false);
  const [unpaidEntries, setUnpaidEntries] = useState<UnpaidChallan[]>([]);
  const [unpaidLoading, setUnpaidLoading] = useState(false);
  const [unpaidError, setUnpaidError] = useState("");
  useEffect(() => {
    if (error) showAlert("danger", error);
  }, [error, showAlert]);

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
  const matchingViolations = violations.filter((item) =>
    `${item.code} ${item.name} ${item.description}`
      .toLowerCase()
      .includes(violationQuery.trim().toLowerCase()),
  );
  const total = selectedViolations.reduce(
    (sum, item) => sum + Number(item.amount),
    0,
  );
  async function searchVehicle(event: FormEvent) {
    event.preventDefault();
    setError("");
    setVehicle(undefined);
    setUnpaidVisible(false);
    setSubmitting(true);
    try {
      const result = await api<Vehicle>(
        `/officer/vehicles?registration=${encodeURIComponent(registration)}`,
      );
      setVehicle(result);
      showAlert("info", `Vehicle ${result.registration} is ready for review.`);
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : "Vehicle search failed.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  async function showUnpaidChallans() {
    if (!vehicle) return;
    if (unpaidVisible) {
      setUnpaidVisible(false);
      return;
    }
    setUnpaidVisible(true);
    await loadUnpaidChallans();
  }
  async function loadUnpaidChallans() {
    if (!vehicle) return;
    setUnpaidLoading(true);
    setUnpaidError("");
    try {
      const challans = await api<UnpaidChallan[]>(
        `/officer/vehicles/${vehicle.id}/unpaid-challans`,
      );
      setUnpaidEntries(challans);
    } catch (cause) {
      setUnpaidError(
        cause instanceof ApiError
          ? cause.message
          : "Unpaid challans could not be loaded.",
      );
    } finally {
      setUnpaidLoading(false);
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
            documentId: document.id,
            outcome: form.get(`outcome-${document.id}`),
            note: form.get(`note-${document.id}`) || undefined,
          })),
        }),
      });
      setVehicle(
        await api<Vehicle>(
          `/officer/vehicles?registration=${encodeURIComponent(vehicle.registration)}`,
        ),
      );
      showAlert(
        "success",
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
      showAlert(
        "success",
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
  const isReadyToIssue = Boolean(
    vehicle && selectedViolationIds.length && location.trim(),
  );
  const vehicleSearch = (
    <Panel title="Find a vehicle">
      <form
        onSubmit={searchVehicle}
        className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
      >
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
        <button
          disabled={submitting}
          className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Searching…" : "Search vehicle"}
        </button>
      </form>
    </Panel>
  );
  const vehicleRecord = (
    <Panel title="Vehicle record">
      {vehicle ? (
        <div className="grid gap-6">
          <div className="grid gap-4 rounded-xl bg-[var(--color-cream-50)] p-4 sm:grid-cols-2">
            <div>
              <p className="text-[15px] font-bold uppercase tracking-[.12em] text-[var(--color-muted)]">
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
              <p className="text-[15px] font-bold uppercase tracking-[.12em] text-[var(--color-muted)]">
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
          <form id="vehicle-verification" onSubmit={saveVerification}>
            <fieldset>
              <legend className="font-bold text-[var(--color-wine-900)]">
                Document verification
              </legend>
              <div className="mt-3 grid gap-3">
                {vehicle.documents.length ? (
                  vehicle.documents.map((document) => (
                    <div
                      key={document.id}
                      className="grid gap-3 rounded-xl border border-[var(--color-border)] p-4 md:grid-cols-[1fr_160px_1fr]"
                    >
                      <div>
                        <strong className="capitalize">
                          {document.label ?? document.type.replaceAll("_", " ")}
                        </strong>
                        <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                          {document.number ?? "Number unavailable"}
                          {document.validUntil
                            ? ` · valid until ${new Date(document.validUntil).toLocaleDateString("en-IN")}`
                            : ""}
                        </p>
                        <div className="mt-2">
                          <Status value={document.status} />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setDocumentPreview({
                              vehicleId: vehicle.id,
                              documentId: document.id,
                              fileName:
                                document.fileName ?? "Uploaded document",
                            })
                          }
                          className="mt-2 inline-flex min-h-11 items-center rounded-lg border border-teal-700 px-4 text-[15px] font-bold text-teal-900 transition hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                        >
                          Preview {document.fileName ?? "uploaded document"}
                        </button>
                        {document.verificationNote && (
                          <p className="mt-2 text-[15px] text-[var(--color-muted)]">
                            Officer note: {document.verificationNote}
                          </p>
                        )}
                      </div>
                      <label className="text-[15px] font-bold">
                        Outcome
                        <select
                          name={`outcome-${document.id}`}
                          defaultValue={
                            outcomes.includes(
                              document.status as (typeof outcomes)[number],
                            )
                              ? document.status
                              : document.status === "available"
                                ? "verified"
                                : "issue_found"
                          }
                          className="mt-1 min-h-10 w-full rounded-lg border border-[var(--color-border)] bg-white px-2 font-normal"
                        >
                          {outcomes.map((outcome) => (
                            <option key={outcome} value={outcome}>
                              {statusLabels[outcome]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-[15px] font-bold">
                        Note
                        <input
                          name={`note-${document.id}`}
                          defaultValue={document.verificationNote ?? ""}
                          maxLength={500}
                          placeholder="Optional observation"
                          className="mt-1 min-h-10 w-full rounded-lg border border-[var(--color-border)] px-3 font-normal"
                        />
                      </label>
                    </div>
                  ))
                ) : (
                  <Empty>
                    No vehicle documents are available in the connected records.
                  </Empty>
                )}
              </div>
            </fieldset>
          </form>
          <VehicleHistory
            key={vehicle.id}
            vehicle={vehicle}
            actions={
              <>
                {vehicle.documents.length > 0 && (
                  <button
                    form="vehicle-verification"
                    disabled={submitting}
                    className="min-h-11 rounded-lg border border-[var(--color-wine-900)] px-4 font-bold text-[var(--color-wine-900)] disabled:opacity-50"
                  >
                    {submitting ? "Saving…" : "Save verification"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSection("Issue challan")}
                  className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white"
                >
                  Issue e-challan for this vehicle
                </button>
              </>
            }
            historyAction={
              <button
                type="button"
                aria-expanded={unpaidVisible}
                aria-controls="vehicle-unpaid-challans"
                onClick={() => void showUnpaidChallans()}
                className="min-h-11 rounded-lg border border-teal-700 px-4 text-[15px] font-bold text-teal-900 hover:bg-teal-50"
              >
                {unpaidVisible ? "Hide unpaid challans" : "See unpaid challans"}
              </button>
            }
          />
          {section === "Vehicle details" && unpaidVisible && (
            <section id="vehicle-unpaid-challans" aria-busy={unpaidLoading}>
              <h3 className="mb-3 text-lg font-bold">
                Unpaid challans · {vehicle.registration}
              </h3>
              {unpaidLoading ? (
                <p role="status">Loading unpaid challans…</p>
              ) : unpaidError ? (
                <div role="alert">
                  <p>{unpaidError}</p>
                  <button
                    type="button"
                    onClick={() => void loadUnpaidChallans()}
                    className="min-h-11 font-bold underline"
                  >
                    Retry
                  </button>
                </div>
              ) : unpaidEntries.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {unpaidEntries.map((entry) => (
                    <article
                      key={entry.id}
                      className="rounded-xl border border-teal-100 bg-white p-4"
                    >
                      <strong className="block">{entry.number}</strong>
                      <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                        {new Date(entry.issuedAt).toLocaleDateString("en-IN")} ·{" "}
                        {entry.location}
                      </p>
                      <p className="mt-2 text-[15px]">
                        {entry.violations.length
                          ? entry.violations.join(" · ")
                          : "Violation details unavailable"}
                      </p>
                      <p className="mt-2 text-[15px] font-bold">
                        ₹{Number(entry.total).toFixed(2)}
                      </p>
                      <div className="mt-3">
                        <Status value={entry.paymentStatus} />
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <Empty>No unpaid challans were found for this vehicle.</Empty>
              )}
            </section>
          )}
        </div>
      ) : (
        <Empty>
          Search a registration number to review vehicle details, documents, and
          pending challans.
        </Empty>
      )}
    </Panel>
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
              <MetricCard key={metric.label} {...metric} />
            ))}
          </div>
          <div className="mt-8 grid gap-6 2xl:grid-cols-[1.3fr_.7fr]">
            <Panel title="Recent Enforcement Records">
              {overview?.recent.length ? (
                <ChallanTable records={overview.recent} />
              ) : (
                <Empty>No challans have been issued yet.</Empty>
              )}
            </Panel>
            <Panel title="Field actions">
              <div className="grid gap-3">
                <button
                  onClick={() => setSection("Vehicle details")}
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
      {section === "Vehicle details" && (
        <div className="grid gap-6">
          {vehicleSearch}
          {vehicleRecord}
        </div>
      )}
      {section === "Issue challan" && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid min-w-0 gap-6">
            {vehicleSearch}
            <Panel title="Issue e-challan">
              <form onSubmit={issueChallan} className="grid gap-6">
                <fieldset>
                  <legend className="font-bold text-[var(--color-wine-900)]">
                    Violations
                  </legend>
                  <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                    Select every applicable violation. The configured fine is
                    captured as an immutable snapshot.
                  </p>
                  <label
                    className="mt-4 block text-[15px] font-bold"
                    htmlFor="violation-search"
                  >
                    Search violations
                    <input
                      id="violation-search"
                      value={violationQuery}
                      onChange={(event) =>
                        setViolationQuery(event.target.value)
                      }
                      placeholder="Search by name, code or description"
                      className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] px-3 font-normal"
                    />
                  </label>
                  <p role="status" className="mt-2 text-[15px]">
                    {matchingViolations.length} matching violations ·{" "}
                    {selectedViolationIds.length} selected
                  </p>
                  {!matchingViolations.length && (
                    <Empty>
                      No violations match your search. Try another name or code.
                    </Empty>
                  )}
                  <div className="mt-3 grid max-h-80 gap-2 overflow-y-auto">
                    {matchingViolations.map((item) => (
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
                          <small className="mt-0.5 block text-[15px] text-[var(--color-muted)]">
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
                        className="flex items-center justify-between rounded-lg bg-[var(--color-cream-50)] px-3 py-2 text-[15px]"
                      >
                        <button
                          type="button"
                          onClick={() => setPreview(file)}
                          aria-label={`Preview ${file.name}`}
                          className="min-h-11 min-w-0 truncate text-left font-bold underline"
                        >
                          {file.name}
                        </button>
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
          </div>
          <Panel
            title="Issue review"
            className="h-fit border-emerald-200 !bg-[linear-gradient(145deg,#ecfdf5_0%,#d1fae5_100%)] xl:sticky xl:top-8"
          >
            <dl className="grid gap-4">
              <div>
                <dt className="text-[15px] font-bold uppercase tracking-[.1em] text-[var(--color-muted)]">
                  Vehicle
                </dt>
                <dd className="mt-1 font-bold text-[var(--color-wine-900)]">
                  {vehicle?.registration ?? "Not selected"}
                </dd>
              </div>
              <div>
                <dt className="text-[15px] font-bold uppercase tracking-[.1em] text-[var(--color-muted)]">
                  Selected violations
                </dt>
                <dd className="mt-1 text-[15px]">
                  {selectedViolations.length
                    ? selectedViolations.map((item) => item.name).join(", ")
                    : "None selected"}
                </dd>
              </div>
              <div className="border-t border-[var(--color-border)] pt-4">
                <dt className="text-[15px] font-bold uppercase tracking-[.1em] text-[var(--color-muted)]">
                  Total fine
                </dt>
                <dd className="mt-1 text-3xl font-bold tabular-nums text-[var(--color-wine-900)]">
                  ₹{total.toFixed(2)}
                </dd>
              </div>
            </dl>
            <p className="mt-6 text-[15px] leading-5 text-[var(--color-muted)]">
              Issuing saves the challan, its fine snapshots and any evidence,
              writes an audit record, and notifies the linked vehicle owner.
            </p>
          </Panel>
        </div>
      )}
      {section === "Issued challans" && (
        <Panel title="Issued challans">
          <IssuedRecords records={issued} />
        </Panel>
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
          Field operations
        </p>
        <nav
          aria-label="Officer sections"
          className="mt-4 flex gap-1 overflow-x-auto pb-1 lg:mt-0 lg:grid lg:overflow-visible"
        >
          {sections.map((item) => (
            <button
              key={item}
              onClick={() => setSection(item)}
              className={`min-h-11 shrink-0 rounded-lg px-3 text-left text-[15px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${section === item ? "bg-white/15 text-white" : "text-[var(--color-cream-100)] hover:bg-white/10"}`}
            >
              {item}
            </button>
          ))}
        </nav>
        <div className="mt-4 flex items-center gap-2 border-t border-white/15 pt-4 lg:mt-auto">
          <div className="grid size-8 place-items-center rounded-full bg-[var(--color-cream-100)] text-[15px] font-bold text-[var(--color-wine-900)]">
            {overview?.officer.name
              .split(" ")
              .map((part) => part[0])
              .slice(0, 2)
              .join("") ?? "PO"}
          </div>
          <div className="min-w-0">
            <strong className="block text-[15px]">
              {overview?.officer.name ?? "Police Officer"}
            </strong>
            <span className="text-[15px] text-[var(--color-cream-100)]">
              {overview?.officer.area ?? "Authorised area"}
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
        <header className="mb-7">
          <p className="text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-rose-700)]">
            Field operations
          </p>
          <h1 className="mt-2 font-serif text-[34px] font-semibold tracking-tight text-[var(--color-wine-950)] sm:text-[38px]">
            {section}
          </h1>
          <p className="mt-1 text-[16px] text-[var(--color-muted)]">
            {sectionDescriptions[section]}
          </p>
        </header>
        <section>{content}</section>
        {preview && (
          <EvidencePreview
            file={preview}
            onClose={() => setPreview(undefined)}
          />
        )}
        {documentPreview && (
          <OfficerDocumentPreview
            {...documentPreview}
            onClose={() => setDocumentPreview(undefined)}
          />
        )}
      </main>
    </div>
  );
}

function ChallanTable({ records }: { records: Challan[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-teal-100 bg-white">
      <table className="min-w-[690px] text-left text-[15px] 2xl:min-w-full">
        <thead className="border-b border-teal-200 bg-[linear-gradient(110deg,#e0f2fe,#ccfbf1)] text-[15px] text-teal-950">
          <tr>
            <th scope="col" className="px-4 py-4 font-bold">
              Challan
            </th>
            <th scope="col" className="px-4 py-4 font-bold">
              Vehicle & violations
            </th>
            <th scope="col" className="px-4 py-4 font-bold">
              Issued
            </th>
            <th scope="col" className="px-4 py-4 font-bold">
              Fine
            </th>
            <th scope="col" className="px-4 py-4 font-bold">
              Payment
            </th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr
              key={record.id}
              className="border-b border-teal-100 transition last:border-0 even:bg-teal-50/40 hover:bg-sky-50"
            >
              <td className="px-4 py-5 font-bold text-[var(--color-wine-900)]">
                {record.number}
              </td>
              <td className="px-4 py-5">
                <strong className="block tracking-[.03em]">
                  {record.registration}
                </strong>
                <span className="text-[15px] text-[var(--color-muted)]">
                  {record.violations.join(", ")}
                </span>
              </td>
              <td className="px-4 py-5 whitespace-nowrap text-[15px] text-[var(--color-muted)]">
                {new Date(record.issuedAt).toLocaleDateString("en-IN")}
              </td>
              <td className="px-4 py-5 font-bold tabular-nums">
                ₹{Number(record.total).toFixed(2)}
              </td>
              <td className="px-4 py-5">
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

function EvidencePreview({
  file,
  onClose,
}: {
  file: FileData;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    const bytes = Uint8Array.from(atob(file.data), (character) =>
      character.charCodeAt(0),
    );
    const objectUrl = URL.createObjectURL(
      new Blob([bytes], { type: file.type }),
    );
    setUrl(objectUrl);
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);
  return (
    <dialog
      ref={dialogRef}
      onCancel={onClose}
      aria-labelledby="evidence-preview-title"
      className="m-auto max-h-[90dvh] w-[min(900px,calc(100%-32px))] overflow-auto rounded-2xl bg-white p-5 shadow-xl backdrop:bg-black/60"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2
          id="evidence-preview-title"
          className="min-w-0 break-words text-lg font-bold"
        >
          {file.name}
        </h2>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="min-h-11 shrink-0 rounded-lg border px-4 text-[15px] font-bold"
        >
          Close preview
        </button>
      </div>
      {url &&
        (file.type.startsWith("image/") ? (
          <img
            src={url}
            alt={`Evidence: ${file.name}`}
            className="mx-auto max-h-[70dvh] max-w-full object-contain"
          />
        ) : file.type === "application/pdf" ? (
          <object
            data={url}
            type="application/pdf"
            aria-label={`Evidence: ${file.name}`}
            className="h-[65dvh] w-full"
          >
            <a href={url} download={file.name}>
              Download PDF to view evidence
            </a>
          </object>
        ) : (
          <p>Preview is unavailable for this file type.</p>
        ))}
    </dialog>
  );
}

function IssuedRecords({ records }: { records: Challan[] }) {
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [through, setThrough] = useState("");
  const [status, setStatus] = useState("");
  const normalise = (value: string) =>
    value.replace(/[\s-]/g, "").toLowerCase();
  const filtered = records.filter((record) => {
    const date = new Date(record.issuedAt).toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });
    return (
      [record.number, record.registration].some((value) =>
        normalise(value).includes(normalise(query)),
      ) &&
      (!from || date >= from) &&
      (!through || date <= through) &&
      (!status || record.paymentStatus === status)
    );
  });
  const inputClass =
    "mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[15px] font-normal focus:outline-none focus:ring-2 focus:ring-teal-600";
  return (
    <>
      <div className="mb-4 grid gap-4 text-[15px] sm:grid-cols-2 2xl:grid-cols-[minmax(240px,1fr)_auto_auto_auto]">
        <label className="font-bold">
          Search records
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Vehicle or challan number"
            className={inputClass}
          />
        </label>
        <label className="font-bold">
          Issued from
          <input
            type="date"
            onClick={openDatePickerOnClick}
            value={from}
            max={through || undefined}
            onChange={(event) => setFrom(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className="font-bold">
          Issued through
          <input
            type="date"
            onClick={openDatePickerOnClick}
            value={through}
            min={from || undefined}
            onChange={(event) => setThrough(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className="font-bold">
          Payment status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className={inputClass}
          >
            <option value="">All statuses</option>
            {["paid", "unpaid", "awaiting_confirmation"].map((value) => (
              <option key={value} value={value}>
                {statusLabels[value]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-[15px]">
        <p role="status">
          {filtered.length} of {records.length} records
        </p>
        <button
          type="button"
          onClick={() => {
            setQuery("");
            setFrom("");
            setThrough("");
            setStatus("");
          }}
          className="min-h-11 font-bold text-teal-900 underline focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          Clear filters
        </button>
      </div>
      {filtered.length ? (
        <ChallanTable records={filtered} />
      ) : (
        <Empty>
          {records.length
            ? "No records match your search and filters."
            : "You have not issued any challans yet."}
        </Empty>
      )}
    </>
  );
}

type HistoryEntry = {
  id: string;
  number: string;
  code: string;
  name: string;
  description: string;
  issuedAt: string;
  location: string;
  paymentStatus: string;
  amount: string;
};
function VehicleHistory({
  vehicle,
  actions,
  historyAction,
}: {
  vehicle: Vehicle;
  actions: React.ReactNode;
  historyAction: React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function load() {
    setVisible(true);
    setLoading(true);
    setError("");
    try {
      setEntries(
        await api<HistoryEntry[]>(`/officer/vehicles/${vehicle.id}/history`),
      );
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Vehicle history could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <div>
      <div className="flex flex-wrap justify-end gap-3">
        <div className="flex flex-wrap justify-end gap-3">{actions}</div>
        <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
          {historyAction}
          <button
            type="button"
            aria-expanded={visible}
            aria-controls="vehicle-history"
            onClick={() => (visible ? setVisible(false) : void load())}
            className="min-h-11 rounded-lg border border-teal-700 px-4 text-[15px] font-bold text-teal-900 hover:bg-teal-50 focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            {visible ? "Hide violation history" : "See violation history"}
          </button>
        </div>
      </div>
      {visible && (
        <section id="vehicle-history" className="mt-5" aria-busy={loading}>
          <h3 className="mb-3 text-lg font-bold">
            Violation history · {vehicle.registration}
          </h3>
          {loading ? (
            <p role="status">Loading violation history…</p>
          ) : error ? (
            <div role="alert">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => void load()}
                className="min-h-11 font-bold underline"
              >
                Retry history
              </button>
            </div>
          ) : entries.length ? (
            <div className="grid gap-3">
              {entries.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-xl border border-teal-100 bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h4 className="text-[16px] font-bold">
                      {entry.name} · {entry.code}
                    </h4>
                    <Status value={entry.paymentStatus} />
                  </div>
                  <p className="mt-2 text-[15px] text-[var(--color-muted)]">
                    {entry.description}
                  </p>
                  <dl className="mt-3 grid gap-3 text-[15px] sm:grid-cols-2">
                    <div>
                      <dt className="font-bold">Violation date</dt>
                      <dd>
                        {new Date(entry.issuedAt).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-bold">Location</dt>
                      <dd>{entry.location}</dd>
                    </div>
                    <div>
                      <dt className="font-bold">Challan number</dt>
                      <dd>{entry.number}</dd>
                    </div>
                    <div>
                      <dt className="font-bold">Fine</dt>
                      <dd>₹{Number(entry.amount).toFixed(2)}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          ) : (
            <Empty>No past violations were found for this vehicle.</Empty>
          )}
        </section>
      )}
    </div>
  );
}
