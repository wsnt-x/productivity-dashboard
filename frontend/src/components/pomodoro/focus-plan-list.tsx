import { Checkbox } from '@/components/ui/checkbox'
import type { Task } from '@/lib/tasks'
import { cn } from '@/lib/utils'

type FocusPlanListProps = {
  tasks: Task[]
  currentTaskId: string | null
  onSelectTask: (taskId: string) => void
  onToggleTask: (taskId: string) => void
  className?: string
}

/** Checklist of the current focus block shown while the timer is running. */
export function FocusPlanList({
  tasks,
  currentTaskId,
  onSelectTask,
  onToggleTask,
  className,
}: FocusPlanListProps) {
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
    <ol className={cn('flex flex-col gap-0.5', className)}>
      {tasks.map((task, index) => {
        const completed = task.status === 'completed'
        const current = task.id === currentTaskId && !completed

        return (
          <li
            key={task.id}
            className={cn(
              'flex items-start gap-2.5 rounded-lg border px-2.5 py-2 transition-colors',
              current ? 'border-primary/35 bg-accent' : 'border-transparent hover:bg-muted',
            )}
          >
            <Checkbox
              className="mt-0.5"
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
              onClick={() => onSelectTask(task.id)}
              aria-current={current ? 'step' : undefined}
              className={cn(
                'min-w-0 flex-1 text-left text-sm break-words focus-visible:underline focus-visible:outline-none disabled:cursor-default',
                completed && 'text-muted-foreground line-through',
              )}
            >
              <span className="mr-1.5 text-xs text-muted-foreground tabular-nums">
                {index + 1}.
              </span>
              {task.title}
            </button>
            {current && (
              <span className="mt-0.5 shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                Сейчас
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
