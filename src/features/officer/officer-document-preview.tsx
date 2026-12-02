"use client";

import { useEffect, useRef, useState } from "react";
import { API_URL } from "@/lib/api";

export function OfficerDocumentPreview({
  vehicleId,
  documentId,
  fileName,
  onClose,
}: {
  vehicleId: string;
  documentId: string;
  fileName: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<{ url: string; type: string }>();
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = "";
    dialogRef.current?.showModal();
    async function load() {
      try {
        const response = await fetch(
          `${API_URL}/officer/vehicles/${vehicleId}/documents/${documentId}/file`,
          { credentials: "include", signal: controller.signal },
        );
        if (!response.ok) throw new Error("Document could not be loaded.");
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!controller.signal.aborted)
          setFile({ url: objectUrl, type: blob.type });
      } catch {
        if (!controller.signal.aborted)
          setError("Document preview could not be loaded. Please try again.");
      }
    }
    void load();
    return () => {
      controller.abort();
      dialogRef.current?.close();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [documentId, vehicleId]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={onClose}
      aria-labelledby="officer-document-preview-title"
      className="m-auto max-h-[90dvh] w-[min(850px,calc(100%-32px))] overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-white p-5 text-[var(--color-ink)] shadow-2xl backdrop:bg-black/60 sm:p-6"
    >
      <h2
        id="officer-document-preview-title"
        className="break-words text-xl font-bold text-[var(--color-wine-900)]"
      >
        {fileName}
      </h2>
      {error ? (
        <p role="alert" className="mt-5 text-[15px] text-red-800">
          {error}
        </p>
      ) : !file ? (
        <p role="status" className="mt-5 text-[15px]">
          Loading preview…
        </p>
      ) : file.type === "application/pdf" ? (
        <object
          data={file.url}
          type="application/pdf"
          aria-label={`Preview of ${fileName}`}
          className="mt-5 h-[65dvh] w-full rounded-lg border border-[var(--color-border)]"
        >
          <p className="p-4 text-[15px]">
            PDF preview is unavailable in this browser. Use Download below.
          </p>
        </object>
      ) : file.type.startsWith("image/") ? (
        <img
          src={file.url}
          alt={`Preview of ${fileName}`}
          className="mt-5 max-h-[65dvh] w-full rounded-lg border border-[var(--color-border)] object-contain"
        />
      ) : (
        <p role="status" className="mt-5 text-[15px]">
          Preview is unavailable for this file type.
        </p>
      )}
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 rounded-lg border border-teal-700 px-5 text-[15px] font-bold text-teal-900"
        >
          Close preview
        </button>
        {file && (
          <a
            href={file.url}
            download={fileName}
            className="inline-flex min-h-11 items-center rounded-lg bg-[var(--color-wine-900)] px-5 text-[15px] font-bold text-white"
          >
            Download
          </a>
        )}
      </div>
    </dialog>
  );
}
