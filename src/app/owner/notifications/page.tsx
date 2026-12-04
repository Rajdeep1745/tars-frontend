"use client";
import { NotificationInbox } from "@/components/notifications";
import { useOwnerWorkspace } from "@/app/owner/_components/workspace";
export default function Page() {
  const { renderShell } = useOwnerWorkspace({ view: "notifications" });
  return renderShell(<NotificationInbox role="owner" />);
}
