"use client";
import { openDatePickerOnClick } from "@/lib/date-picker";
import { useState } from "react";

import {
  Challan,
  ChallanTable,
  Empty,
  Panel,
  statusLabels,
  useOfficerWorkspace,
} from "@/app/officer/_components/workspace";
export default function Page() {
  const { renderShell, issued } = useOfficerWorkspace({
    section: "Issued challans",
  });
  return renderShell(
    <Panel title="Issued challans">
      <IssuedRecords records={issued} />
    </Panel>,
  );
}

function IssuedRecords({ records }: { records: Challan[] }) {
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [through, setThrough] = useState("");
  const [status, setStatus] = useState("");
  const normalise = (value: string) =>
    value.replace(/[\s-]/g, "").toLowerCase();
  const filtered = records.filter((record) => {
    const date = new Date(record.issuedAt).toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });
    return (
      [record.number, record.registration].some((value) =>
        normalise(value).includes(normalise(query)),
      ) &&
      (!from || date >= from) &&
      (!through || date <= through) &&
      (!status || record.paymentStatus === status)
    );
  });

  return (
    <>
      <div className="mb-4 grid gap-4 text-[15px] sm:grid-cols-2 2xl:grid-cols-[minmax(240px,1fr)_auto_auto_auto]">
        <label className="font-bold">
          Search records
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Vehicle or challan number"
            className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[15px] font-normal focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <label className="font-bold">
          Issued from
          <input
            type="date"
            onClick={openDatePickerOnClick}
            value={from}
            max={through || undefined}
            onChange={(event) => setFrom(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[15px] font-normal focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <label className="font-bold">
          Issued through
          <input
            type="date"
            onClick={openDatePickerOnClick}
            value={through}
            min={from || undefined}
            onChange={(event) => setThrough(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[15px] font-normal focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <label className="font-bold">
          Payment status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 text-[15px] font-normal focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="">All statuses</option>
            {["paid", "unpaid", "awaiting_confirmation"].map((value) => (
              <option key={value} value={value}>
                {statusLabels[value]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-[15px]">
        <p role="status">
          {filtered.length} of {records.length} records
        </p>
        <button
          type="button"
          onClick={() => {
            setQuery("");
            setFrom("");
            setThrough("");
            setStatus("");
          }}
          className="min-h-11 font-bold text-teal-900 underline focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          Clear filters
        </button>
      </div>
      {filtered.length ? (
        <ChallanTable records={filtered} />
      ) : (
        <Empty>
          {records.length
            ? "No records match your search and filters."
            : "You have not issued any challans yet."}
        </Empty>
      )}
    </>
  );
}
