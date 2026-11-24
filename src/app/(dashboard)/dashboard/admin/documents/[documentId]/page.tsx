import DocumentDetailsContainer from "@/containers/dashboard/admin/documents/DocumentDetailsContainer";

interface DocumentDetailsPageProps {
  params: Promise<{
    documentId: string;
  }>;
}

export default async function DocumentDetailsPage({
  params
}: DocumentDetailsPageProps) {
  const { documentId } = await params;

  return <DocumentDetailsContainer key={documentId} documentId={documentId} />;
}
