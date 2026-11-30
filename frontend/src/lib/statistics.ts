import { eachDayOfInterval, endOfDay, format, parseISO, startOfDay, subDays } from 'date-fns'
import { ru } from 'date-fns/locale'

import type { PomodoroSession } from '@/lib/pomodoro'
import type { Task } from '@/lib/tasks'

export const STATS_PERIODS = ['day', 'week', 'month'] as const
export type StatsPeriod = (typeof STATS_PERIODS)[number]

export const STATS_PERIOD_LABELS: Record<StatsPeriod, string> = {
  day: 'День',
  week: 'Неделя',
  month: 'Месяц',
}

export type StatsRange = {
  start: Date
  end: Date
}

export function getStatsRange(period: StatsPeriod, now: Date = new Date()): StatsRange {
  const end = endOfDay(now)
  if (period === 'day') return { start: startOfDay(now), end }

  const days = period === 'week' ? 7 : 30
  return { start: startOfDay(subDays(now, days - 1)), end }
}

function isInside(iso: string, range: StatsRange): boolean {
  const time = Date.parse(iso)
  return time >= range.start.getTime() && time <= range.end.getTime()
}

export function getFocusSessions(
  sessions: PomodoroSession[],
  range: StatsRange,
): PomodoroSession[] {
  return sessions.filter(
    (session) =>
      session.sessionType === 'focus' &&
      session.status === 'completed' &&
      isInside(session.endedAt, range),
  )
}

export type PeriodStats = {
  range: StatsRange
  focusSessions: PomodoroSession[]
  totalSeconds: number
  averageSeconds: number
  completedTasks: Task[]
  openTasks: Task[]
}

export function getPeriodStats(
  tasks: Task[],
  sessions: PomodoroSession[],
  period: StatsPeriod,
  now: Date = new Date(),
): PeriodStats {
  const range = getStatsRange(period, now)
  const focusSessions = getFocusSessions(sessions, range)
  const totalSeconds = focusSessions.reduce((total, session) => total + session.durationSeconds, 0)

  return {
    range,
    focusSessions,
    totalSeconds,
    averageSeconds:
      focusSessions.length === 0 ? 0 : Math.round(totalSeconds / focusSessions.length),
    completedTasks: tasks.filter((task) => task.completedAt && isInside(task.completedAt, range)),
    openTasks: tasks.filter((task) => task.status !== 'completed'),
  }
}

export type CategoryTotal = {
  category: string
  seconds: number
  share: number
}

export function getCategoryTotals(
  focusSessions: PomodoroSession[],
  tasks: Task[],
): CategoryTotal[] {
  const categoriesById = new Map(tasks.map((task) => [task.id, task.category]))
  const totals = new Map<string, number>()
  let total = 0

  for (const session of focusSessions) {
    const category =
      (session.taskId ? categoriesById.get(session.taskId) : null) || 'Без категории'
    totals.set(category, (totals.get(category) ?? 0) + session.durationSeconds)
    total += session.durationSeconds
  }

  return Array.from(totals, ([category, seconds]) => ({
    category,
    seconds,
    share: total === 0 ? 0 : seconds / total,
  })).sort((a, b) => b.seconds - a.seconds)
}

export type DayBucket = {
  key: string
  label: string
  focusSeconds: number
  completedTasks: number
}

export function getDayBuckets(
  period: StatsPeriod,
  tasks: Task[],
  sessions: PomodoroSession[],
  now: Date = new Date(),
): DayBucket[] {
  const range = getStatsRange(period, now)
  const days = eachDayOfInterval({ start: range.start, end: range.end })

  return days.map((day) => {
    const key = format(day, 'yyyy-MM-dd')
    const focusSeconds = sessions
      .filter(
        (session) =>
          session.sessionType === 'focus' &&
          session.status === 'completed' &&
          format(parseISO(session.endedAt), 'yyyy-MM-dd') === key,
      )
      .reduce((total, session) => total + session.durationSeconds, 0)

    return {
      key,
      label:
        period === 'week'
          ? format(day, 'EEEEEE', { locale: ru }).replace(/^./, (letter) =>
              letter.toUpperCase(),
            )
          : format(day, 'd'),
      focusSeconds,
      completedTasks: tasks.filter(
        (task) =>
          task.completedAt !== null &&
          format(parseISO(task.completedAt), 'yyyy-MM-dd') === key,
      ).length,
    }
  })
}

export function formatDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0 мин'
  const minutes = Math.max(1, Math.round(totalSeconds / 60))
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  if (hours === 0) return `${rest} мин`
  if (rest === 0) return `${hours} ч`
  return `${hours} ч ${rest} мин`
}
