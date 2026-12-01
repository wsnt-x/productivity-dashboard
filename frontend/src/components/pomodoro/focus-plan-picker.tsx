import { Checkbox } from '@/components/ui/checkbox'
import type { Task } from '@/lib/tasks'
import { cn } from '@/lib/utils'

type FocusPlanPickerProps = {
  tasks: Task[]
  selectedIds: string[]
  onChange: (taskIds: string[]) => void
  className?: string
  emptyMessage?: string
}

/** Checklist used to assemble the task list of a focus block. */
export function FocusPlanPicker({
  tasks,
  selectedIds,
  onChange,
  className,
  emptyMessage = 'Активных задач нет.',
}: FocusPlanPickerProps) {
  const selected = new Set(selectedIds)

  function toggle(taskId: string) {
    onChange(
      selected.has(taskId)
        ? selectedIds.filter((id) => id !== taskId)
        : [...selectedIds, taskId],
    )
  }

  if (tasks.length === 0) {
    return (
      <p
        className={cn(
          'rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground',
          className,
        )}
      >
        {emptyMessage}
      </p>
    )
  }

  return (
    <div
      role="group"
      aria-label="Задачи для блока фокуса"
      className={cn(
        'flex flex-col gap-0.5 overflow-y-auto rounded-lg border border-border bg-background p-1',
        className,
      )}
    >
      {tasks.map((task) => {
        const isSelected = selected.has(task.id)

        return (
          <div
            key={task.id}
            className={cn(
              'flex items-start gap-2.5 rounded-md px-2 py-1.5 transition-colors',
              isSelected ? 'bg-accent' : 'hover:bg-muted',
            )}
          >
            <Checkbox
              className="mt-0.5"
              checked={isSelected}
              onCheckedChange={() => toggle(task.id)}
              aria-label={
                isSelected
                  ? `Убрать задачу «${task.title}» из плана`
                  : `Добавить задачу «${task.title}» в план`
              }
            />
            <button
              type="button"
              title={task.title}
              onClick={() => toggle(task.id)}
              className="min-w-0 flex-1 text-left text-sm break-words focus-visible:underline focus-visible:outline-none"
            >
              {task.title}
              {task.category && (
                <span className="ml-2 text-xs text-muted-foreground">{task.category}</span>
              )}
            </button>
          </div>
        )
      })}
    </div>
  )
}
