import { readStorage, writeStorage } from '@/lib/local-storage'
import {
  POMODORO_PHASES,
  type PomodoroPhase,
  type PomodoroTimerState,
  type PomodoroTimerStatus,
} from '@/lib/pomodoro'

export const POMODORO_TIMER_KEY = 'dayflow.pomodoro.timer.v1'

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isPhase(value: unknown): value is PomodoroPhase {
  return POMODORO_PHASES.includes(value as PomodoroPhase)
}

function isTimerStatus(value: unknown): value is PomodoroTimerStatus {
  return value === 'idle' || value === 'running' || value === 'paused'
}

export function loadTimer(): PomodoroTimerState | null {
  const stored = readStorage(POMODORO_TIMER_KEY)
  if (typeof stored !== 'object' || stored === null) return null

  const timer = stored as Partial<PomodoroTimerState>
  const isValid =
    isPhase(timer.phase) &&
    isTimerStatus(timer.status) &&
    (timer.endsAt === null || isFiniteNumber(timer.endsAt)) &&
    isFiniteNumber(timer.remainingMs) &&
    timer.remainingMs >= 0 &&
    isFiniteNumber(timer.durationMs) &&
    timer.durationMs > 0 &&
    (timer.startedAt === null || isFiniteNumber(timer.startedAt)) &&
    (timer.taskId === null || typeof timer.taskId === 'string') &&
    isFiniteNumber(timer.focusStreak) &&
    timer.focusStreak >= 0

  if (!isValid) return null

  return {
    phase: timer.phase as PomodoroPhase,
    status: timer.status as PomodoroTimerStatus,
    endsAt: timer.endsAt as number | null,
    remainingMs: timer.remainingMs as number,
    durationMs: timer.durationMs as number,
    startedAt: timer.startedAt as number | null,
    taskId: timer.taskId as string | null,
    focusStreak: timer.focusStreak as number,
  }
}

export function saveTimer(timer: PomodoroTimerState): void {
  writeStorage(POMODORO_TIMER_KEY, timer)
}
