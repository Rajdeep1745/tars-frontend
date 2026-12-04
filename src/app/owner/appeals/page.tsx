"use client";

import {
  Badge,
  date,
  label,
  SimpleList,
  useOwnerWorkspace,
} from "@/app/owner/_components/workspace";
export default function Page() {
  const {
    renderShell,
    submitAppeal,
    appealChallan,
    setAppealChallan,
    challans,
    selected,
    appeals,
    reason,
    setReason,
    evidence,
    setEvidence,
    selectEvidence,
    submittingAppeal,
  } = useOwnerWorkspace({ view: "appeals" });
  return renderShell(
    <div className="grid gap-6">
      <form
        onSubmit={submitAppeal}
        className="rounded-xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#f3fbfb_100%)] p-5 shadow-[0_12px_24px_#0b2d3f0d]"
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
                  !appeals.some((appeal) => appeal.challanId === item.id),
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
          Attach up to five PDF, PNG or video files (15 MB each) to support your
          appeal.
        </p>
        <div className="mt-4">
          {evidence.length > 0 && (
            <ul
              className="mb-3 grid gap-2"
              aria-label="Selected evidence files"
            >
              {evidence.map((file) => (
                <li
                  key={`${file.name}-${file.size}`}
                  className="flex items-center justify-between gap-3 rounded-lg bg-[var(--color-cream-50)] px-3 py-2 text-[15px]"
                >
                  <span className="min-w-0 break-words">{file.name}</span>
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
          <div className="flex flex-wrap justify-end gap-3">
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
              onChange={(event) => void selectEvidence(event.target.files)}
              className="sr-only"
            />
            <button
              disabled={submittingAppeal}
              className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white hover:bg-[var(--color-wine-800)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submittingAppeal ? "Submitting appeal…" : "Submit appeal"}
            </button>
          </div>
        </div>
      </form>
      <section aria-labelledby="appeals-list-title">
        <h2
          id="appeals-list-title"
          className="mb-4 text-xl font-bold text-[var(--color-wine-900)]"
        >
          Submitted appeals
        </h2>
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
              <p className="mt-2 text-[var(--color-muted)]">{item.reason}</p>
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
      </section>
    </div>,
  );
}
