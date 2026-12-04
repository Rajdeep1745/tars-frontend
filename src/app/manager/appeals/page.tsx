"use client";
import { NotificationBell } from "@/components/notifications";
import { useState } from "react";

import {
  Panel,
  Rows,
  status,
  useManagerWorkspace,
} from "@/app/manager/_components/workspace";
export default function Page() {
  const { renderShell, appeals, decide, setSelectedEvidence, appealBusy } =
    useManagerWorkspace({ section: "Appeals" });
  return renderShell(
    <Panel
      title="Appeals and complaints"
      action={<NotificationBell role="manager" />}
    >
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
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedEvidence({ appealId: item.id, file })
                          }
                          className="inline-flex min-h-11 items-center rounded-lg border border-[var(--color-border)] px-3 text-[15px] font-semibold text-[var(--color-rose-700)] underline hover:bg-[var(--color-cream-50)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
                        >
                          View {file.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <AppealDecisionFields
              key={item.status}
              initialStatus={item.status}
              busy={appealBusy !== null}
            />
          </form>
        ))}
      />
    </Panel>,
  );
}

function AppealDecisionFields({
  initialStatus,
  busy,
}: {
  initialStatus: string;
  busy: boolean;
}) {
  const [decision, setDecision] = useState(
    ["approved", "rejected"].includes(initialStatus)
      ? initialStatus
      : "under_review",
  );
  const rejected = decision === "rejected";
  return (
    <div className="flex flex-wrap items-start gap-3 text-[15px]">
      <label className="grid gap-1 text-[15px] font-semibold">
        Status
        <select
          name="status"
          disabled={busy}
          value={decision}
          onChange={(event) => setDecision(event.target.value)}
          className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-3 text-[15px] font-normal"
        >
          <option value="under_review">Under Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </label>
      <label className="grid max-w-full gap-1 text-[15px] font-semibold">
        {rejected ? "Rejection reason (required)" : "Decision note (optional)"}
        <input
          name="note"
          disabled={busy}
          required={rejected}
          minLength={rejected ? 5 : undefined}
          maxLength={1000}
          className="min-h-11 w-full min-w-0 rounded-lg border border-[var(--color-border)] px-3 text-[15px] font-normal"
        />
      </label>
      <button
        disabled={busy}
        className="min-h-11 self-start rounded-lg bg-[var(--color-wine-900)] px-3 text-[15px] font-bold text-white disabled:opacity-50 sm:mt-6"
      >
        {busy ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
