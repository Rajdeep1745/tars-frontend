import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";

const stats = [
  { label: "Issued challans", value: "1,248", detail: "Across all active areas" },
  { label: "Pending payments", value: "₹2.86L", detail: "Awaiting owner action" },
  { label: "Open appeals", value: "37", detail: "Require area review" },
];

export default function Home() {
  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-8 md:px-10">
      <nav className="flex items-center justify-between border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">TARS</p>
          <p className="mt-1 text-sm text-slate-400">Traffic Administration and Regulation System</p>
        </div>
        <StatusBadge label="System operational" tone="cyan" />
      </nav>

      <section className="grid gap-8 py-14 lg:grid-cols-[1.4fr_0.8fr] lg:items-end">
        <div>
          <StatusBadge label="Enforcement workspace" />
          <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-white md:text-6xl">
            Clearer operations for safer roads.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            A focused foundation for challans, vehicle verification, payments, appeals and jurisdiction-aware reporting.
          </p>
        </div>
        <div className="rounded-2xl border border-indigo-300/20 bg-gradient-to-br from-indigo-500/20 to-cyan-400/10 p-6">
          <p className="text-sm font-medium text-indigo-100">Next build area</p>
          <p className="mt-2 text-2xl font-semibold text-white">Role-based portals</p>
          <p className="mt-3 text-sm leading-6 text-slate-300">Administrator, area manager, police officer and vehicle owner workflows will be introduced as feature modules.</p>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </section>
    </main>
  );
}
