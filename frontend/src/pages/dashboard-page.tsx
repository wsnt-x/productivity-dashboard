import { AlertTriangle, ArrowRight, CalendarCheck, CheckCircle2, ListChecks, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { PageShell } from '@/components/common/page-shell'
import { StatCard } from '@/components/common/stat-card'
import { PomodoroCard } from '@/components/pomodoro/pomodoro-card'
import { DeleteTaskDialog } from '@/components/tasks/delete-task-dialog'
import { TaskFormDialog } from '@/components/tasks/task-form-dialog'
import { TaskList } from '@/components/tasks/task-list'
import { Button } from '@/components/ui/button'
import { useTasks } from '@/hooks/use-tasks'
import { getTaskOverview } from '@/lib/task-queries'
import type { Task, TaskDraft } from '@/lib/tasks'

function greeting(now: Date): string {
  const hour = now.getHours()
  if (hour < 5) return 'Доброй ночи'
  if (hour < 12) return 'Доброе утро'
  if (hour < 18) return 'Добрый день'
  return 'Добрый вечер'
}

export function DashboardPage() {
  const [now] = useState(() => new Date())
  const { tasks, createTask, updateTask, deleteTask, toggleTask } = useTasks()
  const overview = getTaskOverview(tasks, now)

  const [isFormOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)

  const categories = Array.from(
    new Set(tasks.flatMap((task) => (task.category ? [task.category] : []))),
  ).sort((a, b) => a.localeCompare(b, 'ru'))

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

  return (
    <PageShell
      title={`${greeting(now)}`}
      description="Вот что важно сегодня: задачи на день, просроченные дела и прогресс."
      actions={
        <Button onClick={openCreateDialog}>
          <Plus />
          Новая задача
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="На сегодня" value={overview.today.length} icon={CalendarCheck} />
        <StatCard
          label="Просрочено"
          value={overview.overdue.length}
          icon={AlertTriangle}
          tone="danger"
        />
        <StatCard
          label="Выполнено сегодня"
          value={overview.completedToday.length}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard label="Активные" value={overview.active.length} icon={ListChecks} />
      </div>

      <PomodoroCard tasks={tasks} />

      {overview.overdue.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="overdue-heading">
          <div className="flex items-center justify-between gap-2">
            <h2 id="overdue-heading" className="text-sm font-semibold">
              Просрочено
            </h2>
            <span className="text-xs text-muted-foreground">{overview.overdue.length}</span>
          </div>
          <TaskList
            tasks={overview.overdue}
            onToggle={toggleTask}
            onEdit={openEditDialog}
            onDelete={setDeletingTask}
          />
        </section>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="today-heading">
        <div className="flex items-center justify-between gap-2">
          <h2 id="today-heading" className="text-sm font-semibold">
            На сегодня
          </h2>
          <Link
            to="/tasks"
            className="inline-flex items-center gap-1 rounded-sm text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Все задачи
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {overview.today.length > 0 ? (
          <TaskList
            tasks={overview.today}
            onToggle={toggleTask}
            onEdit={openEditDialog}
            onDelete={setDeletingTask}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card px-6 py-8 text-center">
            <p className="text-sm font-medium">На сегодня задач нет</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Создайте задачу с дедлайном на сегодня или откройте список всех задач.
            </p>
            <Button variant="outline" size="sm" onClick={openCreateDialog} className="mt-1">
              <Plus />
              Создать задачу
            </Button>
          </div>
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
