import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { ru } from 'date-fns/locale'

import { PRIORITY_WEIGHT, type Task, type TaskPriority, type TaskStatus } from '@/lib/tasks'

export function toDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

export function formatDueDate(dueDate: string, now: Date = new Date()): string {
  const due = parseISO(dueDate)
  const today = parseISO(toDateKey(now))
  const diff = differenceInCalendarDays(due, today)

  if (diff === 0) return 'Сегодня'
  if (diff === 1) return 'Завтра'
  if (diff === -1) return 'Вчера'

  return format(due, due.getFullYear() === today.getFullYear() ? 'd MMM' : 'd MMM yyyy', {
    locale: ru,
  })
}

export function isOverdue(task: Task, now: Date = new Date()): boolean {
  if (task.status === 'completed' || task.dueDate === null) return false
  return task.dueDate < toDateKey(now)
}

export const TASK_SORTS = ['due_date', 'created_at', 'priority'] as const
export type TaskSort = (typeof TASK_SORTS)[number]

export const TASK_SORT_LABELS: Record<TaskSort, string> = {
  due_date: 'По дедлайну',
  created_at: 'По дате создания',
  priority: 'По приоритету',
}

export type TaskFilter = {
  query: string
  status: TaskStatus | 'all'
  priority: TaskPriority | 'all'
}

function matchesQuery(task: Task, query: string): boolean {
  const normalized = query.trim().toLowerCase()
  if (normalized === '') return true

  return [task.title, task.description, task.category ?? ''].some((field) =>
    field.toLowerCase().includes(normalized),
  )
}

function compareDueDates(a: Task, b: Task): number {
  if (a.dueDate === b.dueDate) return 0
  if (a.dueDate === null) return 1
  if (b.dueDate === null) return -1
  return a.dueDate < b.dueDate ? -1 : 1
}

function byPriority(a: Task, b: Task): number {
  return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]
}

export function selectTasks(tasks: Task[], filter: TaskFilter, sort: TaskSort): Task[] {
  const filtered = tasks
    .filter((task) => filter.status === 'all' || task.status === filter.status)
    .filter((task) => filter.priority === 'all' || task.priority === filter.priority)
    .filter((task) => matchesQuery(task, filter.query))

  return [...filtered].sort((a, b) => {
    if (sort === 'created_at') {
      return b.createdAt.localeCompare(a.createdAt)
    }

    if (sort === 'priority') {
      return byPriority(a, b) || compareDueDates(a, b) || b.createdAt.localeCompare(a.createdAt)
    }

    return compareDueDates(a, b) || byPriority(a, b) || b.createdAt.localeCompare(a.createdAt)
  })
}

export type TaskOverview = {
  today: Task[]
  overdue: Task[]
  completedToday: Task[]
  active: Task[]
}

export function getTaskOverview(tasks: Task[], now: Date = new Date()): TaskOverview {
  const today = toDateKey(now)
  const active = tasks
    .filter((task) => task.status !== 'completed')
    .sort((a, b) => byPriority(a, b) || compareDueDates(a, b))

  return {
    today: active.filter((task) => task.dueDate === today),
    overdue: active.filter((task) => task.dueDate !== null && task.dueDate < today),
    completedToday: tasks.filter(
      (task) => task.completedAt !== null && toDateKey(parseISO(task.completedAt)) === today,
    ),
    active,
  }
}
