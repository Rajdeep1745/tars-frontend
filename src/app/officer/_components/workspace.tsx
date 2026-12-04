"use client";
import { NotificationBell } from "@/components/notifications";
import { useWorkspaceData } from "@/components/workspace-data";

import { useAlert } from "@/components/alert-provider";
import { OfficerDocumentPreview } from "@/features/officer/officer-document-preview";
import { api, ApiError } from "@/lib/api";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type Section =
  | "Overview"
  | "Vehicle details"
  | "Issue challan"
  | "Issued challans"
  | "Notifications";
export type Vehicle = {
  id: string;
  registration: string;
  make: string;
  model: string;
  ownerName?: string;
  ownerMobile?: string;
  pendingChallans: number;
  documents: Document[];
};
export type Document = {
  id: string;
  type: string;
  label?: string;
  fileName?: string;
  number?: string;
  validUntil?: string;
  status: string;
  verificationNote?: string;
};
export type Violation = {
  id: string;
  code: string;
  name: string;
  description: string;
  amount: string;
};
export type Challan = {
  id: string;
  number: string;
  issuedAt: string;
  location: string;
  total: string;
  paymentStatus: string;
  registration: string;
  violations: string[];
};
export type UnpaidChallan = Pick<
  Challan,
  | "id"
  | "number"
  | "issuedAt"
  | "location"
  | "total"
  | "paymentStatus"
  | "violations"
>;
export type Overview = {
  officer: { name: string; area: string };
  metrics: { label: string; value: string }[];
  recent: Challan[];
};
export type FileData = {
  name: string;
  type: string;
  size: number;
  data: string;
};

export const sections: Section[] = [
  "Overview",
  "Vehicle details",
  "Issue challan",
  "Issued challans",
];
export const sectionRoutes: Record<Section, string> = {
  Notifications: "/officer/notifications",
  Overview: "/officer/overview",
  "Vehicle details": "/officer/vehicle-details",
  "Issue challan": "/officer/issue-challan",
  "Issued challans": "/officer/issued-challans",
};
export const sectionDescriptions: Record<Section, string> = {
  Notifications: "Your assignment and area updates.",
  Overview: "Your area, recent enforcement records, and field actions.",
  "Vehicle details": "Find a vehicle and review its documents and history.",
  "Issue challan": "Record a violation and issue an e-challan.",
  "Issued challans": "Review your issued challans and payment status.",
};
export const outcomes = ["verified", "issue_found", "not_available"] as const;
export const statusLabels: Record<string, string> = {
  available: "Available",
  expired: "Expired",
  verified: "Verified",
  issue_found: "Issue Found",
  not_available: "Not Available",
  paid: "Paid",
  unpaid: "Unpaid",
  awaiting_confirmation: "Awaiting Confirmation",
};

export function Status({ value }: { value: string }) {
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
export function Panel({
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
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-cream-50)] p-5 text-[15px] text-[var(--color-muted)]">
      {children}
    </p>
  );
}

export function useOfficerWorkspace({ section }: { section: Section }) {
  const { snapshot, saveSnapshot } = useWorkspaceData<{
    overview: Overview;
    violations: Violation[];
    issued: Challan[];
  }>("officer");
  const router = useRouter();
  const { showAlert } = useAlert();
  const [overview, setOverview] = useState<Overview | undefined>(
    () => snapshot?.overview ?? undefined,
  );
  const [violations, setViolations] = useState<Violation[]>(
    () => snapshot?.violations ?? [],
  );
  const [issued, setIssued] = useState<Challan[]>(() => snapshot?.issued ?? []);
  const [vehicle, setVehicle] = useState<Vehicle>();
  const [registration, setRegistration] = useState("");
  const [selectedViolationIds, setSelectedViolationIds] = useState<string[]>(
    [],
  );
  const [violationQuery, setViolationQuery] = useState("");
  const [location, setLocation] = useState("");
  const [observations, setObservations] = useState("");
  const [evidence, setEvidence] = useState<FileData[]>([]);
  const [preview, setPreview] = useState<FileData>();
  const [documentPreview, setDocumentPreview] = useState<{
    vehicleId: string;
    documentId: string;
    fileName: string;
  }>();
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
      saveSnapshot({
        overview: dashboard,
        violations: types,
        issued: challans,
      });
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
      router.push(sectionRoutes["Issued challans"]);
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

  function renderShell(children: React.ReactNode) {
    const content =
      loading && !overview ? (
        <div className="grid min-h-64 place-items-center" aria-busy="true">
          <div className="size-8 animate-spin rounded-full border-4 border-[var(--color-border)] border-t-[var(--color-rose-500)]" />
          <span className="sr-only">Loading officer workspace</span>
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
            Field operations
          </p>
          <nav
            aria-label="Officer sections"
            className="mt-4 flex gap-1 overflow-x-auto pb-1 lg:mt-0 lg:grid lg:overflow-visible"
          >
            {sections.map((item) => (
              <Link
                key={item}
                href={sectionRoutes[item]}
                aria-current={section === item ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center rounded-lg px-3 text-left text-[15px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${section === item ? "bg-white/15 text-white" : "text-[var(--color-cream-100)] hover:bg-white/10"}`}
              >
                {item}
              </Link>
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
        <main
          aria-busy={loading}
          className="min-w-0 w-full p-5 sm:p-8 lg:ml-[245px] lg:w-[calc(100%-245px)] lg:p-6 xl:p-8 2xl:p-[44px_55px]"
        >
          {section !== "Notifications" && (
            <header className="relative mb-7 pr-16">
              <NotificationBell
                role="officer"
                className="absolute right-0 top-7"
              />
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
          )}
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
  return {
    renderShell,
    overview,
    router,
    vehicleSearch,
    violations,
    vehicle,
    registration,
    location,
    setDocumentPreview,
    submitting,
    unpaidVisible,
    unpaidEntries,
    unpaidLoading,
    unpaidError,
    total,
    showUnpaidChallans,
    loadUnpaidChallans,
    saveVerification,
    issueChallan,
    violationQuery,
    setViolationQuery,
    matchingViolations,
    selectedViolationIds,
    setSelectedViolationIds,
    setLocation,
    observations,
    setObservations,
    readEvidence,
    evidence,
    setPreview,
    setEvidence,
    isReadyToIssue,
    selectedViolations,
    issued,
  };
}

export function ChallanTable({ records }: { records: Challan[] }) {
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
export function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function EvidencePreview({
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

export type HistoryEntry = {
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
