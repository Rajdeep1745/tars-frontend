"use client";
import { useOwnerWorkspace } from "@/app/owner/_components/workspace";
import { OwnerDocuments } from "@/features/owner/owner-documents";
import { useParams } from "next/navigation";
export default function Page() {
  const { id: documentVehicleId } = useParams<{ id: string }>();
  const { renderShell, dashboard } = useOwnerWorkspace({
    view: "documents",
    documentVehicleId,
  });
  return renderShell(
    <OwnerDocuments
      vehicleId={documentVehicleId}
      registration={
        dashboard?.vehicles.find((item) => item.id === documentVehicleId)
          ?.registration
      }
    />,
  );
}
