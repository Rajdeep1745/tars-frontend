"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCircleCheck,
  faCircleExclamation,
  faCircleInfo,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

type AlertType = "danger" | "success" | "info";
type Alert = { id: number; type: AlertType; message: string; leaving: boolean };
type AlertContextValue = {
  showAlert: (type: AlertType, message: string) => void;
};

const AlertContext = createContext<AlertContextValue | null>(null);

const appearance = {
  danger: {
    label: "Attention",
    icon: faCircleExclamation,
    classes: "border-red-200 bg-red-50 text-red-900",
    iconClasses: "text-red-700",
  },
  success: {
    label: "Success",
    icon: faCircleCheck,
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
    iconClasses: "text-emerald-700",
  },
  info: {
    label: "Information",
    icon: faCircleInfo,
    classes: "border-sky-200 bg-sky-50 text-sky-950",
    iconClasses: "text-sky-700",
  },
} as const;

export function AlertProvider({ children }: { children: ReactNode }) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>[]>());

  const dismissAlert = useCallback((id: number) => {
    const pending = timers.current.get(id) ?? [];
    pending.forEach(clearTimeout);
    setAlerts((current) =>
      current.map((alert) =>
        alert.id === id ? { ...alert, leaving: true } : alert,
      ),
    );
    const removal = setTimeout(() => {
      setAlerts((current) => current.filter((alert) => alert.id !== id));
      timers.current.delete(id);
    }, 300);
    timers.current.set(id, [removal]);
  }, []);

  const showAlert = useCallback(
    (type: AlertType, message: string) => {
      const id = ++nextId.current;
      setAlerts((current) => [
        ...current,
        { id, type, message, leaving: false },
      ]);
      const expiry = setTimeout(() => dismissAlert(id), 3000);
      timers.current.set(id, [expiry]);
    },
    [dismissAlert],
  );

  useEffect(() => {
    const activeTimers = timers.current;
    return () =>
      activeTimers.forEach((pending) => pending.forEach(clearTimeout));
  }, []);

  return (
    <AlertContext.Provider value={{ showAlert }}>
      {children}
      <div className="pointer-events-none fixed right-4 top-[max(1rem,env(safe-area-inset-top))] z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 sm:right-6 sm:top-6">
        {alerts.map((alert) => {
          const style = appearance[alert.type];
          return (
            <div
              key={alert.id}
              role={alert.type === "danger" ? "alert" : "status"}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-[0_12px_32px_#0b2d3f24] ${style.classes} ${alert.leaving ? "animate-alert-out" : "animate-alert-in"}`}
            >
              <FontAwesomeIcon
                icon={style.icon}
                className={`mt-1 shrink-0 ${style.iconClasses}`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 text-[15px] leading-6 [overflow-wrap:anywhere]">
                <strong className="block font-bold">{style.label}</strong>
                <span>{alert.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissAlert(alert.id)}
                className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-lg opacity-70 transition hover:bg-black/5 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
                aria-label={`Dismiss ${style.label.toLowerCase()} alert`}
              >
                <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </AlertContext.Provider>
  );
}

export function useAlert() {
  const context = useContext(AlertContext);
  if (!context) throw new Error("useAlert must be used within AlertProvider");
  return context;
}
