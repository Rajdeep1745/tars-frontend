import { OwnerWorkspace } from "@/features/owner/owner-workspace";

export default async function OwnerVehicleDocumentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OwnerWorkspace view="documents" documentVehicleId={id} />;
}
