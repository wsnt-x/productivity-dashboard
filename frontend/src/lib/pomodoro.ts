import { format, parseISO } from 'date-fns'

export const POMODORO_PHASES = ['focus', 'short_break', 'long_break'] as const
export type PomodoroPhase = (typeof POMODORO_PHASES)[number]

export type PomodoroTimerStatus = 'idle' | 'running' | 'paused'

export const PHASE_LABELS: Record<PomodoroPhase, string> = {
  focus: 'Фокус',
  short_break: 'Короткий перерыв',
  long_break: 'Длинный перерыв',
}

export type PomodoroSettings = {
  workMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  sessionsBeforeLongBreak: number
}

export const DEFAULT_POMODORO_SETTINGS: PomodoroSettings = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
}

export type PomodoroTimerState = {
  phase: PomodoroPhase
  status: PomodoroTimerStatus
  /** Epoch ms when the running interval ends. */
  endsAt: number | null
  /** Remaining ms while idle or paused. */
  remainingMs: number
  /** Full duration of the current interval, fixed when it starts. */
  durationMs: number
  /** Epoch ms when the current interval was started. */
  startedAt: number | null
  /** Tasks selected for the focus block, in the order they will be worked on. */
  taskIds: string[]
  /** Index of the task the current interval is dedicated to. */
  taskIndex: number
  focusStreak: number
}

export type PomodoroSessionStatus = 'completed' | 'skipped'

export type PomodoroSession = {
  id: string
  sessionType: PomodoroPhase
  taskId: string | null
  startedAt: string
  endedAt: string
  durationSeconds: number
  plannedSeconds: number
  status: PomodoroSessionStatus
}

export function phaseDurationMs(phase: PomodoroPhase, settings: PomodoroSettings): number {
  const minutes =
    phase === 'focus'
      ? settings.workMinutes
      : phase === 'short_break'
        ? settings.shortBreakMinutes
        : settings.longBreakMinutes

  return Math.max(1, Math.round(minutes * 60)) * 1000
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/** Russian plural for the number of focus sessions in a block. */
export function sessionsWord(count: number): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return 'сессия'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'сессии'
  return 'сессий'
}

export function nextPhaseAfter(phase: PomodoroPhase, focusStreak: number, settings: PomodoroSettings): PomodoroPhase {
  if (phase !== 'focus') return 'focus'
  return focusStreak % settings.sessionsBeforeLongBreak === 0 ? 'long_break' : 'short_break'
}

export function initialTimer(
  settings: PomodoroSettings,
  taskIds: string[] = [],
): PomodoroTimerState {
  const duration = phaseDurationMs('focus', settings)
  return {
    phase: 'focus',
    status: 'idle',
    endsAt: null,
    remainingMs: duration,
    durationMs: duration,
    startedAt: null,
    taskIds,
    taskIndex: 0,
    focusStreak: 0,
  }
}

/** Task that the current interval is dedicated to. */
export function currentTaskId(timer: PomodoroTimerState): string | null {
  return timer.taskIds[timer.taskIndex] ?? null
}

function nextTaskIndex(timer: PomodoroTimerState): number {
  if (timer.taskIds.length === 0) return 0
  return Math.min(timer.taskIndex + 1, timer.taskIds.length - 1)
}

function buildSession(
  timer: PomodoroTimerState,
  settings: PomodoroSettings,
  endedAt: number,
  status: PomodoroSessionStatus,
  durationSeconds: number,
): PomodoroSession {
  const startedAt = timer.startedAt ?? endedAt - phaseDurationMs(timer.phase, settings)

  return {
    id: `${timer.phase}:${startedAt}`,
    sessionType: timer.phase,
    taskId: currentTaskId(timer),
    startedAt: new Date(startedAt).toISOString(),
    endedAt: new Date(endedAt).toISOString(),
    durationSeconds,
    plannedSeconds: Math.round(phaseDurationMs(timer.phase, settings) / 1000),
    status,
  }
}

type PhaseResult = {
  timer: PomodoroTimerState
  session: PomodoroSession
}

