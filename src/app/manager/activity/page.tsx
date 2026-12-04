"use client";
import { NotificationBell } from "@/components/notifications";

import {
  formatDateTime,
  Pagination,
  Panel,
  useManagerWorkspace,
} from "@/app/manager/_components/workspace";
export default function Page() {
  const {
    renderShell,
    overview,
    activityLoading,
    activityError,
    setActivityReload,
    activity,
    setActivityPage,
  } = useManagerWorkspace({ section: "Activity" });
  return renderShell(
    <>
      <div className="relative pr-16 mb-6">
        <NotificationBell role="manager" className="absolute right-0 top-7" />
        <p className="text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-rose-700)]">
          Area timeline
        </p>
        <h1 className="mt-2 font-serif text-[34px] font-semibold tracking-tight text-[var(--color-wine-950)]">
          Activity
        </h1>
        <p className="mt-1 text-[16px] text-[var(--color-muted)]">
          Challans, payments, and appeal updates in {overview?.manager.area}.
        </p>
      </div>
      <Panel title="Recent activity" plain>
        {activityLoading && !activity ? (
          <p role="status" className="text-[15px] text-[var(--color-muted)]">
            Loading area activity…
          </p>
        ) : activityError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-white p-4 text-[15px]"
          >
            <p>{activityError}</p>
            <button
              type="button"
              onClick={() => setActivityReload((value) => value + 1)}
              className="mt-3 min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white"
            >
              Try again
            </button>
          </div>
        ) : !activity?.items.length ? (
          <p className="text-[15px] text-[var(--color-muted)]">
            No activity has been recorded in this area yet.
          </p>
        ) : (
          <>
            <ol className="divide-y divide-[var(--color-border)]">
              {activity.items.map((item) => (
                <li
                  key={`${item.type}-${item.id}`}
                  className="flex flex-wrap items-start gap-3 py-4 first:pt-0 last:pb-0 sm:flex-nowrap"
                >
                  <span
                    aria-hidden="true"
                    className="mt-2 size-2 shrink-0 rounded-full bg-[var(--color-rose-500)]"
                  />
                  <div className="min-w-0 flex-1">
                    <strong className="block break-all text-[15px] text-[var(--color-wine-900)]">
                      {item.reference}
                    </strong>
                    <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                      {item.description}
                    </p>
                    <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                      {
                        {
                          challan: "Challan",
                          payment: "Payment",
                          appeal: "Appeal",
                        }[item.type]
                      }
                    </p>
                  </div>
                  <time
                    className="w-full pl-5 text-[15px] text-[var(--color-muted)] sm:ml-auto sm:w-auto sm:shrink-0 sm:pl-0 sm:text-right"
                    dateTime={item.occurredAt}
                  >
                    {formatDateTime(item.occurredAt)}
                  </time>
                </li>
              ))}
            </ol>
            <Pagination
              page={activity.page}
              pageSize={activity.pageSize}
              total={activity.total}
              onChange={setActivityPage}
            />
          </>
        )}
      </Panel>
    </>,
  );
}
