import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { StopwatchContext, type StopwatchContextValue } from '@/hooks/use-stopwatch'
import {
  INITIAL_STOPWATCH_STATE,
  loadStopwatchState,
  saveStopwatchState,
  type StopwatchState,
} from '@/lib/stopwatch'

export function StopwatchProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StopwatchState>(() => loadStopwatchState())
  const [now, setNow] = useState<number>(() => Date.now())

  useEffect(() => {
    saveStopwatchState(state)
  }, [state])

  useEffect(() => {
    if (state.status !== 'running') return

    const tick = () => setNow(Date.now())
    tick()
    const intervalId = window.setInterval(tick, 250)
    return () => window.clearInterval(intervalId)
  }, [state.status, state.startedAt])

  const elapsedMs =
    state.status === 'running' && state.startedAt !== null
      ? state.elapsedMs + Math.max(0, now - state.startedAt)
      : state.elapsedMs

  const start = useCallback(() => {
    const nowMs = Date.now()
    setNow(nowMs)
    setState((current) =>
      current.status === 'running'
        ? current
        : { ...current, status: 'running', startedAt: nowMs },
    )
  }, [])

  const pause = useCallback(() => {
    const nowMs = Date.now()
    setState((current) => {
      if (current.status !== 'running') return current
      const elapsed =
        current.elapsedMs +
        (current.startedAt !== null ? Math.max(0, nowMs - current.startedAt) : 0)
      return { status: 'paused', startedAt: null, elapsedMs: elapsed }
    })
  }, [])

  const reset = useCallback(() => {
    setState(INITIAL_STOPWATCH_STATE)
  }, [])

  const value = useMemo<StopwatchContextValue>(
    () => ({ status: state.status, elapsedMs, start, pause, reset }),
    [state.status, elapsedMs, start, pause, reset],
  )

  return <StopwatchContext.Provider value={value}>{children}</StopwatchContext.Provider>
}
