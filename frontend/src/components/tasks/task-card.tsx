import { CalendarDays, Pencil, Tag, Trash2 } from 'lucide-react'

import { PriorityBadge } from '@/components/tasks/priority-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { formatDueDate, isOverdue } from '@/lib/task-queries'
import { STATUS_LABELS, type Task } from '@/lib/tasks'
import { cn } from '@/lib/utils'

type TaskCardProps = {
  task: Task
  onToggle: (id: string) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskCard({ task, onToggle, onEdit, onDelete }: TaskCardProps) {
  const completed = task.status === 'completed'
  const overdue = isOverdue(task)

  return (
    <li className="group flex items-start gap-3 rounded-xl border border-border bg-card p-4">
      <Checkbox
        className="mt-0.5"
        checked={completed}
        onCheckedChange={() => onToggle(task.id)}
        aria-label={
          completed
            ? `Вернуть задачу «${task.title}» в работу`
            : `Отметить задачу «${task.title}» выполненной`
        }
      />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            className={cn(
              'text-sm font-medium break-words',
              completed && 'text-muted-foreground line-through',
            )}
          >
            {task.title}
          </h3>
          <PriorityBadge priority={task.priority} />
          {task.status === 'in_progress' && (
            <Badge variant="outline" className="border-transparent bg-accent text-accent-foreground">
              {STATUS_LABELS.in_progress}
            </Badge>
          )}
        </div>

        {task.description && (
          <p
            className={cn(
              'line-clamp-2 text-sm text-muted-foreground',
              completed && 'line-through',
            )}
          >
            {task.description}
          </p>
        )}

        {(task.dueDate || task.category) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {task.dueDate && (
              <span
                className={cn(
                  'inline-flex items-center gap-1',
                  overdue && 'font-medium text-destructive-strong',
                )}
              >
                <CalendarDays className="size-3.5" aria-hidden="true" />
                {formatDueDate(task.dueDate)}
                {overdue && ' · просрочено'}
              </span>
            )}
            {task.category && (
              <span className="inline-flex items-center gap-1">
                <Tag className="size-3.5" aria-hidden="true" />
                {task.category}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 gap-1 sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Редактировать задачу «${task.title}»`}
          onClick={() => onEdit(task)}
        >
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground hover:text-destructive-strong"
          aria-label={`Удалить задачу «${task.title}»`}
          onClick={() => onDelete(task)}
        >
          <Trash2 />
        </Button>
      </div>
    </li>
  )
}
