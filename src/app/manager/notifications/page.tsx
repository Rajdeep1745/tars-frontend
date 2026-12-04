"use client";
import { NotificationInbox } from "@/components/notifications";
import { useManagerWorkspace } from "@/app/manager/_components/workspace";
export default function Page() {
  const { renderShell } = useManagerWorkspace({ section: "Notifications" });
  return renderShell(<NotificationInbox role="manager" />);
}
