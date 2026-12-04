"use client";
import { NotificationBell } from "@/components/notifications";

import {
  Audit,
  AuditList,
  useAdminConsole,
} from "@/app/admin/_components/workspace";
export default function Page() {
  const { renderShell, audit } = useAdminConsole({ tab: "Audit trail" });
  return renderShell(<AuditPanel audit={audit} />);
}
function AuditPanel({ audit }: { audit: Audit[] }) {
  return (
    <section className="mt-[22px] rounded-[15px] border border-[var(--color-border)] bg-white p-[25px] shadow-sm">
      <div className="relative flex items-start justify-between pr-16">
        <NotificationBell role="admin" className="absolute right-0 top-7" />
        <div>
          <p className="m-0 text-[15px] font-bold uppercase tracking-[0.15em] text-[var(--color-rose-500)]">
            Immutable activity
          </p>
          <h2 className="mt-2 font-serif text-[25px] font-semibold tracking-[-0.04em] text-[var(--color-wine-900)]">
            Administration audit trail
          </h2>
        </div>
      </div>
      {audit.length ? (
        <AuditList audit={audit} />
      ) : (
        <p className="admin-empty">
          No changes have been recorded in this session yet.
        </p>
      )}
    </section>
  );
}
