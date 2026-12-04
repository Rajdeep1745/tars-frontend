"use client";

import {
  Badge,
  date,
  Empty,
  money,
  useOwnerWorkspace,
} from "@/app/owner/_components/workspace";
export default function Page() {
  const { renderShell, payments } = useOwnerWorkspace({ view: "payments" });
  return renderShell(
    payments.length ? (
      <div className="grid max-w-[1500px] gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {payments.map((item) => (
          <article
            key={item.id}
            className="rounded-xl border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#f0fafb_100%)] p-5 shadow-[0_12px_24px_#0b2d3f0d]"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="min-w-0 break-words text-lg font-bold text-[var(--color-wine-900)]">
                {item.challanNumber}
              </h2>
              <Badge status="paid" />
            </div>
            <dl className="mt-5 grid gap-3 text-[15px]">
              <div>
                <dt className="font-bold text-[var(--color-muted)]">
                  Payment date
                </dt>
                <dd>{item.paidAt ? date(item.paidAt) : "Not paid yet"}</dd>
              </div>
              <div>
                <dt className="font-bold text-[var(--color-muted)]">Amount</dt>
                <dd className="font-bold">{money(item.amount)}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    ) : (
      <Empty text="No payments have been recorded." />
    ),
  );
}
