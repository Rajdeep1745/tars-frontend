"use client";

import { Records, useOwnerWorkspace } from "@/app/owner/_components/workspace";
export default function Page() {
  const {
    renderShell,
    dashboard,
    challanSearch,
    setChallanSearch,
    challanStatus,
    setChallanStatus,
    filteredChallans,
    visibleChallans,
    pay,
    payingId,
  } = useOwnerWorkspace({ view: "challans" });
  return renderShell(
    <>
      <div className="grid max-w-3xl gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
        <label className="text-[15px] font-semibold">
          Search challans
          <input
            type="search"
            value={challanSearch}
            onChange={(event) => setChallanSearch(event.target.value)}
            placeholder="Challan number, vehicle or violation"
            className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
          />
        </label>
        <label className="text-[15px] font-semibold">
          Payment status
          <select
            value={challanStatus}
            onChange={(event) => setChallanStatus(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <option value="all">All statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
          </select>
        </label>
      </div>
      <p role="status" className="mt-3 text-[15px] text-[var(--color-muted)]">
        {filteredChallans.length} of {visibleChallans.length} challans shown
      </p>
      <Records
        records={filteredChallans}
        vehicles={dashboard?.vehicles ?? []}
        onPay={pay}
        payingId={payingId}
        empty="No challans match your search or filters."
      />
    </>,
  );
}
