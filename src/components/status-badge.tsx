type StatusBadgeProps = {
  label: string;
  tone?: "indigo" | "cyan" | "amber";
};

const toneClasses = {
  indigo: "border-indigo-400/30 bg-indigo-400/10 text-indigo-200",
  cyan: "border-cyan-400/30 bg-cyan-400/10 text-cyan-200",
  amber: "border-amber-400/30 bg-amber-400/10 text-amber-200",
};

export function StatusBadge({ label, tone = "indigo" }: StatusBadgeProps) {
  return (
    <span
      className={`rounded-full border px-3 py-1 text-[15px] font-medium ${toneClasses[tone]}`}
    >
      {label}
    </span>
  );
}
