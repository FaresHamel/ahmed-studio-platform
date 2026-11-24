import HardwareDetailsContainer from "@/containers/dashboard/admin/hardware/HardwareDetailsContainer";

interface PageProps {
  params: Promise<{
    assetId: string;
  }>;
}

export default async function HardwareDetailsPage({ params }: PageProps) {
  const { assetId } = await params;

  return <HardwareDetailsContainer key={assetId} assetId={assetId} />;
}
