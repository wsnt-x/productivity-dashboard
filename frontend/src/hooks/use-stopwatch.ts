import { createContext, useContext } from 'react'

import type { StopwatchStatus } from '@/lib/stopwatch'

export type StopwatchContextValue = {
  status: StopwatchStatus
  elapsedMs: number
  start: () => void
  pause: () => void
  reset: () => void
}

export const StopwatchContext = createContext<StopwatchContextValue | null>(null)

export function useStopwatch(): StopwatchContextValue {
  const context = useContext(StopwatchContext)
  if (!context) throw new Error('useStopwatch must be used inside StopwatchProvider')
  return context
}
