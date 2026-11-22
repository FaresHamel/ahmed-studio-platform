import TaskDetailsContainer from "@/containers/dashboard/admin/tasks/TaskDetailsContainer";

interface TaskDetailsPageProps {
  params: Promise<{
    assignmentId: string;
  }>;
}

export default async function TaskDetailsPage({
  params
}: TaskDetailsPageProps) {
  const { assignmentId } = await params;

  return (
    <TaskDetailsContainer key={assignmentId} assignmentId={assignmentId} />
  );
}
