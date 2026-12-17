export const TIMER_MODES = ['pomodoro', 'stopwatch'] as const
export type TimerMode = (typeof TIMER_MODES)[number]

export const TIMER_MODE_STORAGE_KEY = 'dayflow.timer-mode.v1'

export function isTimerMode(value: unknown): value is TimerMode {
  return TIMER_MODES.includes(value as TimerMode)
}

export function getStoredTimerMode(): TimerMode {
  try {
    const stored = window.localStorage.getItem(TIMER_MODE_STORAGE_KEY)
    return isTimerMode(stored) ? stored : 'pomodoro'
  } catch {
    return 'pomodoro'
  }
}

export function storeTimerMode(mode: TimerMode): void {
  try {
    window.localStorage.setItem(TIMER_MODE_STORAGE_KEY, mode)
  } catch {
    // Private browsing or blocked storage: the mode still applies for this session.
  }
}
