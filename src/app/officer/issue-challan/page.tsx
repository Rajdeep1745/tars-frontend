"use client";

import {
  Empty,
  Panel,
  useOfficerWorkspace,
} from "@/app/officer/_components/workspace";
export default function Page() {
  const {
    renderShell,
    vehicleSearch,
    issueChallan,
    violationQuery,
    setViolationQuery,
    matchingViolations,
    selectedViolationIds,
    setSelectedViolationIds,
    location,
    setLocation,
    observations,
    setObservations,
    readEvidence,
    evidence,
    setPreview,
    setEvidence,
    isReadyToIssue,
    submitting,
    vehicle,
    registration,
    selectedViolations,
    total,
  } = useOfficerWorkspace({ section: "Issue challan" });
  return renderShell(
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
                  onChange={(event) => setViolationQuery(event.target.value)}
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
                          current.filter((_, itemIndex) => itemIndex !== index),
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
          Issuing saves the challan, its fine snapshots and any evidence, writes
          an audit record, and notifies the linked vehicle owner.
        </p>
      </Panel>
    </div>,
  );
}
