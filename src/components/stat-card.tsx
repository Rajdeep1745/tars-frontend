type StatCardProps = {
  label: string;
  value: string;
  detail: string;
};

export function StatCard({ label, value, detail }: StatCardProps) {
  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition-colors hover:border-indigo-300/30">
      <p className="text-[15px] text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">
        {value}
      </p>
      <p className="mt-2 text-[15px] text-slate-400">{detail}</p>
    </article>
  );
}
