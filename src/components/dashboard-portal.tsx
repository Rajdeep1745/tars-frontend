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
      <main className="portal-loading">
        <div className="spinner" />
        <p>Loading your secure workspace…</p>
      </main>
    );
  if (!data)
    return (
      <main className="portal-loading">
        <p>We could not load this workspace.</p>
      </main>
    );
  const section = kind === "owner" ? "owner" : pathname.split("/")[1];
  async function logout() {
    await api("/auth/logout", { method: "POST" });
    router.replace("/");
  }
  return (
    <div className={`portal ${kind === "owner" ? "owner-portal" : ""}`}>
      <aside className="sidebar">
        <a href="/" className="brand">
          <span>T</span>
          <b>TARS</b>
        </a>
        <p className="sidebar-label">
          {kind === "owner" ? "Your account" : "Operations"}
        </p>
        <nav>
          {(nav[section] ?? []).map((item, index) => (
            <a
              className={index === 0 ? "nav-item active" : "nav-item"}
              href="#"
              key={item}
            >
              {item}
            </a>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="avatar">
            {data.user.name
              .split(" ")
              .map((part) => part[0])
              .slice(0, 2)
              .join("")}
          </div>
          <div>
            <strong>{data.user.name}</strong>
            <span>{roleName[data.user.role ?? "vehicle_owner"]}</span>
          </div>
          <button className="logout-button" onClick={logout}>
            Log out <span>↗</span>
          </button>
        </div>
      </aside>
      <main className="portal-main">
        <header className="portal-header">
          <div>
            <p className="eyebrow">{data.area ?? "Personal account"}</p>
            <h1>{data.title}</h1>
          </div>
          <div className="secure-status">
            <i /> Secure session
          </div>
        </header>
        <p className="page-description">
          {data.description ??
            "Your verified vehicles and recent account activity are ready to review."}
        </p>
        <section className="metrics">
          {data.metrics.map((metric) => (
            <article className="metric" key={metric.label}>
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
              {metric.change && <small>{metric.change}</small>}
            </article>
          ))}
        </section>
        {data.actions && (
          <section className="workspace">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Priority actions</p>
                <h2>Continue your work</h2>
              </div>
              <span>Today</span>
            </div>
            <div className="action-grid">
              {data.actions.map((action, index) => (
                <button
                  className={
                    index === 0 ? "action-card featured" : "action-card"
                  }
                  key={action}
                >
                  <span>0{index + 1}</span>
                  <strong>{action}</strong>
                  <em>→</em>
                </button>
              ))}
            </div>
          </section>
        )}
        {data.vehicles && (
          <section className="workspace">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Verified records</p>
                <h2>Linked vehicles</h2>
              </div>
              <button className="text-button">Manage preferences</button>
            </div>
            <div className="vehicle-list">
              {data.vehicles.map((vehicle) => (
                <article key={vehicle.id} className="vehicle-card">
                  <div className="vehicle-icon">⌁</div>
                  <div>
                    <strong>{vehicle.registration}</strong>
                    <p>{vehicle.make}</p>
                  </div>
                  <span>{vehicle.status}</span>
                  <button aria-label={`View ${vehicle.registration}`}>→</button>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
