"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBell,
  faEnvelope,
  faEnvelopeOpen,
  faCheckDouble,
  faArrowRight,
} from "@fortawesome/free-solid-svg-icons";
import { api, ApiError } from "@/lib/api";

const changed = "tars-notifications-changed";
export type Notification = {
  id: string;
  title: string;
  message: string;
  type: string;
  reference: string | null;
  target: string;
  read: boolean;
  createdAt: string;
};
type Inbox = {
  items: Notification[];
  total: number;
  unreadCount: number;
  page: number;
  pageSize: number;
};
const labels: Record<string, string> = {
  assignment: "Assignments",
  fine: "Fines",
  violation: "Violation types",
  appeal: "Appeals",
  challan: "Challans",
  document: "Documents",
  payment: "Payments",
};
const control =
  "min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-3 text-[15px] text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] disabled:opacity-50";
function announceChange() {
  window.dispatchEvent(new Event(changed));
}

export function NotificationBell({
  role,
  className = "",
}: {
  role: string;
  className?: string;
}) {
  const [count, setCount] = useState<number>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const result = await api<{ count: number }>(
          "/notifications/unread-count",
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) {
          setCount(result.count);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        pending = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener(changed, refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener(changed, refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return (
    <div className={`flex shrink-0 ${className}`}>
      <Link
        href={`/${role}/notifications`}
        aria-label={
          failed
            ? "Notifications. Unread count unavailable"
            : `Notifications${count === undefined ? "" : `, ${count} unread`}`
        }
        title={
          failed
            ? "Could not refresh notifications. Open to retry."
            : "Notifications"
        }
        className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[var(--color-border)] bg-white text-[var(--color-wine-900)] hover:bg-[var(--color-cream-100)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
      >
        <FontAwesomeIcon icon={faBell} className="size-5" aria-hidden="true" />
        {count !== undefined && count > 0 && (
          <span className="absolute -right-2 -top-2 min-w-6 rounded-full bg-[var(--color-rose-700)] px-1.5 text-center text-[15px] font-bold leading-6 text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
        {failed && (
          <span className="absolute right-0 top-0 size-2 rounded-full bg-amber-700" />
        )}
      </Link>
      <span className="sr-only" role="status" aria-atomic="true">
        {failed
          ? "Notification count unavailable."
          : count === undefined
            ? ""
            : `${count} unread notifications.`}
      </span>
    </div>
  );
}

export function NotificationInbox({ role }: { role: string }) {
  const router = useRouter();
  const [data, setData] = useState<Inbox>();
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string>();
  const requestId = useRef(0);
  const refresh = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const result = await api<Inbox>(
        `/notifications/inbox?${new URLSearchParams({ status, type, sort, page: String(page) })}`,
      );
      if (id !== requestId.current) return;
      if (page > Math.max(1, Math.ceil(result.total / result.pageSize))) {
        setPage(Math.max(1, Math.ceil(result.total / result.pageSize)));
        return;
      }
      setData(result);
      setError("");
    } catch (err) {
      if (id !== requestId.current) return;
      if (
        err instanceof ApiError &&
        ["AUTHENTICATION_REQUIRED", "FORBIDDEN"].includes(err.code)
      )
        router.replace(role === "owner" ? "/owner/sign-in" : "/staff/sign-in");
      setError(
        err instanceof Error ? err.message : "Could not load notifications.",
      );
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [status, type, sort, page, role, router]);
  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 30000);
    return () => {
      clearInterval(timer);
      requestId.current++;
    };
  }, [refresh]);
  async function read(item: Notification, open: boolean) {
    if (busy) return;
    setBusy(item.id);
    setError("");
    setMessage("");
    try {
      if (!item.read)
        await api(`/notifications/${item.id}/read`, { method: "PATCH" });
      announceChange();
      if (open) {
        const safeTarget =
          item.target.startsWith(`/${role}/`) && !item.target.includes("\\");
        router.push(safeTarget ? item.target : `/${role}/notifications`);
      } else {
        setMessage("Notification marked as read.");
        await refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not mark notification as read.",
      );
    } finally {
      setBusy(undefined);
    }
  }
  async function readAll() {
    if (busy) return;
    setBusy("all");
    setError("");
    setMessage("");
    try {
      await api("/notifications/read-all", { method: "POST" });
      announceChange();
      setMessage("All notifications marked as read.");
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not mark notifications as read.",
      );
    } finally {
      setBusy(undefined);
    }
  }
  return (
    <div className="w-full text-[16px] text-[var(--color-ink)]">
      <div className="relative mb-5 flex flex-wrap items-end justify-between gap-4 pr-16">
        <NotificationBell role={role} className="absolute right-0 top-0" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--color-wine-900)]">
            Notifications
          </h1>
          <p className="mt-1 text-[15px] text-[var(--color-muted)]">
            Updates for your account, assignments and activity.
          </p>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-[15px] font-semibold">
          Status
          <select
            className={control}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All notifications</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
          </select>
        </label>
        <label className="grid gap-1 text-[15px] font-semibold">
          Type
          <select
            className={control}
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All types</option>
            {Object.entries(labels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-[15px] font-semibold">
          Sort by
          <select
            className={control}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="unread">Unread first</option>
          </select>
        </label>
        <p
          className="mb-3 text-[15px] text-[var(--color-muted)] sm:ml-auto"
          role="status"
        >
          {data
            ? `${data.total} notifications · ${data.unreadCount} unread`
            : "Loading notifications…"}
        </p>

        <button
          onClick={() => void readAll()}
          disabled={!!busy || !data?.unreadCount}
          className={`${control} inline-flex items-center gap-2 font-semibold`}
        >
          <FontAwesomeIcon icon={faCheckDouble} aria-hidden="true" />
          {busy === "all" ? "Marking…" : "Mark all as read"}
        </button>
      </div>
      {error && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-[15px] text-red-900"
        >
          {error}
          <button className={control} onClick={() => void refresh()}>
            Retry
          </button>
        </div>
      )}
      <p role="status" className="sr-only">
        {message}
      </p>
      {message && (
        <p className="mb-3 text-[15px] text-emerald-800">{message}</p>
      )}
      <div
        aria-busy={loading}
        className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-white"
      >
        {!data ? (
          <p className="p-6 text-[15px] text-[var(--color-muted)]">
            {error
              ? "Notifications could not be loaded."
              : "Loading your notifications…"}
          </p>
        ) : !data.items.length ? (
          <div className="px-5 py-10 text-center">
            <FontAwesomeIcon
              icon={faBell}
              className="mb-3 size-6 text-[var(--color-muted)]"
              aria-hidden="true"
            />
            <p className="font-semibold">
              {status === "unread"
                ? "You're all caught up"
                : "No notifications found"}
            </p>
            <p className="mt-1 text-[15px] text-[var(--color-muted)]">
              {type !== "all" || status !== "all"
                ? "Try changing your filters."
                : "New updates will appear here."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {data.items.map((item) => (
              <li
                key={item.id}
                className={`flex items-center gap-1 px-2 sm:px-4 ${item.read ? "" : "bg-[var(--color-cream-100)]/60"}`}
              >
                <button
                  disabled={!!busy}
                  onClick={() => void read(item, true)}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-3 pr-2 text-left hover:bg-[var(--color-cream-100)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] disabled:opacity-60"
                >
                  <span
                    className={`hidden size-9 shrink-0 place-items-center rounded-full sm:grid ${item.read ? "bg-slate-100 text-slate-500" : "bg-[var(--color-wine-900)] text-white"}`}
                  >
                    <FontAwesomeIcon
                      icon={item.read ? faEnvelopeOpen : faEnvelope}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <span
                        className={`text-[16px] text-[var(--color-wine-900)] ${item.read ? "font-medium" : "font-bold"}`}
                      >
                        {item.title}
                      </span>
                      <time
                        dateTime={item.createdAt}
                        className="shrink-0 text-[15px] text-[var(--color-muted)]"
                      >
                        {new Intl.DateTimeFormat("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(item.createdAt))}
                      </time>
                    </span>
                    <span className="mt-0.5 block break-words text-[15px] text-[var(--color-muted)]">
                      {item.message}
                    </span>
                    <span className="mt-1 block text-[15px] text-[var(--color-rose-700)]">
                      {labels[item.type] ?? item.type} ·{" "}
                      {item.read ? "Read" : "Unread"}
                      {item.reference ? ` · ${item.reference}` : ""}
                    </span>
                  </span>
                  <FontAwesomeIcon
                    icon={faArrowRight}
                    className="hidden size-3.5 shrink-0 text-[var(--color-muted)] md:block"
                    aria-hidden="true"
                  />
                </button>
                <button
                  onClick={() => void read(item, false)}
                  disabled={item.read || !!busy}
                  aria-label={
                    item.read
                      ? `${item.title} is read`
                      : `Mark ${item.title} as read without opening`
                  }
                  title={item.read ? "Already read" : "Mark as read"}
                  className="ml-1 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-[var(--color-wine-900)] hover:bg-[var(--color-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] disabled:opacity-35"
                >
                  <FontAwesomeIcon
                    icon={item.read ? faEnvelopeOpen : faEnvelope}
                    className="size-5"
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {data && data.total > 25 && (
        <div className="mt-4 flex items-center justify-between gap-3 text-[15px]">
          <span>
            Page {page} of {Math.ceil(data.total / 25)}
          </span>
          <div className="flex gap-2">
            <button
              className={control}
              disabled={page === 1 || loading}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <button
              className={control}
              disabled={page * 25 >= data.total || loading}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
