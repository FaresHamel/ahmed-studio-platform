export type TaskStatus = "open" | "in_progress" | "done";
export interface TaskPerson {
  id: string;
  email: string;
  status?: "active" | "inactive";
  profiles?: { display_name: string | null } | null;
}
export interface TaskItem {
  id: string;
  assignment_id: string;
  task_text: string;
  note: string | null;
  position: number;
  admin_photo_url: string | null;
  done: boolean;
  done_at: string | null;
  proof_photo_url: string | null;
  created_at: string;
}
export interface TaskItemInput {
  task_text: string;
  note?: string | null;
  admin_photo_url?: string | null;
}
export interface TaskAssignment {
  id: string;
  title: string;
  assigned_to: string;
  assigned_to_name: string | null;
  assigned_by: string | null;
  assigned_by_name: string | null;
  due_date: string | null;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
  assignee: TaskPerson;
  assigner: TaskPerson | null;
  tasks: TaskItem[];
  progress: {
    total: number;
    completed: number;
    remaining: number;
    percentage: number;
  };
}
export interface CreateTaskAssignmentInput {
  title: string;
  assigned_to: string;
  due_date?: string | null;
  tasks: TaskItemInput[];
}
export type UpdateTaskAssignmentInput = Partial<
  Pick<CreateTaskAssignmentInput, "title" | "assigned_to" | "due_date">
>;
export interface TaskActivity {
  id: string;
  action: string;
  at: string;
  author_name: string;
  old_value: unknown;
  new_value: unknown;
}
export interface TaskActivityResponse {
  data: TaskActivity[];
  has_more: boolean;
}
export interface TaskAssignmentComment {
  id: string;
  assignment_id: string;
  text: string;
  created_at: string;
}
