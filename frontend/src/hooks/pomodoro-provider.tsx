import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { BackendError } from '@/components/common/backend-error'
import { PageLoading } from '@/components/common/page-loading'
import { PomodoroContext, type PomodoroContextValue } from '@/hooks/use-pomodoro'
import { useWakeLock } from '@/hooks/use-wake-lock'
import {
  fetchPomodoroSessions,
  fetchPomodoroSettings,
  savePomodoroSession,
  savePomodoroSettings,
} from '@/lib/api'
import {
  completePhase,
  formatClock,
  getTodayFocusStats,
  phaseDurationMs,
  PHASE_LABELS,
  recoverTimer,
  skipPhase,
  type PomodoroSession,
  type PomodoroSettings,
  type PomodoroTimerState,
} from '@/lib/pomodoro'
import {
  loadPomodoroPreferences,
  savePomodoroPreferences,
  type PomodoroPreferences,
} from '@/lib/pomodoro-preferences'
import { loadTimer, saveTimer } from '@/lib/pomodoro-storage'
import { playPomodoroChime, primePomodoroSound } from '@/lib/pomodoro-sound'
import {
  POMODORO_SESSIONS_QUERY_KEY,
  POMODORO_SETTINGS_QUERY_KEY,
} from '@/lib/query-keys'

function mergeSessions(base: PomodoroSession[], extra: PomodoroSession[]): PomodoroSession[] {
  const merged = [...base]
  for (const session of extra) {
    if (!merged.some((item) => item.id === session.id)) merged.push(session)
  }
  return merged.sort((a, b) => a.startedAt.localeCompare(b.startedAt))
}

export function PomodoroProvider({ children }: { children: ReactNode }) {
  const settingsQuery = useQuery({
    queryKey: POMODORO_SETTINGS_QUERY_KEY,
    queryFn: fetchPomodoroSettings,
  })
  const sessionsQuery = useQuery({
    queryKey: POMODORO_SESSIONS_QUERY_KEY,
    queryFn: fetchPomodoroSessions,
  })

  if (settingsQuery.isError || sessionsQuery.isError) {
    return (
      <BackendError
        onRetry={() => {
          void settingsQuery.refetch()
          void sessionsQuery.refetch()
        }}
      />
    )
  }

  if (settingsQuery.isPending || sessionsQuery.isPending) {
    return <PageLoading />
  }

  return (
    <PomodoroStateProvider
      initialSettings={settingsQuery.data}
      initialSessions={sessionsQuery.data}
    >
      {children}
    </PomodoroStateProvider>
  )
}

type PomodoroStateProviderProps = {
  initialSettings: PomodoroSettings
  initialSessions: PomodoroSession[]
  children: ReactNode
}

