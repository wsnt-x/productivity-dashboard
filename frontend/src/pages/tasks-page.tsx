import { ListTodo, Plus, Search } from 'lucide-react'
import { useState } from 'react'

import { EmptyState } from '@/components/common/empty-state'
import { PageShell } from '@/components/common/page-shell'
import { SelectField, type SelectOption } from '@/components/common/select-field'
import { DeleteTaskDialog } from '@/components/tasks/delete-task-dialog'
import { TaskFormDialog } from '@/components/tasks/task-form-dialog'
import { TaskList } from '@/components/tasks/task-list'
import { TaskImporter } from '@/components/tasks/task-importer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTasks } from '@/hooks/use-tasks'
import {
  selectTasks,
  TASK_SORT_LABELS,
  TASK_SORTS,
  type TaskSort,
} from '@/lib/task-queries'
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskDraft,
  type TaskPriority,
  type TaskStatus,
} from '@/lib/tasks'

type StatusFilter = TaskStatus | 'all'
type PriorityFilter = TaskPriority | 'all'

const STATUS_FILTER_OPTIONS: SelectOption<StatusFilter>[] = [
  { value: 'all', label: 'Все статусы' },
  ...TASK_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
]

const PRIORITY_FILTER_OPTIONS: SelectOption<PriorityFilter>[] = [
  { value: 'all', label: 'Все приоритеты' },
  ...TASK_PRIORITIES.map((priority) => ({ value: priority, label: PRIORITY_LABELS[priority] })),
]

const SORT_OPTIONS: SelectOption<TaskSort>[] = TASK_SORTS.map((sort) => ({
  value: sort,
  label: TASK_SORT_LABELS[sort],
}))

export function TasksPage() {
  const { tasks, createTask, updateTask, deleteTask, toggleTask } = useTasks()

  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [priority, setPriority] = useState<PriorityFilter>('all')
  const [sort, setSort] = useState<TaskSort>('due_date')

  const [isFormOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)

  const visibleTasks = selectTasks(tasks, { query, status, priority }, sort)
  const categories = Array.from(
    new Set(tasks.flatMap((task) => (task.category ? [task.category] : []))),
  ).sort((a, b) => a.localeCompare(b, 'ru'))

  const hasFilters = query.trim() !== '' || status !== 'all' || priority !== 'all'

  function openCreateDialog() {
    setEditingTask(null)
    setFormOpen(true)
  }

  function openEditDialog(task: Task) {
    setEditingTask(task)
    setFormOpen(true)
  }

  function handleSubmit(draft: TaskDraft) {
    if (editingTask) {
      updateTask(editingTask.id, draft)
    } else {
      createTask(draft)
    }
    setEditingTask(null)
  }

  function resetFilters() {
    setQuery('')
    setStatus('all')
    setPriority('all')
  }

  return (
    <PageShell
      title="Tasks"
      description="Создавайте задачи, задавайте приоритеты и дедлайны, отмечайте выполнение."
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Поиск задач"
              placeholder="Поиск по названию или категории"
              className="h-9 bg-card pl-8"
            />
          </div>
          <Button onClick={openCreateDialog} className="w-full sm:w-auto">
            <Plus />
            Новая задача
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SelectField
            value={status}
            options={STATUS_FILTER_OPTIONS}
            onValueChange={setStatus}
            aria-label="Фильтр по статусу"
            className="w-full sm:w-40"
          />
          <SelectField
            value={priority}
            options={PRIORITY_FILTER_OPTIONS}
            onValueChange={setPriority}
            aria-label="Фильтр по приоритету"
            className="w-full sm:w-40"
          />
          <SelectField
            value={sort}
            options={SORT_OPTIONS}
            onValueChange={setSort}
            aria-label="Сортировка задач"
            className="w-full sm:w-44"
          />
          <p className="text-xs text-muted-foreground sm:ml-auto">
            {visibleTasks.length} из {tasks.length}
          </p>
        </div>
      </div>

      <TaskImporter />

      <section aria-labelledby="task-list-heading" className="flex flex-col gap-3">
        <h2 id="task-list-heading" className="sr-only">
          Список задач
        </h2>

        {tasks.length === 0 ? (
          <EmptyState
            icon={ListTodo}
            title="Пока нет задач"
            description="Создайте первую задачу — она сохранится в браузере и появится на Dashboard."
            action={
              <Button onClick={openCreateDialog}>
                <Plus />
                Создать задачу
              </Button>
            }
          />
        ) : visibleTasks.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Ничего не найдено"
            description="Попробуйте изменить запрос или сбросить фильтры."
            action={
              hasFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  Сбросить фильтры
                </Button>
              ) : null
            }
          />
        ) : (
          <TaskList
            tasks={visibleTasks}
            onToggle={toggleTask}
            onEdit={openEditDialog}
            onDelete={setDeletingTask}
          />
        )}
      </section>

      <TaskFormDialog
        open={isFormOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingTask(null)
        }}
        task={editingTask}
        categories={categories}
        onSubmit={handleSubmit}
      />

      <DeleteTaskDialog
        task={deletingTask}
        onCancel={() => setDeletingTask(null)}
        onConfirm={() => {
          if (deletingTask) deleteTask(deletingTask.id)
          setDeletingTask(null)
        }}
      />
    </PageShell>
  )
}
