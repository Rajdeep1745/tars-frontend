"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { api, ApiError, API_URL } from "@/lib/api";
import { openDatePickerOnClick } from "@/lib/date-picker";
import { useAlert } from "@/components/alert-provider";

type DocumentType =
  | "driving_licence"
  | "pollution_certificate"
  | "registration_certificate"
  | "insurance"
  | "other";
type OwnerDocument = {
  id: string;
  type: DocumentType;
  customName: string | null;
  number: string;
  validUntil: string;
  fileName: string;
  mimeType: string;
  updatedAt: string;
  verificationOutcome: string | null;
  verificationNote: string | null;
  verifiedAt: string | null;
};
type UploadFile = { name: string; type: string; size: number; data: string };

const typeLabels: Record<DocumentType, string> = {
  driving_licence: "Driving licence",
  pollution_certificate: "Pollution certificate",
  registration_certificate: "RTO registration",
  insurance: "Insurance",
  other: "Other",
};
const types = Object.keys(typeLabels) as DocumentType[];

function dateValue(value: string) {
  return value.slice(0, 10);
}

function isExpired(value: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${dateValue(value)}T00:00:00`) < today;
}

function isFlagged(outcome: string | null) {
  return ["issue_found", "not_available"].includes(outcome ?? "");
}

async function readFile(file: File): Promise<UploadFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("The file could not be read."));
    reader.onload = () =>
      resolve({
        name: file.name,
        type: file.type,
        size: file.size,
        data: String(reader.result).split(",")[1] ?? "",
      });
    reader.readAsDataURL(file);
  });
}

export function OwnerDocuments({
  vehicleId,
  registration,
}: {
  vehicleId: string;
  registration?: string;
}) {
  const { showAlert } = useAlert();
  const [documents, setDocuments] = useState<OwnerDocument[]>([]);
  const [ownerLicence, setOwnerLicence] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<OwnerDocument | null>(null);
  const [type, setType] = useState<DocumentType>("driving_licence");
  const [customName, setCustomName] = useState("");
  const [number, setNumber] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previewDialogRef = useRef<HTMLDialogElement>(null);
  const previewRequest = useRef<AbortController | null>(null);
  const [preview, setPreview] = useState<OwnerDocument | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modalOpen && !dialog.open) dialog.showModal();
    if (!modalOpen && dialog.open) dialog.close();
  }, [modalOpen]);

  useEffect(() => {
    const dialog = previewDialogRef.current;
    if (!dialog) return;
    if (preview && !dialog.open) dialog.showModal();
    if (!preview && dialog.open) dialog.close();
  }, [preview]);

  function closePreview() {
    previewRequest.current?.abort();
    previewRequest.current = null;
    setPreview(null);
    setPreviewUrl((url) => {
      if (url) URL.revokeObjectURL(url);
      return "";
    });
    setPreviewError("");
  }

  async function openPreview(item: OwnerDocument) {
    const request = new AbortController();
    previewRequest.current = request;
    setPreview(item);
    setPreviewLoading(true);
    setPreviewError("");
    try {
      const response = await fetch(
        `${API_URL}/vehicles/${vehicleId}/documents/${item.id}/file`,
        { credentials: "include", signal: request.signal },
      );
      if (!response.ok)
        throw new Error("Document preview could not be loaded.");
      const url = URL.createObjectURL(await response.blob());
      if (request.signal.aborted) URL.revokeObjectURL(url);
      else setPreviewUrl(url);
    } catch {
      if (!request.signal.aborted)
        setPreviewError(
          "Document preview could not be loaded. Please try again.",
        );
    } finally {
      if (!request.signal.aborted) setPreviewLoading(false);
      if (previewRequest.current === request) previewRequest.current = null;
    }
  }

  async function loadDocuments() {
    setLoading(true);
    setLoadError("");
    try {
      const [items, owner] = await Promise.all([
        api<OwnerDocument[]>(`/vehicles/${vehicleId}/documents`),
        api<{ licenceNumber: string }>("/profile"),
      ]);
      setDocuments(items);
      setOwnerLicence(owner.licenceNumber);
      setType(
        types.find(
          (choice) =>
            choice === "other" || !items.some((item) => item.type === choice),
        ) ?? "other",
      );
    } catch (cause) {
      setLoadError(
        cause instanceof ApiError
          ? cause.message
          : "Documents could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    setModalOpen(false);
    void loadDocuments();
  }, [vehicleId]);

  function resetForm() {
    setEditing(null);
    setType(availableTypes[0] ?? "other");
    setCustomName("");
    setNumber(availableTypes[0] === "driving_licence" ? ownerLicence : "");
    setValidUntil("");
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
    setError("");
  }
  function edit(item: OwnerDocument) {
    setEditing(item);
    setType(item.type);
    setCustomName(item.customName ?? "");
    setNumber(item.type === "driving_licence" ? ownerLicence : item.number);
    setValidUntil(dateValue(item.validUntil));
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
    setError("");
    setModalOpen(true);
  }
  function closeModal() {
    setModalOpen(false);
    resetForm();
  }
  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    if (
      selected &&
      (!["application/pdf", "image/png", "image/jpeg"].includes(
        selected.type,
      ) ||
        selected.size === 0 ||
        selected.size > 5 * 1024 * 1024)
    ) {
      setError("Choose a PDF, PNG, or JPEG file no larger than 5 MB.");
      event.target.value = "";
      setFile(null);
      return;
    }
    setFile(selected);
    setError("");
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file && !editing) {
      setError("Choose a document photo or PDF.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        type,
        customName: type === "other" ? customName.trim() : undefined,
        number: type === "driving_licence" ? ownerLicence : number.trim(),
        validUntil,
        file: file ? await readFile(file) : undefined,
      };
      await api(
        `/vehicles/${vehicleId}/documents${editing ? `/${editing.id}` : ""}`,
        {
          method: editing ? "PUT" : "POST",
          body: JSON.stringify(payload),
        },
      );
      showAlert(
        "success",
        editing ? "Document updated." : "Document uploaded.",
      );
      closeModal();
      await loadDocuments();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Document could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }
  const availableTypes = types.filter(
    (choice) =>
      choice === "other" || !documents.some((item) => item.type === choice),
  );

  return (
    <div className="grid max-w-6xl gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-2xl text-[16px] text-[var(--color-muted)]">
          Upload and manage documents for {registration ?? "this vehicle"}. Your
          driving licence is shared across your linked vehicles.
        </p>
        <button
          type="button"
          disabled={loading || Boolean(loadError)}
          onClick={() => {
            resetForm();
            setModalOpen(true);
          }}
          className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-5 text-[15px] font-bold text-white transition hover:bg-[var(--color-wine-950)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-50"
        >
          Upload document
        </button>
      </div>
      <section aria-labelledby="uploaded-documents-heading">
        <h2
          id="uploaded-documents-heading"
          className="text-xl font-bold text-[var(--color-wine-900)]"
        >
          Uploaded documents
        </h2>
        {loading ? (
          <p role="status" className="mt-4">
            Loading documents…
          </p>
        ) : loadError ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-[15px] text-red-900"
          >
            <p>{loadError}</p>
            <button
              type="button"
              onClick={() => void loadDocuments()}
              className="mt-2 min-h-11 font-bold underline"
            >
              Retry loading documents
            </button>
          </div>
        ) : documents.length ? (
          <div className="mt-4 grid gap-3">
            {documents.map((item) => (
              <article
                key={item.id}
                className="flex flex-col gap-4 rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-[0_10px_24px_#0b2d3f0d] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-start gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-[var(--color-wine-900)]">
                        {item.type === "other"
                          ? item.customName
                          : typeLabels[item.type]}
                      </h3>
                      <p className="mt-1 text-[15px]">{item.number}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {isFlagged(item.verificationOutcome) && (
                        <span className="rounded-full bg-red-50 px-3 py-1 text-[15px] font-bold text-red-800">
                          Flagged by officer
                        </span>
                      )}
                      {isExpired(item.validUntil) && (
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-[15px] font-bold text-amber-900">
                          Expired
                        </span>
                      )}
                      {!isFlagged(item.verificationOutcome) &&
                        !isExpired(item.validUntil) && (
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-[15px] font-bold text-emerald-800">
                            Current
                          </span>
                        )}
                    </div>
                  </div>
                  <p className="mt-3 text-[15px] text-[var(--color-muted)]">
                    Expires{" "}
                    {new Date(item.validUntil).toLocaleDateString("en-IN")}
                  </p>
                  {item.verificationNote && (
                    <p className="mt-2 rounded-lg bg-red-50 p-3 text-[15px] text-red-900">
                      Officer note: {item.verificationNote}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap gap-3 lg:justify-end">
                  <button
                    type="button"
                    onClick={() => void openPreview(item)}
                    className="inline-flex min-h-11 items-center rounded-lg border border-teal-700 px-4 text-[15px] font-bold text-teal-900 transition hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => edit(item)}
                    className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 text-[15px] font-bold text-white transition hover:bg-[var(--color-wine-950)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    Update document
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-[var(--color-border)] bg-white p-5 text-[15px]">
            No documents uploaded yet.
          </p>
        )}
      </section>
      <dialog
        ref={dialogRef}
        onCancel={(event) => {
          if (saving) event.preventDefault();
          else closeModal();
        }}
        aria-labelledby="document-modal-title"
        className="m-auto max-h-[90dvh] w-[min(680px,calc(100%-32px))] overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-white p-5 text-[var(--color-ink)] shadow-2xl backdrop:bg-black/60 sm:p-6"
      >
        <div>
          <h2
            id="document-modal-title"
            className="text-xl font-bold text-[var(--color-wine-900)]"
          >
            {editing
              ? `Update ${editing.type === "other" ? editing.customName : typeLabels[editing.type]}`
              : "Upload a document"}
          </h2>
        </div>
        <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-[15px] font-bold">
            Document type
            <select
              autoFocus
              value={type}
              disabled={Boolean(editing)}
              onChange={(event) => {
                const nextType = event.target.value as DocumentType;
                setType(nextType);
                setNumber(nextType === "driving_licence" ? ownerLicence : "");
              }}
              className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              {(editing ? [editing.type] : availableTypes).map((choice) => (
                <option key={choice} value={choice}>
                  {typeLabels[choice]}
                </option>
              ))}
            </select>
          </label>
          {type === "other" && (
            <label className="text-[15px] font-bold">
              Document name
              <input
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
                required
                maxLength={80}
                className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
              />
            </label>
          )}
          <label className="text-[15px] font-bold">
            Document number
            <input
              value={number}
              onChange={(event) => setNumber(event.target.value)}
              readOnly={type === "driving_licence"}
              required
              maxLength={100}
              className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
            />
          </label>
          <label className="text-[15px] font-bold">
            Expiration date
            <input
              type="date"
              value={validUntil}
              onClick={openDatePickerOnClick}
              onChange={(event) => setValidUntil(event.target.value)}
              required
              className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
            />
          </label>
          <label className="text-[15px] font-bold sm:col-span-2">
            Photo or PDF{" "}
            {editing && (
              <span className="font-normal">
                (leave empty to keep the current file)
              </span>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,image/png,image/jpeg"
              onChange={selectFile}
              required={!editing}
              className="mt-1 block min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white p-2 text-[15px] file:mr-3 file:rounded file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:font-bold file:text-teal-900"
            />
          </label>
          {error && (
            <p role="alert" className="text-[15px] text-red-800 sm:col-span-2">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button
              disabled={
                saving ||
                loading ||
                Boolean(loadError) ||
                (!editing && !availableTypes.length)
              }
              className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-5 font-bold text-white disabled:opacity-50"
            >
              {saving
                ? "Saving…"
                : editing
                  ? "Save changes"
                  : "Upload document"}
            </button>
            <button
              type="button"
              onClick={closeModal}
              disabled={saving}
              className="min-h-11 rounded-lg border border-teal-700 px-5 font-bold text-teal-900"
            >
              Cancel
            </button>
          </div>
        </form>
      </dialog>
      <dialog
        ref={previewDialogRef}
        onCancel={closePreview}
        aria-labelledby="document-preview-title"
        className="m-auto max-h-[90dvh] w-[min(850px,calc(100%-32px))] overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-white p-5 text-[var(--color-ink)] shadow-2xl backdrop:bg-black/60 sm:p-6"
      >
        <h2
          id="document-preview-title"
          className="text-xl font-bold text-[var(--color-wine-900)]"
        >
          {preview?.fileName ?? "Document preview"}
        </h2>
        {previewLoading ? (
          <p role="status" className="mt-5 text-[15px]">
            Loading preview…
          </p>
        ) : previewError ? (
          <p role="alert" className="mt-5 text-[15px] text-red-800">
            {previewError}
          </p>
        ) : previewUrl && preview ? (
          preview.mimeType === "application/pdf" ? (
            <object
              data={previewUrl}
              type="application/pdf"
              aria-label={`Preview of ${preview.fileName}`}
              className="mt-5 h-[65dvh] w-full rounded-lg border border-[var(--color-border)]"
            >
              <p className="p-4 text-[15px]">
                PDF preview is unavailable in this browser. Use Download below.
              </p>
            </object>
          ) : (
            <img
              src={previewUrl}
              alt={`Preview of ${preview.fileName}`}
              className="mt-5 max-h-[65dvh] w-full rounded-lg border border-[var(--color-border)] object-contain"
            />
          )
        ) : null}
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={closePreview}
            className="min-h-11 rounded-lg border border-teal-700 px-5 text-[15px] font-bold text-teal-900"
          >
            Close preview
          </button>
          {previewUrl && preview && (
            <a
              href={previewUrl}
              download={preview.fileName}
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--color-wine-900)] px-5 text-[15px] font-bold text-white"
            >
              Download
            </a>
          )}
        </div>
      </dialog>
    </div>
  );
}
