import { createContext, useContext } from 'react'

import type {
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
  todayFocus: { count: number; totalSeconds: number }
  start: () => void
  pause: () => void
  resume: () => void
  reset: () => void
  /** Restarts the current interval from its full duration without starting it. */
  restartCurrentTimer: () => void
  /** Restarts the whole focus block from the first task without starting it. */
  restartSession: (taskIds: string[]) => void
  /** Skips to the next phase without auto-starting (used by dev tests). */
  skip: () => void
  /** Ends the current break and moves back to focus (auto-start follows preferences). */
  skipBreak: () => void
  /** Replaces the task list of the current focus block (idle only). */
  selectPlan: (taskIds: string[]) => void
  /** Makes another task from the block the current one. */
  selectPlanTask: (taskId: string) => void
  /** Removes a deleted task from the current focus block plan. */
  removeTaskFromPlan: (taskId: string) => void
  /** Starts a fresh focus block with the given task list. */
  startFocus: (taskIds: string[]) => void
}

export const PomodoroContext = createContext<PomodoroContextValue | null>(null)

export function usePomodoro(): PomodoroContextValue {
  const context = useContext(PomodoroContext)
  if (!context) throw new Error('usePomodoro must be used inside PomodoroProvider')
  return context
}