function PomodoroStateProvider({
  initialSettings,
  initialSessions,
  children,
}: PomodoroStateProviderProps) {
  const queryClient = useQueryClient()
  const [settings, setSettings] = useState<PomodoroSettings>(initialSettings)
  const [preferences, setPreferences] = useState<PomodoroPreferences>(loadPomodoroPreferences)
  const [recovered] = useState(() => {
    const nowMs = Date.now()
    // Reloading the page must not resume or auto-start the countdown.
    const result = recoverTimer(loadTimer(), initialSettings, nowMs, false)
    if (result.timer.status !== 'running') return result

    const timer: PomodoroTimerState = {
      ...result.timer,
      status: 'paused',
      remainingMs:
        result.timer.endsAt !== null
          ? Math.max(0, result.timer.endsAt - nowMs)
          : result.timer.remainingMs,
      endsAt: null,
    }
    return { ...result, timer }
  })
  const [timer, setTimer] = useState<PomodoroTimerState>(recovered.timer)
  const [sessions, setSessions] = useState<PomodoroSession[]>(() =>
    mergeSessions(initialSessions, recovered.sessions),
  )
  const [now, setNow] = useState(() => Date.now())
  const recoveredSaved = useRef(false)

  useWakeLock(preferences.keepScreenAwake && timer.status === 'running')

  const persistSession = useCallback(
    async (session: PomodoroSession) => {
      try {
        const saved = await savePomodoroSession(session)
        queryClient.setQueryData<PomodoroSession[]>(
          POMODORO_SESSIONS_QUERY_KEY,
          (current) => mergeSessions(current ?? [], [saved]),
        )
      } catch (error) {
        console.error('Не удалось сохранить Pomodoro-сессию', error)
      }
    },
    [queryClient],
  )

  useEffect(() => {
    saveTimer(timer)
  }, [timer])

  // Sessions that finished while the app was closed must reach the API too.
  useEffect(() => {
    if (recoveredSaved.current) return
    recoveredSaved.current = true

    for (const session of recovered.sessions) {
      if (initialSessions.some((saved) => saved.id === session.id)) continue
      void persistSession(session)
    }
  }, [recovered.sessions, initialSessions, persistSession])

  useEffect(() => {
    if (timer.status !== 'running') return
    const endsAt = timer.endsAt
    if (endsAt === null) return

    const tick = () => {
      const current = Date.now()
      setNow(current)
      if (current < endsAt) return

      const result = completePhase(timer, settings, preferences.autoStartNextPhase)
      setTimer(result.timer)
      setSessions((currentSessions) =>
        currentSessions.some((session) => session.id === result.session.id)
          ? currentSessions
          : [...currentSessions, result.session],
      )
      void persistSession(result.session)
      if (preferences.soundEnabled) {
        playPomodoroChime(
          result.session.sessionType === 'focus' ? 'focus' : 'break',
          preferences.soundId,
          preferences.soundVolume,
        )
      }
    }

    tick()
    const intervalId = window.setInterval(tick, 500)
    return () => window.clearInterval(intervalId)
  }, [timer, settings, preferences, persistSession])

  const remainingMs =
    timer.status === 'running' && timer.endsAt !== null
      ? Math.max(0, timer.endsAt - now)
      : timer.remainingMs

  useEffect(() => {
    if (timer.status === 'running') {
      document.title = `${formatClock(remainingMs)} · ${PHASE_LABELS[timer.phase]} — Dayflow`
    } else if (timer.status === 'paused') {
      document.title = `Пауза · ${formatClock(timer.remainingMs)} — Dayflow`
    } else {
      document.title = 'Dayflow'
    }

    return () => {
      document.title = 'Dayflow'
    }
  }, [timer.status, timer.phase, timer.remainingMs, remainingMs])

  const start = useCallback(() => {
    primePomodoroSound()
    setTimer((current) => {
      if (current.status !== 'idle') return current

      const nowMs = Date.now()
      const duration =
        current.remainingMs > 0 ? current.remainingMs : phaseDurationMs(current.phase, settings)

      return {
        ...current,
        status: 'running',
        endsAt: nowMs + duration,
        remainingMs: duration,
        durationMs: duration,
        startedAt: nowMs,
      }
    })
  }, [settings])

  const pause = useCallback(() => {
    setTimer((current) => {
      if (current.status !== 'running' || current.endsAt === null) return current

      return {
        ...current,
        status: 'paused',
        endsAt: null,
        remainingMs: Math.max(0, current.endsAt - Date.now()),
      }
    })
  }, [])

  const resume = useCallback(() => {
    primePomodoroSound()
    setTimer((current) => {
      if (current.status !== 'paused') return current

      return {
        ...current,
        status: 'running',
        endsAt: Date.now() + current.remainingMs,
      }
    })
  }, [])

  const reset = useCallback(() => {
    setTimer((current) => ({
      ...current,
      status: 'idle',
      endsAt: null,
      startedAt: null,
      remainingMs: phaseDurationMs(current.phase, settings),
      durationMs: phaseDurationMs(current.phase, settings),
    }))
  }, [settings])

  const restartCurrentTimer = useCallback(() => {
    setTimer((current) => {
      const duration = phaseDurationMs(current.phase, settings)
      return {
        ...current,
        status: 'idle',
        endsAt: null,
        remainingMs: duration,
        durationMs: duration,
        startedAt: null,
      }
    })
  }, [settings])

  const restartSession = useCallback(
    (taskIds: string[]) => {
      const duration = phaseDurationMs('focus', settings)
      const next: PomodoroTimerState = {
        phase: 'focus',
        status: 'idle',
        endsAt: null,
        remainingMs: duration,
        durationMs: duration,
        startedAt: null,
        taskIds: Array.from(new Set(taskIds)),
        taskIndex: 0,
        focusStreak: 0,
      }
      setTimer(next)
    },
    [settings],
  )

  const skip = useCallback(() => {
    if (timer.status === 'idle') {
      const phase = timer.phase === 'focus' ? 'short_break' : 'focus'
      const duration = phaseDurationMs(phase, settings)

      setTimer((current) => ({
        ...current,
        phase,
        status: 'idle',
        endsAt: null,
        startedAt: null,
        remainingMs: duration,
        durationMs: duration,
      }))
      return
    }

    const result = skipPhase(timer, settings)
    setTimer(result.timer)
    setSessions((current) =>
      current.some((session) => session.id === result.session.id)
        ? current
        : [...current, result.session],
    )
    void persistSession(result.session)
  }, [timer, settings, persistSession])

  const skipBreak = useCallback(() => {
    if (timer.phase === 'focus') return

    const nowMs = Date.now()
    const duration = phaseDurationMs('focus', settings)
    const autoStart = preferences.autoStartNextPhase

    if (timer.status === 'idle') {
      const blockFinished = timer.phase === 'long_break'
      if (autoStart) {
        primePomodoroSound()
        setNow(nowMs)
      }

      setTimer({
        ...timer,
        phase: 'focus',
        status: autoStart ? 'running' : 'idle',
        endsAt: autoStart ? nowMs + duration : null,
        remainingMs: duration,
        durationMs: duration,
        startedAt: autoStart ? nowMs : null,
        taskIds: blockFinished ? [] : timer.taskIds,
        taskIndex: blockFinished ? 0 : timer.taskIndex,
        focusStreak: blockFinished ? 0 : timer.focusStreak,
      })
      return
    }

    const result = skipPhase(timer, settings, nowMs)
    let nextTimer = result.timer

    if (autoStart) {
      primePomodoroSound()
      setNow(nowMs)
      nextTimer = {
        ...nextTimer,
        status: 'running',
        endsAt: nowMs + duration,
        remainingMs: duration,
        durationMs: duration,
        startedAt: nowMs,
      }
    }

    setTimer(nextTimer)
    setSessions((current) =>
      current.some((session) => session.id === result.session.id)
        ? current
        : [...current, result.session],
    )
    void persistSession(result.session)
  }, [timer, settings, preferences.autoStartNextPhase, persistSession])

  const selectPlan = useCallback((taskIds: string[]) => {
    setTimer((current) => {
      if (current.status !== 'idle') return current

      return {
        ...current,
        taskIds: Array.from(new Set(taskIds)),
        taskIndex: 0,
        // Any change to the block plan starts a fresh 4-session cycle.
        focusStreak: 0,
      }
    })
  }, [])

  const selectPlanTask = useCallback((taskId: string) => {
    setTimer((current) => {
      const index = current.taskIds.indexOf(taskId)
      if (index !== -1) return { ...current, taskIndex: index }

      // Tasks created while a block is running can be added to the end of the
      // plan without interrupting the current interval.
      return {
        ...current,
        taskIds: [...current.taskIds, taskId],
        taskIndex: current.taskIds.length,
      }
    })
  }, [])

  const removeTaskFromPlan = useCallback((taskId: string) => {
    setTimer((current) => {
      const index = current.taskIds.indexOf(taskId)
      if (index === -1) return current

      const taskIds = current.taskIds.filter((id) => id !== taskId)
      if (taskIds.length === 0) return { ...current, taskIds, taskIndex: 0 }

      const taskIndex =
        index < current.taskIndex
          ? current.taskIndex - 1
          : index === current.taskIndex
            ? Math.min(current.taskIndex, taskIds.length - 1)
            : current.taskIndex
      return { ...current, taskIds, taskIndex }
    })
  }, [])

  const startFocus = useCallback(
    (taskIds: string[]) => {
      primePomodoroSound()
      const nowMs = Date.now()
      const duration = phaseDurationMs('focus', settings)

      setTimer({
        phase: 'focus',
        status: 'running',
        endsAt: nowMs + duration,
        remainingMs: duration,
        durationMs: duration,
        startedAt: nowMs,
        taskIds: Array.from(new Set(taskIds)),
        taskIndex: 0,
        focusStreak: 0,
      })
    },
    [settings],
  )

  const updateSettings = useCallback(async (next: PomodoroSettings) => {
    const saved = await savePomodoroSettings(next)
    setSettings(saved)
    setTimer((current) =>
      current.status === 'idle'
        ? {
            ...current,
            remainingMs: phaseDurationMs(current.phase, saved),
            durationMs: phaseDurationMs(current.phase, saved),
          }
        : current,
    )
  }, [])

  const updatePreferences = useCallback((patch: Partial<PomodoroPreferences>) => {
    setPreferences((current) => {
      const next = { ...current, ...patch }
      savePomodoroPreferences(next)
      return next
    })
  }, [])

  const todayFocus = useMemo(() => getTodayFocusStats(sessions), [sessions])
  const progress = Math.min(1, Math.max(0, 1 - remainingMs / timer.durationMs))

  const value = useMemo<PomodoroContextValue>(
    () => ({
      settings,
      updateSettings,
      preferences,
      updatePreferences,
      timer,
      remainingMs,
      progress,
      todayFocus,
      start,
      pause,
      resume,
      reset,
      restartCurrentTimer,
      restartSession,
      skip,
      skipBreak,
      selectPlan,
      selectPlanTask,
      removeTaskFromPlan,
      startFocus,
    }),
    [
      settings,
      updateSettings,
      preferences,
      updatePreferences,
      timer,
      remainingMs,
      progress,
      todayFocus,
      start,
      pause,
      resume,
      reset,
      restartCurrentTimer,
      restartSession,
      skip,
      skipBreak,
      selectPlan,
      selectPlanTask,
      removeTaskFromPlan,
      startFocus,
    ],
  )

  return <PomodoroContext.Provider value={value}>{children}</PomodoroContext.Provider>
}
