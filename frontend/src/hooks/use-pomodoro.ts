import { createContext, useContext } from 'react'

import type {
  PomodoroSession,
  PomodoroSettings,
  PomodoroTimerState,
} from '@/lib/pomodoro'

export type PomodoroContextValue = {
  settings: PomodoroSettings
  updateSettings: (next: PomodoroSettings) => Promise<void>
  timer: PomodoroTimerState
  remainingMs: number
  progress: number
  sessions: PomodoroSession[]
  todayFocus: { count: number; totalSeconds: number }
  start: () => void
  pause: () => void
  resume: () => void
  reset: () => void
  skip: () => void
  selectTask: (taskId: string | null) => void
  startFocus: (taskId: string | null) => void
}

export const PomodoroContext = createContext<PomodoroContextValue | null>(null)

export function usePomodoro(): PomodoroContextValue {
  const context = useContext(PomodoroContext)
  if (!context) throw new Error('usePomodoro must be used inside PomodoroProvider')
  return context
}
