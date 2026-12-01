type MetricCardProps = {
  label: string;
  value: string | number;
};

export function MetricCard({ label, value }: MetricCardProps) {
  return (
    <article className="relative min-w-0 overflow-hidden rounded-[14px] border border-[var(--color-border)] bg-[linear-gradient(135deg,#fff_0%,#b9e4e8_100%)] p-5 shadow-[0_12px_24px_#0b2d3f0d]">
      <span
        aria-hidden="true"
        className="absolute -right-7 -top-9 size-28 rounded-full border border-white/70"
      />
      <span className="relative block text-[15px] font-medium text-[var(--color-muted)]">
        {label}
      </span>
      <strong className="relative mt-3 block break-words font-serif text-[30px] leading-tight text-[var(--color-wine-900)]">
        {value}
      </strong>
    </article>
  );
}
