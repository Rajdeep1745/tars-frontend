"use client";
import { NotificationInbox } from "@/components/notifications";
import { useAdminConsole } from "@/app/admin/_components/workspace";
export default function Page() {
  const { renderShell } = useAdminConsole({ tab: "Notifications" });
  return renderShell(<NotificationInbox role="admin" />);
}
