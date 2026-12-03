import { createContext, useContext } from 'react'

import type {
  PomodoroSession,
  PomodoroSettings,
  PomodoroTimerState,
} from '@/lib/pomodoro'
import type { PomodoroPreferences } from '@/lib/pomodoro-preferences'

export type PomodoroContextValue = {
  settings: PomodoroSettings
  updateSettings: (next: PomodoroSettings) => Promise<void>
  preferences: PomodoroPreferences
  updatePreferences: (patch: Partial<PomodoroPreferences>) => void
  timer: PomodoroTimerState
  remainingMs: number
  progress: number
  sessions: PomodoroSession[]
  todayFocus: { count: number; totalSeconds: number }
  /** Clears the in-memory session history after the statistics reset. */
  clearSessions: () => void
  start: () => void
  pause: () => void
  resume: () => void
  reset: () => void
  skip: () => void
  /** Replaces the task list of the current focus block (idle only). */
  selectPlan: (taskIds: string[]) => void
  /** Makes another task from the block the current one. */
  selectPlanTask: (taskId: string) => void
  /** Starts a fresh focus block with the given task list. */
  startFocus: (taskIds: string[]) => void
}

export const PomodoroContext = createContext<PomodoroContextValue | null>(null)

export function usePomodoro(): PomodoroContextValue {
  const context = useContext(PomodoroContext)
  if (!context) throw new Error('usePomodoro must be used inside PomodoroProvider')
  return context
}
