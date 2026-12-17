export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'
export type TaskStatus = 'todo' | 'in_progress' | 'completed'

export type Task = {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  category: string | null
  /** Date-only ISO string (YYYY-MM-DD) in the user's local timezone. */
  dueDate: string | null
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export type TaskDraft = Pick<
  Task,
  'title' | 'description' | 'status' | 'priority' | 'category' | 'dueDate'
>
