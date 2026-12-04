"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { openDatePickerOnClick } from "@/lib/date-picker";

type DocumentType =
  "pollution_certificate" | "registration_certificate" | "insurance" | "other";
type DraftDocument = {
  key: number;
  type: DocumentType;
  customName: string;
  number: string;
  validUntil: string;
  file: File | null;
};

const documentLabels: Record<DocumentType, string> = {
  pollution_certificate: "Pollution certificate",
  registration_certificate: "RTO registration",
  insurance: "Insurance",
  other: "Other",
};

async function encodeFile(file: File) {
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("The document could not be read."));
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(file);
  });
  return { name: file.name, type: file.type, size: file.size, data };
}

export function OwnerAddVehicle({
  onCreated,
}: {
  onCreated: () => Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [registration, setRegistration] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [documents, setDocuments] = useState<DraftDocument[]>([]);
  const [nextKey, setNextKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function close() {
    setOpen(false);
    setError("");
  }

  function updateDocument(key: number, patch: Partial<DraftDocument>) {
    setDocuments((current) =>
      current.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const invalidFile = documents.some(
      (item) =>
        !item.file ||
        !["application/pdf", "image/png", "image/jpeg"].includes(
          item.file.type,
        ) ||
        item.file.size === 0 ||
        item.file.size > 5 * 1024 * 1024,
    );
    if (invalidFile) {
      setError("Each document needs a PDF, PNG, or JPEG file up to 5 MB.");
      return;
    }
    if (
      documents.reduce((sum, item) => sum + (item.file?.size ?? 0), 0) >
      17 * 1024 * 1024
    ) {
      setError("Upload up to 17 MB of documents with a new vehicle.");
      return;
    }
    setSaving(true);
    try {
      await api("/vehicles", {
        method: "POST",
        body: JSON.stringify({
          registration: registration.trim(),
          make: make.trim(),
          model: model.trim(),
          documents: await Promise.all(
            documents.map(async (item) => ({
              type: item.type,
              customName:
                item.type === "other" ? item.customName.trim() : undefined,
              number: item.number.trim(),
              validUntil: item.validUntil,
              file: await encodeFile(item.file!),
            })),
          ),
        }),
      });
      setRegistration("");
      setMake("");
      setModel("");
      setDocuments([]);
      close();
      await onCreated();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Vehicle could not be added.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-5 text-[15px] font-bold text-white hover:bg-[var(--color-wine-950)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
      >
        Add vehicle
      </button>
      <dialog
        ref={dialogRef}
        onCancel={(event) => {
          if (saving) event.preventDefault();
          else close();
        }}
        aria-labelledby="add-vehicle-title"
        className="m-auto max-h-[90dvh] w-[min(720px,calc(100%-32px))] overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-white p-5 text-[var(--color-ink)] shadow-2xl backdrop:bg-black/60 sm:p-6"
      >
        <h2
          id="add-vehicle-title"
          className="text-xl font-bold text-[var(--color-wine-900)]"
        >
          Add vehicle
        </h2>
        <p className="mt-2 text-[15px] text-[var(--color-muted)]">
          Your uploaded driving licence will also appear on this vehicle. Other
          documents are optional.
        </p>
        <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-[15px] font-bold sm:col-span-2">
            Registration number
            <input
              required
              maxLength={20}
              value={registration}
              onChange={(event) => setRegistration(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
            />
          </label>
          <label className="text-[15px] font-bold">
            Make
            <input
              required
              maxLength={80}
              value={make}
              onChange={(event) => setMake(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
            />
          </label>
          <label className="text-[15px] font-bold">
            Model
            <input
              required
              maxLength={80}
              value={model}
              onChange={(event) => setModel(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
            />
          </label>
          <div className="sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold">Optional documents</h3>
              <button
                type="button"
                onClick={() => {
                  setDocuments((current) => [
                    ...current,
                    {
                      key: nextKey,
                      type: "pollution_certificate",
                      customName: "",
                      number: "",
                      validUntil: "",
                      file: null,
                    },
                  ]);
                  setNextKey((value) => value + 1);
                }}
                className="min-h-11 rounded-lg border border-teal-700 px-4 text-[15px] font-bold text-teal-900 hover:bg-teal-50"
              >
                Add document
              </button>
            </div>
            {documents.map((item, index) => (
              <fieldset
                key={item.key}
                className="mt-3 grid gap-3 rounded-xl border border-[var(--color-border)] p-4 sm:grid-cols-2"
              >
                <legend className="px-1 text-[15px] font-bold">
                  Document {index + 1}
                </legend>
                <label className="text-[15px] font-bold">
                  Type
                  <select
                    value={item.type}
                    onChange={(event) =>
                      updateDocument(item.key, {
                        type: event.target.value as DocumentType,
                      })
                    }
                    className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
                  >
                    {Object.entries(documentLabels).map(([value, name]) => (
                      <option value={value} key={value}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                {item.type === "other" && (
                  <label className="text-[15px] font-bold">
                    Document name
                    <input
                      required
                      maxLength={80}
                      value={item.customName}
                      onChange={(event) =>
                        updateDocument(item.key, {
                          customName: event.target.value,
                        })
                      }
                      className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
                    />
                  </label>
                )}
                <label className="text-[15px] font-bold">
                  Document number
                  <input
                    required
                    maxLength={100}
                    value={item.number}
                    onChange={(event) =>
                      updateDocument(item.key, { number: event.target.value })
                    }
                    className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
                  />
                </label>
                <label className="text-[15px] font-bold">
                  Expiration date
                  <input
                    required
                    type="date"
                    value={item.validUntil}
                    onClick={openDatePickerOnClick}
                    onChange={(event) =>
                      updateDocument(item.key, {
                        validUntil: event.target.value,
                      })
                    }
                    className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
                  />
                </label>
                <label className="text-[15px] font-bold sm:col-span-2">
                  Photo or PDF
                  <input
                    required
                    type="file"
                    accept="application/pdf,image/png,image/jpeg"
                    onChange={(event) =>
                      updateDocument(item.key, {
                        file: event.target.files?.[0] ?? null,
                      })
                    }
                    className="mt-1 block min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white p-2 text-[15px]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setDocuments((current) =>
                      current.filter((document) => document.key !== item.key),
                    )
                  }
                  className="min-h-11 justify-self-start rounded-lg border border-red-700 px-4 text-[15px] font-bold text-red-800"
                >
                  Remove document
                </button>
              </fieldset>
            ))}
          </div>
          {error && (
            <p role="alert" className="text-[15px] text-red-800 sm:col-span-2">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3 sm:col-span-2">
            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="min-h-11 rounded-lg border border-teal-700 px-5 text-[15px] font-bold text-teal-900"
            >
              Cancel
            </button>
            <button
              disabled={saving}
              className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-5 text-[15px] font-bold text-white disabled:opacity-50"
            >
              {saving ? "Adding vehicle…" : "Add vehicle"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
