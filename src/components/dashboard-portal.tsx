"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";

type Metric = { label: string; value: string; change?: string };
type PortalData = {
  title: string;
  description?: string;
  area?: string;
  user: { name: string; role?: string };
  metrics: Metric[];
  actions?: string[];
  vehicles?: {
    id: string;
    registration: string;
    make: string;
    status: string;
  }[];
};
const roleName: Record<string, string> = {
  system_admin: "System administrator",
  area_manager: "Area manager",
  police_officer: "Police officer",
  vehicle_owner: "Vehicle owner",
};
const nav: Record<string, string[]> = {
  admin: ["Overview", "Area managers", "Violation rules", "Audit activity"],
  manager: ["Overview", "Officers", "Appeals", "Area reports"],
  officer: [
    "Field overview",
    "Search vehicle",
    "Issue challan",
    "Issued challans",
  ],
  owner: ["Overview", "Challans", "History", "Notifications"],
};
export function DashboardPortal({ kind }: { kind: "staff" | "owner" }) {
  const router = useRouter();
  const pathname = usePathname();
  const [data, setData] = useState<PortalData>();
  const [state, setState] = useState<"loading" | "error">("loading");
  useEffect(() => {
    api<PortalData>(`/dashboard/${kind}`)
      .then((result) => {
        const prefix = pathname.split("/")[1];
        const homeForRole: Record<string, string> = {
          system_admin: "/admin",
          area_manager: "/manager",
          police_officer: "/officer",
          vehicle_owner: "/owner/vehicles",
        };
        const expected = homeForRole[result.user.role ?? "vehicle_owner"];
        if (
          (kind === "owner" && prefix !== "owner") ||
          (kind === "staff" && expected !== `/${prefix}`)
        )
          return router.replace(expected);
        setData(result);
        setState("loading");
      })
      .catch(() => {
        setState("error");
        router.replace(kind === "owner" ? "/owner/sign-in" : "/staff/sign-in");
      });
  }, [kind, pathname, router]);
  if (!data && state === "loading")
    return (
      <main className="grid min-h-dvh place-content-center gap-4 bg-[var(--color-cream-100)] text-center text-[var(--color-wine-900)]">
        <div className="mx-auto size-8 animate-spin rounded-full border-[3px] border-[var(--color-border)] border-t-[var(--color-rose-500)]" />
        <p>Loading your secure workspace…</p>
      </main>
    );
  if (!data)
    return (
      <main className="grid min-h-dvh place-content-center bg-[var(--color-cream-100)] text-center text-[var(--color-wine-900)]">
        <p>We could not load this workspace.</p>
      </main>
    );
  const section = kind === "owner" ? "owner" : pathname.split("/")[1];
  async function logout() {
    await api("/auth/logout", { method: "POST" });
    router.replace("/");
  }
  return (
    <div className="min-h-dvh bg-[radial-gradient(circle_at_85%_10%,#b9e4e84d_0%,transparent_25%),var(--color-cream-50)] lg:flex">
      <aside className="flex w-full flex-row items-center bg-[linear-gradient(165deg,var(--color-wine-950)_0%,var(--color-wine-900)_38%,var(--color-rose-700)_72%,var(--color-rose-500)_100%)] p-4 text-white shadow-[12px_0_36px_#0b2d3f1c] lg:min-h-dvh lg:w-[245px] lg:flex-col lg:items-stretch lg:p-[25px_16px]">
        <a
          href="/"
          className="inline-flex items-center gap-2.5 text-[15px] font-bold tracking-[0.08em]"
        >
          <span className="grid size-[29px] place-items-center rounded-[9px] bg-[var(--color-cream-100)] font-black text-[var(--color-wine-900)]">
            T
          </span>
          <b>TARS</b>
        </a>
        <p className="hidden mt-[45px] mb-[13px] text-[15px] font-bold uppercase tracking-[0.15em] text-[var(--color-blush-300)] lg:block">
          {kind === "owner" ? "Your account" : "Operations"}
        </p>
        <nav className="hidden gap-1 lg:grid">
          {(nav[section] ?? []).map((item, index) => (
            <a
              className={
                index === 0
                  ? "rounded-lg bg-white/15 px-3 py-[11px] text-[15px] text-white"
                  : "rounded-lg px-3 py-[11px] text-[15px] text-[#ffeef2] hover:bg-white/10"
              }
              href="#"
              key={item}
            >
              {item}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 border-0 p-0 lg:mt-auto lg:ml-0 lg:border-t lg:border-white/15 lg:px-[7px] lg:pt-[17px]">
          <div className="grid size-8 place-items-center rounded-full bg-[var(--color-cream-100)] text-[15px] font-bold text-[var(--color-wine-900)]">
            {data.user.name
              .split(" ")
              .map((part) => part[0])
              .slice(0, 2)
              .join("")}
          </div>
          <div className="hidden lg:block">
            <strong>{data.user.name}</strong>
            <span>{roleName[data.user.role ?? "vehicle_owner"]}</span>
          </div>
          <button
            className="rounded-lg border border-white/30 bg-transparent px-2.5 py-2 text-[15px] font-bold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:ml-auto"
            onClick={logout}
          >
            Log out <span>↗</span>
          </button>
        </div>
      </aside>
      <main className="w-full max-w-[1250px] p-5 sm:p-8 lg:p-[44px_55px]">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="m-0 text-[15px] font-bold uppercase tracking-[0.16em] text-[var(--color-wine-900)]">
              {data.area ?? "Personal account"}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-[-0.055em] text-[var(--color-wine-900)] sm:text-[39px]">
              {data.title}
            </h1>
          </div>
          <div className="whitespace-nowrap rounded-full border border-[var(--color-border)] bg-white px-3 py-[9px] text-[15px] text-[#604255]">
            <i className="mr-2 inline-block size-2 rounded-full bg-[var(--color-success)]" />{" "}
            Secure session
          </div>
        </header>
        <p className="my-4 max-w-[600px] leading-relaxed text-[#765566] sm:mb-[35px]">
          {data.description ??
            "Your verified vehicles and recent account activity are ready to review."}
        </p>
        <section className="grid gap-3 md:grid-cols-3">
          {data.metrics.map((metric) => (
            <article
              className="rounded-xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff,#f4fbfb)] p-5 shadow-[0_10px_25px_#0b2d3f0d]"
              key={metric.label}
            >
              <span className="block text-[15px] text-[#765566]">
                {metric.label}
              </span>
              <strong className="my-2.5 block text-[29px] tracking-[-0.05em] text-[var(--color-wine-900)]">
                {metric.value}
              </strong>
              {metric.change && (
                <small className="block text-[15px] text-[var(--color-success)]">
                  {metric.change}
                </small>
              )}
            </article>
          ))}
        </section>
        {data.actions && (
          <section className="mt-9 rounded-[14px] border border-[var(--color-border)] bg-white p-[18px] shadow-[0_10px_25px_#0b2d3f0d] sm:p-[26px]">
            <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="m-0 text-[15px] font-bold uppercase tracking-[0.16em] text-[var(--color-wine-900)]">
                  Priority actions
                </p>
                <h2 className="mt-2 text-[23px] font-bold tracking-[-0.04em] text-[var(--color-wine-900)]">
                  Continue your work
                </h2>
              </div>
              <span>Today</span>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {data.actions.map((action, index) => (
                <button
                  className={
                    index === 0
                      ? "flex min-h-32 flex-col gap-4 rounded-[10px] border border-[var(--color-wine-900)] bg-[linear-gradient(135deg,var(--color-wine-950),var(--color-rose-500))] p-[18px] text-left text-white shadow-[0_10px_22px_#167d8d30]"
                      : "flex min-h-32 flex-col gap-4 rounded-[10px] border border-[var(--color-border)] bg-[#f4fbfb] p-[18px] text-left text-[var(--color-ink)] hover:border-[var(--color-rose-500)]"
                  }
                  key={action}
                >
                  <span
                    className={
                      index === 0
                        ? "text-[15px] text-[var(--color-cream-100)]"
                        : "text-[15px] text-[var(--color-rose-500)]"
                    }
                  >
                    0{index + 1}
                  </span>
                  <strong>{action}</strong>
                  <em
                    className={
                      index === 0
                        ? "mt-auto not-italic text-[var(--color-cream-100)]"
                        : "mt-auto not-italic text-[var(--color-rose-500)]"
                    }
                  >
                    →
                  </em>
                </button>
              ))}
            </div>
          </section>
        )}
        {data.vehicles && (
          <section className="mt-9 rounded-[14px] border border-[var(--color-border)] bg-white p-[18px] shadow-[0_10px_25px_#0b2d3f0d] sm:p-[26px]">
            <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="m-0 text-[15px] font-bold uppercase tracking-[0.16em] text-[var(--color-wine-900)]">
                  Verified records
                </p>
                <h2 className="mt-2 text-[23px] font-bold tracking-[-0.04em] text-[var(--color-wine-900)]">
                  Linked vehicles
                </h2>
              </div>
              <button className="text-[15px] font-semibold text-[var(--color-wine-900)] hover:underline">
                Manage preferences
              </button>
            </div>
            <div className="grid gap-2.5">
              {data.vehicles.map((vehicle) => (
                <article
                  key={vehicle.id}
                  className="flex items-center gap-3 rounded-[10px] bg-[#f4fbfb] p-[15px]"
                >
                  <div
                    className="text-[22px] text-[var(--color-rose-500)]"
                    aria-hidden="true"
                  >
                    ⌁
                  </div>
                  <div>
                    <strong className="text-[15px] tracking-[0.03em]">
                      {vehicle.registration}
                    </strong>
                    <p className="m-0 mt-1 text-[15px] text-[#765566]">
                      {vehicle.make}
                    </p>
                  </div>
                  <span className="ml-auto text-[15px] text-[var(--color-success)]">
                    {vehicle.status}
                  </span>
                  <button
                    className="text-xl text-[var(--color-rose-500)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-wine-900)]"
                    aria-label={`View ${vehicle.registration}`}
                  >
                    →
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
