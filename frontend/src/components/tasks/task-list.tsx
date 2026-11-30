import { TaskCard } from '@/components/tasks/task-card'
import type { Task } from '@/lib/tasks'

type TaskListProps = {
  tasks: Task[]
  onToggle: (id: string) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskList({ tasks, onToggle, onEdit, onDelete }: TaskListProps) {
  return (
    <ul className="flex list-none flex-col gap-2">
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          onToggle={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </ul>
  )
}
