"use client";
import { NotificationBell } from "@/components/notifications";
import { openDatePickerOnClick } from "@/lib/date-picker";

import {
  emptyChallanFilters,
  formatDateTime,
  Pagination,
  Panel,
  status,
  statusLabels,
  useManagerWorkspace,
} from "@/app/manager/_components/workspace";
export default function Page() {
  const {
    renderShell,
    overview,
    officers,
    draftFilters,
    setChallansError,
    setChallanPage,
    setAppliedFilters,
    setDraftFilters,
    challans,
    challansLoading,
    challansError,
    setChallansReload,
    appliedFilters,
  } = useManagerWorkspace({ section: "Challans" });
  return renderShell(
    <>
      <div className="relative pr-16 mb-6">
        <NotificationBell role="manager" className="absolute right-0 top-7" />
        <p className="text-[15px] font-bold uppercase tracking-[.15em] text-[var(--color-rose-700)]">
          Enforcement records
        </p>
        <h1 className="mt-2 font-serif text-[34px] font-semibold tracking-tight text-[var(--color-wine-950)]">
          Challans
        </h1>
        <p className="mt-1 text-[16px] text-[var(--color-muted)]">
          All challans issued in {overview?.manager.area}, including those with
          appeals.
        </p>
      </div>
      <Panel title="Find challans">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (
              draftFilters.from &&
              draftFilters.to &&
              draftFilters.from > draftFilters.to
            ) {
              setChallansError("The start date must be before the end date.");
              return;
            }
            setChallanPage(1);
            setAppliedFilters({ ...draftFilters });
          }}
          className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3"
        >
          <label className="text-[15px] font-semibold text-[var(--color-wine-900)]">
            Search
            <input
              value={draftFilters.q}
              onChange={(event) =>
                setDraftFilters({ ...draftFilters, q: event.target.value })
              }
              placeholder="Challan, vehicle, officer, or location"
              maxLength={100}
              className="mt-2 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
            />
          </label>
          <label className="text-[15px] font-semibold text-[var(--color-wine-900)]">
            Issuing officer
            <select
              value={draftFilters.officerId}
              onChange={(event) =>
                setDraftFilters({
                  ...draftFilters,
                  officerId: event.target.value,
                })
              }
              className="mt-2 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
            >
              <option value="">All officers</option>
              {challans?.officers.map((officer) => (
                <option key={officer.id} value={officer.id}>
                  {officer.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[15px] font-semibold text-[var(--color-wine-900)]">
            Payment status
            <select
              value={draftFilters.paymentStatus}
              onChange={(event) =>
                setDraftFilters({
                  ...draftFilters,
                  paymentStatus: event.target.value,
                })
              }
              className="mt-2 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
            >
              <option value="">All statuses</option>
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="awaiting_confirmation">
                Awaiting Confirmation
              </option>
            </select>
          </label>
          <label className="text-[15px] font-semibold text-[var(--color-wine-900)]">
            From
            <input
              type="date"
              onClick={openDatePickerOnClick}
              value={draftFilters.from}
              onChange={(event) =>
                setDraftFilters({
                  ...draftFilters,
                  from: event.target.value,
                })
              }
              className="mt-2 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
            />
          </label>
          <label className="text-[15px] font-semibold text-[var(--color-wine-900)]">
            To
            <input
              type="date"
              onClick={openDatePickerOnClick}
              value={draftFilters.to}
              onChange={(event) =>
                setDraftFilters({ ...draftFilters, to: event.target.value })
              }
              className="mt-2 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-rose-500)]"
            />
          </label>
          <div className="flex flex-wrap items-end gap-2">
            <button className="min-h-11 rounded-lg bg-[var(--color-wine-900)] px-5 font-bold text-white">
              Search
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftFilters(emptyChallanFilters);
                setAppliedFilters({ ...emptyChallanFilters });
                setChallanPage(1);
              }}
              className="min-h-11 rounded-lg border border-[var(--color-border)] bg-white px-5 font-semibold text-[var(--color-wine-900)]"
            >
              Clear filters
            </button>
          </div>
        </form>
      </Panel>
      <div className="mt-6">
        <Panel title={`Area challans · ${challans?.total ?? 0}`}>
          {challansLoading && !challans ? (
            <p role="status" className="text-[15px] text-[var(--color-muted)]">
              Loading challans…
            </p>
          ) : challansError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-white p-4 text-[15px]"
            >
              <p>{challansError}</p>
              <button
                type="button"
                onClick={() => setChallansReload((value) => value + 1)}
                className="mt-3 min-h-11 rounded-lg bg-[var(--color-wine-900)] px-4 font-bold text-white"
              >
                Try again
              </button>
            </div>
          ) : !challans?.items.length ? (
            <p className="text-[15px] text-[var(--color-muted)]">
              {Object.values(appliedFilters).some(Boolean)
                ? "No challans match these filters. Try a broader search or clear the filters."
                : "No challans have been issued in this area yet."}
            </p>
          ) : (
            <>
              <p className="mb-4 text-[15px] text-[var(--color-muted)]">
                Showing {(challans.page - 1) * challans.pageSize + 1}–
                {Math.min(challans.page * challans.pageSize, challans.total)} of{" "}
                {challans.total}
              </p>
              <div className="grid gap-3 xl:hidden">
                {challans.items.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-[var(--color-border)] bg-[linear-gradient(135deg,#fff_0%,#d9f1f3_100%)] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <strong className="block text-[var(--color-wine-900)]">
                          {item.number}
                        </strong>
                        <span className="text-[15px] text-[var(--color-muted)]">
                          {formatDateTime(item.issuedAt)}
                        </span>
                      </div>
                      {status(item.paymentStatus)}
                    </div>
                    <dl className="mt-4 grid gap-2 text-[15px] sm:grid-cols-2">
                      <div>
                        <dt className="font-semibold text-[var(--color-muted)]">
                          Officer
                        </dt>
                        <dd>{item.officerName ?? "Unknown officer"}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[var(--color-muted)]">
                          Vehicle
                        </dt>
                        <dd>{item.registration}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[var(--color-muted)]">
                          Location
                        </dt>
                        <dd>{item.location}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[var(--color-muted)]">
                          Amount
                        </dt>
                        <dd>₹{item.total}</dd>
                      </div>
                    </dl>
                    {item.violations.length > 0 && (
                      <p className="mt-3 text-[15px] text-[var(--color-muted)]">
                        {item.violations.join(" · ")}
                      </p>
                    )}
                    {item.appealStatus && (
                      <p className="mt-3 text-[15px]">
                        Appeal:{" "}
                        {statusLabels[item.appealStatus] ?? item.appealStatus}
                      </p>
                    )}
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto xl:block">
                <table className="w-full min-w-[800px] border-collapse text-left text-[15px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-[var(--color-muted)]">
                      <th className="pb-3 pr-3">Challan</th>
                      <th className="pb-3 pr-3">Officer</th>
                      <th className="pb-3 pr-3">Vehicle</th>
                      <th className="pb-3 pr-3">Issued</th>
                      <th className="pb-3 pr-3">Amount</th>
                      <th className="pb-3 pr-3">Payment</th>
                      <th className="pb-3">Appeal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {challans.items.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-[var(--color-border)] last:border-0"
                      >
                        <td className="py-4 pr-3 font-semibold text-[var(--color-wine-900)]">
                          <span className="block">{item.number}</span>
                          <span className="block font-normal text-[var(--color-muted)]">
                            {item.violations.join(" · ") || item.location}
                          </span>
                        </td>
                        <td className="py-4 pr-3">
                          {item.officerName ?? "Unknown officer"}
                        </td>
                        <td className="py-4 pr-3">{item.registration}</td>
                        <td className="py-4 pr-3 whitespace-nowrap">
                          {formatDateTime(item.issuedAt)}
                        </td>
                        <td className="py-4 pr-3 whitespace-nowrap">
                          ₹{item.total}
                        </td>
                        <td className="py-4 pr-3">
                          {status(item.paymentStatus)}
                        </td>
                        <td className="py-4">
                          {item.appealStatus ? status(item.appealStatus) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={challans.page}
                pageSize={challans.pageSize}
                total={challans.total}
                onChange={setChallanPage}
              />
            </>
          )}
        </Panel>
      </div>
    </>,
  );
}
