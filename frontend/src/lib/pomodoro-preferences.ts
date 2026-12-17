import { readStorage, writeStorage } from '@/lib/local-storage'

export const POMODORO_PREFERENCES_KEY = 'dayflow.pomodoro.preferences.v1'

export type PomodoroPreferences = {
  /** Starts the next phase automatically when the current interval ends. */
  autoStartNextPhase: boolean
  /** Plays a short chime when a focus or break interval ends. */
  soundEnabled: boolean
  /** Prevents the screen from turning off while the timer is running. */
  keepScreenAwake: boolean
}

export const DEFAULT_POMODORO_PREFERENCES: PomodoroPreferences = {
  autoStartNextPhase: true,
  soundEnabled: true,
  keepScreenAwake: false,
}

export function loadPomodoroPreferences(): PomodoroPreferences {
  const stored = readStorage(POMODORO_PREFERENCES_KEY)
  if (typeof stored !== 'object' || stored === null) {
    return DEFAULT_POMODORO_PREFERENCES
  }

  const candidate = stored as Partial<PomodoroPreferences>
  return {
    autoStartNextPhase:
      typeof candidate.autoStartNextPhase === 'boolean'
        ? candidate.autoStartNextPhase
        : DEFAULT_POMODORO_PREFERENCES.autoStartNextPhase,
    soundEnabled:
      typeof candidate.soundEnabled === 'boolean'
        ? candidate.soundEnabled
        : DEFAULT_POMODORO_PREFERENCES.soundEnabled,
    keepScreenAwake:
      typeof candidate.keepScreenAwake === 'boolean'
        ? candidate.keepScreenAwake
        : DEFAULT_POMODORO_PREFERENCES.keepScreenAwake,
  }
}

export function savePomodoroPreferences(preferences: PomodoroPreferences): void {
  writeStorage(POMODORO_PREFERENCES_KEY, preferences)
}
