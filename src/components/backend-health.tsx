"use client";

import { api } from "@/lib/api";
import { createContext, useContext, useEffect, useState } from "react";

type HealthStatus = "checking" | "operational" | "unavailable";
const HealthContext = createContext<HealthStatus>("checking");
const CHECK_INTERVAL = 15 * 60 * 1000;
const REQUEST_TIMEOUT = 10 * 1000;

export function BackendHealthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [status, setStatus] = useState<HealthStatus>("checking");

  useEffect(() => {
    let disposed = false;
    let lastChecked = 0;
    let activeRequest: AbortController | undefined;

    async function checkHealth() {
      if (activeRequest) return;
      const controller = new AbortController();
      activeRequest = controller;
      lastChecked = Date.now();
      setStatus("checking");
      const timeout = window.setTimeout(
        () => controller.abort(),
        REQUEST_TIMEOUT,
      );

      try {
        const health = await api<{ service: string; status: string }>(
          "/health",
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );
        if (!disposed) {
          setStatus(
            health?.service === "tars-api" && health.status === "ok"
              ? "operational"
              : "unavailable",
          );
        }
      } catch {
        if (!disposed) setStatus("unavailable");
      } finally {
        window.clearTimeout(timeout);
        activeRequest = undefined;
      }
    }

    // Recheck overdue health when a suspended tab becomes visible again.
    function checkOnReturn() {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastChecked >= CHECK_INTERVAL
      ) {
        void checkHealth();
      }
    }

    void checkHealth();
    const interval = window.setInterval(
      () => void checkHealth(),
      CHECK_INTERVAL,
    );
    document.addEventListener("visibilitychange", checkOnReturn);

    return () => {
      disposed = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", checkOnReturn);
      activeRequest?.abort();
    };
  }, []);

  return (
    <HealthContext.Provider value={status}>{children}</HealthContext.Provider>
  );
}

export function BackendHealthPill() {
  const status = useContext(HealthContext);

  return (
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[15px] font-medium shadow-sm ${status === "operational" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : status === "unavailable" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}
    >
      <span
        aria-hidden="true"
        className="size-2 shrink-0 rounded-full bg-current"
      />
      {status === "operational"
        ? "System Operational"
        : status === "unavailable"
          ? "Server Unavailable"
          : "Checking System…"}
    </span>
  );
}
