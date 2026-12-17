import { readStorage, writeStorage } from '@/lib/local-storage'

export const STOPWATCH_STORAGE_KEY = 'dayflow.stopwatch.v1'

export type StopwatchStatus = 'idle' | 'running' | 'paused'

export type StopwatchState = {
  status: StopwatchStatus
  startedAt: number | null
  elapsedMs: number
}

export const INITIAL_STOPWATCH_STATE: StopwatchState = {
  status: 'idle',
  startedAt: null,
  elapsedMs: 0,
}

function isStopwatchStatus(value: unknown): value is StopwatchStatus {
  return value === 'idle' || value === 'running' || value === 'paused'
}

/** Loads persisted stopwatch state; a running stopwatch is paused on reload. */
export function loadStopwatchState(now = Date.now()): StopwatchState {
  const stored = readStorage(STOPWATCH_STORAGE_KEY)
  if (typeof stored !== 'object' || stored === null) {
    return INITIAL_STOPWATCH_STATE
  }

  const candidate = stored as Partial<StopwatchState>
  const status = isStopwatchStatus(candidate.status) ? candidate.status : 'idle'
  const elapsedMs =
    typeof candidate.elapsedMs === 'number' &&
    Number.isFinite(candidate.elapsedMs) &&
    candidate.elapsedMs >= 0
      ? candidate.elapsedMs
      : 0
  const startedAt =
    typeof candidate.startedAt === 'number' && Number.isFinite(candidate.startedAt)
      ? candidate.startedAt
      : null

  if (status === 'running' && startedAt !== null) {
    return {
      status: 'paused',
      startedAt: null,
      elapsedMs: elapsedMs + Math.max(0, now - startedAt),
    }
  }

  if (status === 'running') {
    return { status: 'paused', startedAt: null, elapsedMs }
  }

  return {
    status,
    startedAt: null,
    elapsedMs,
  }
}

export function saveStopwatchState(state: StopwatchState): void {
  writeStorage(STOPWATCH_STORAGE_KEY, state)
}

/** Formats a stopwatch value as MM:SS, switching to HH:MM:SS after an hour. */
export function formatStopwatch(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (value: number) => String(value).padStart(2, '0')

  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`
}
