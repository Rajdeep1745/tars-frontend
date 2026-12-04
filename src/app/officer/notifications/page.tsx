"use client";
import { NotificationInbox } from "@/components/notifications";
import { useOfficerWorkspace } from "@/app/officer/_components/workspace";
export default function Page() {
  const { renderShell } = useOfficerWorkspace({ section: "Notifications" });
  return renderShell(<NotificationInbox role="officer" />);
}
