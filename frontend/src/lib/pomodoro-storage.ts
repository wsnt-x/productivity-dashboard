import { readStorage, writeStorage } from '@/lib/local-storage'
import {
  POMODORO_PHASES,
  type PomodoroPhase,
  type PomodoroTimerState,
  type PomodoroTimerStatus,
} from '@/lib/pomodoro'

export const POMODORO_TIMER_KEY = 'dayflow.pomodoro.timer.v1'

type StoredTimer = Partial<PomodoroTimerState> & {
  /** Legacy single-task field kept for timers saved before focus blocks. */
  taskId?: unknown
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isPhase(value: unknown): value is PomodoroPhase {
  return POMODORO_PHASES.includes(value as PomodoroPhase)
}

function isTimerStatus(value: unknown): value is PomodoroTimerStatus {
  return value === 'idle' || value === 'running' || value === 'paused'
}

function readTaskIds(timer: StoredTimer): string[] | null {
  if (timer.taskIds !== undefined) {
    if (!Array.isArray(timer.taskIds) || !timer.taskIds.every((id) => typeof id === 'string')) {
      return null
    }
    return Array.from(new Set(timer.taskIds))
  }

  return typeof timer.taskId === 'string' ? [timer.taskId] : []
}

export function loadTimer(): PomodoroTimerState | null {
  const stored = readStorage(POMODORO_TIMER_KEY)
  if (typeof stored !== 'object' || stored === null) return null

  const timer = stored as StoredTimer
  const taskIds = readTaskIds(timer)
  if (taskIds === null) return null

  const isValid =
    isPhase(timer.phase) &&
    isTimerStatus(timer.status) &&
    (timer.endsAt === null || isFiniteNumber(timer.endsAt)) &&
    isFiniteNumber(timer.remainingMs) &&
    timer.remainingMs >= 0 &&
    isFiniteNumber(timer.durationMs) &&
    timer.durationMs > 0 &&
    (timer.startedAt === null || isFiniteNumber(timer.startedAt)) &&
    (timer.taskIndex === undefined || isFiniteNumber(timer.taskIndex)) &&
    isFiniteNumber(timer.focusStreak) &&
    timer.focusStreak >= 0

  if (!isValid) return null

  const maxTaskIndex = Math.max(0, taskIds.length - 1)
  const taskIndex = isFiniteNumber(timer.taskIndex)
    ? Math.min(Math.max(0, Math.floor(timer.taskIndex)), maxTaskIndex)
    : 0

  return {
    phase: timer.phase as PomodoroPhase,
    status: timer.status as PomodoroTimerStatus,
    endsAt: timer.endsAt as number | null,
    remainingMs: timer.remainingMs as number,
    durationMs: timer.durationMs as number,
    startedAt: timer.startedAt as number | null,
    taskIds,
    taskIndex,
    focusStreak: timer.focusStreak as number,
  }
}

export function saveTimer(timer: PomodoroTimerState): void {
  writeStorage(POMODORO_TIMER_KEY, timer)
}
