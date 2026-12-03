import { readStorage, writeStorage } from '@/lib/local-storage'

export const POMODORO_PREFERENCES_KEY = 'dayflow.pomodoro.preferences.v1'

export type PomodoroPreferences = {
  /** Starts the next phase automatically when the current interval ends. */
  autoStartNextPhase: boolean
  /** Plays a short chime when a focus or break interval ends. */
  soundEnabled: boolean
}

export const DEFAULT_POMODORO_PREFERENCES: PomodoroPreferences = {
  autoStartNextPhase: true,
  soundEnabled: true,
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
  }
}

export function savePomodoroPreferences(preferences: PomodoroPreferences): void {
  writeStorage(POMODORO_PREFERENCES_KEY, preferences)
}
