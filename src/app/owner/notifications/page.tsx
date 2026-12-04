"use client";

import {
  date,
  SimpleList,
  useOwnerWorkspace,
} from "@/app/owner/_components/workspace";
export default function Page() {
  const { renderShell, markAllRead, notifications, readNotification, title } =
    useOwnerWorkspace({ view: "notifications" });
  return renderShell(
    <>
      <div className="mb-4 flex justify-end">
        <button
          onClick={markAllRead}
          className="min-h-11 rounded-lg border border-[var(--color-border)] px-4 font-semibold text-[var(--color-wine-900)] hover:bg-white"
        >
          Mark all as read
        </button>
      </div>
      <SimpleList
        items={notifications}
        empty="You have no notifications."
        render={(item) => (
          <button
            onClick={() => void readNotification(item)}
            className={`w-full rounded-lg p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] ${item.read ? "" : "font-bold"}`}
          >
            <div className="flex justify-between gap-4">
              <strong>{item.title}</strong>
              <span className="text-[15px] font-normal text-[var(--color-muted)]">
                {date(item.createdAt)}
              </span>
            </div>
            <p className="mt-1 font-normal text-[var(--color-muted)]">
              {item.message}
            </p>
            <span className="mt-2 inline-block text-[15px] font-normal text-[var(--color-rose-700)]">
              {item.read ? "Read" : "Unread"} · {item.reference}
            </span>
          </button>
        )}
      />
    </>,
  );
}
