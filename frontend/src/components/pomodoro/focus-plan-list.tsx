import { Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import type { Task } from '@/lib/tasks'
import { cn } from '@/lib/utils'

type FocusPlanListProps = {
  tasks: Task[]
  currentTaskId: string | null
  onSelectTask: (taskId: string) => void
  onToggleTask: (taskId: string) => void
  onDeleteTask: (taskId: string) => void
  className?: string
  variant?: 'panel' | 'cards'
}

/** Checklist of the current focus block shown while the timer is running. */
export function FocusPlanList({
  tasks,
  currentTaskId,
  onSelectTask,
  onToggleTask,
  onDeleteTask,
  className,
  variant = 'panel',
}: FocusPlanListProps) {
  const isCards = variant === 'cards'

  if (tasks.length === 0) {
    return (
      <p
        className={cn(
          'rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground',
          className,
        )}
      >
        В плане пока нет задач.
      </p>
    )
  }

  return (
    <ol
      className={cn(
        isCards
          ? 'flex flex-wrap content-start justify-center gap-2 overflow-y-auto'
          : 'flex flex-col gap-0.5',
        className,
      )}
    >
      {tasks.map((task, index) => {
        const completed = task.status === 'completed'
        const current = task.id === currentTaskId && !completed

        return (
          <li
            key={task.id}
            className={cn(
              'flex items-center gap-2.5 transition-colors',
              isCards
                ? 'w-full rounded-lg border px-3 py-2 sm:w-[calc(50%_-_0.25rem)]'
                : 'rounded-lg border px-2.5 py-2',
              current
                ? 'border-primary/35 bg-accent'
                : isCards
                  ? 'border-border bg-card hover:bg-muted'
                  : 'border-transparent hover:bg-muted',
            )}
          >
            <Checkbox
              checked={completed}
              onCheckedChange={() => onToggleTask(task.id)}
              aria-label={
                completed
                  ? `Вернуть задачу «${task.title}» в работу`
                  : `Отметить задачу «${task.title}» выполненной`
              }
            />
            <button
              type="button"
              disabled={completed}
              title={task.title}
              onClick={() => onSelectTask(task.id)}
              aria-current={current ? 'step' : undefined}
              className={cn(
                'min-w-0 flex-1 text-left text-sm break-words focus-visible:underline focus-visible:outline-none disabled:cursor-default',
                isCards && 'line-clamp-2',
                completed && 'text-muted-foreground line-through',
              )}
            >
              {!isCards && (
                <span className="mr-1.5 text-xs text-muted-foreground tabular-nums">
                  {index + 1}.
                </span>
              )}
              {task.title}
            </button>
            {current && (
              <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                Сейчас
              </span>
            )}
            <Button
              variant="ghost"
              size="icon-xs"
              className="shrink-0 text-muted-foreground hover:text-destructive"
              onClick={() => onDeleteTask(task.id)}
              aria-label={`Удалить задачу «${task.title}»`}
              title="Удалить задачу"
            >
              <Trash2 />
            </Button>
          </li>
        )
      })}
    </ol>
  )
}