/** Completes the current interval exactly at its scheduled end and moves on. */
export function completePhase(
  timer: PomodoroTimerState,
  settings: PomodoroSettings,
  autoStartNextPhase = true,
): PhaseResult {
  const plannedMs = phaseDurationMs(timer.phase, settings)
  const endedAt = timer.endsAt ?? timer.startedAt ?? Date.now()
  const session = buildSession(timer, settings, endedAt, 'completed', Math.round(plannedMs / 1000))

  if (timer.phase === 'focus') {
    const focusStreak = timer.focusStreak + 1
    const phase = nextPhaseAfter('focus', focusStreak, settings)
    const duration = phaseDurationMs(phase, settings)

    return {
      session,
      timer: {
        phase,
        status: autoStartNextPhase ? 'running' : 'idle',
        endsAt: autoStartNextPhase ? endedAt + duration : null,
        remainingMs: duration,
        durationMs: duration,
        startedAt: autoStartNextPhase ? endedAt : null,
        taskIds: timer.taskIds,
        taskIndex: nextTaskIndex(timer),
        focusStreak,
      },
    }
  }

  const blockFinished = timer.phase === 'long_break'
  const duration = phaseDurationMs('focus', settings)

  return {
    session,
    timer: {
      phase: 'focus',
      status: autoStartNextPhase ? 'running' : 'idle',
      endsAt: autoStartNextPhase ? endedAt + duration : null,
      remainingMs: duration,
      durationMs: duration,
      startedAt: autoStartNextPhase ? endedAt : null,
      taskIds: blockFinished ? [] : timer.taskIds,
      taskIndex: blockFinished ? 0 : timer.taskIndex,
      focusStreak: blockFinished ? 0 : timer.focusStreak,
    },
  }
}

/** Ends the current interval early and moves on without auto-starting. */
export function skipPhase(timer: PomodoroTimerState, settings: PomodoroSettings, now = Date.now()): PhaseResult {
  const plannedMs = phaseDurationMs(timer.phase, settings)
  const startedAt = timer.startedAt ?? now
  const elapsedSeconds = Math.min(
    Math.round(plannedMs / 1000),
    Math.max(0, Math.round((now - startedAt) / 1000)),
  )
  const session = buildSession(timer, settings, now, 'skipped', elapsedSeconds)

  if (timer.phase === 'focus') {
    const phase: PomodoroPhase = 'short_break'
    const duration = phaseDurationMs(phase, settings)
    return {
      session,
      timer: {
        phase,
        status: 'idle',
        endsAt: null,
        remainingMs: duration,
        durationMs: duration,
        startedAt: null,
        taskIds: timer.taskIds,
        taskIndex: timer.taskIndex,
        focusStreak: timer.focusStreak,
      },
    }
  }

  const blockFinished = timer.phase === 'long_break'
  const duration = phaseDurationMs('focus', settings)
  return {
    session,
    timer: {
      phase: 'focus',
      status: 'idle',
      endsAt: null,
      remainingMs: duration,
      durationMs: duration,
      startedAt: null,
      taskIds: blockFinished ? [] : timer.taskIds,
      taskIndex: blockFinished ? 0 : timer.taskIndex,
      focusStreak: blockFinished ? 0 : timer.focusStreak,
    },
  }
}

/**
 * Restores the timer after a reload. Intervals that ended while the app was
 * closed are completed and their sessions are returned to be persisted.
 */
export function recoverTimer(
  stored: PomodoroTimerState | null,
  settings: PomodoroSettings,
  now = Date.now(),
  autoStartNextPhase = true,
): { timer: PomodoroTimerState; sessions: PomodoroSession[] } {
  if (!stored) return { timer: initialTimer(settings), sessions: [] }

  const sessions: PomodoroSession[] = []
  let timer = stored
  let guard = 0

  while (timer.status === 'running' && timer.endsAt !== null && timer.endsAt <= now && guard < 5) {
    const result = completePhase(timer, settings, autoStartNextPhase)
    sessions.push(result.session)
    timer = result.timer
    guard += 1
  }

  if (timer.status === 'idle' && timer.startedAt === null) {
    timer = {
      ...timer,
      remainingMs: phaseDurationMs(timer.phase, settings),
      durationMs: phaseDurationMs(timer.phase, settings),
    }
  }

  return { timer, sessions }
}

export function getSessionDateKey(session: PomodoroSession): string {
  return format(parseISO(session.endedAt), 'yyyy-MM-dd')
}

export function getTodayFocusStats(
  sessions: PomodoroSession[],
  now: Date = new Date(),
): { count: number; totalSeconds: number } {
  const today = format(now, 'yyyy-MM-dd')
  const focusSessions = sessions.filter(
    (session) =>
      session.sessionType === 'focus' &&
      session.status === 'completed' &&
      getSessionDateKey(session) === today,
  )

  return {
    count: focusSessions.length,
    totalSeconds: focusSessions.reduce((total, session) => total + session.durationSeconds, 0),
  }
}
