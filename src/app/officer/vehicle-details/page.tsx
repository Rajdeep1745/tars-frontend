"use client";
import { api, ApiError } from "@/lib/api";
import { useState } from "react";

import {
  Empty,
  HistoryEntry,
  outcomes,
  Panel,
  sectionRoutes,
  Status,
  statusLabels,
  useOfficerWorkspace,
  Vehicle,
} from "@/app/officer/_components/workspace";
export default function Page() {
  const {
    renderShell,
    vehicleSearch,
    router,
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
  } = useOfficerWorkspace({
    section: "Vehicle details",
  });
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
                  onClick={() => router.push(sectionRoutes["Issue challan"])}
                  className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white"
                >
                  Issue e-challan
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
          {unpaidVisible && (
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
  return renderShell(
    <div className="grid gap-6">
      {vehicleSearch}
      {vehicleRecord}
    </div>,
  );
}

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
