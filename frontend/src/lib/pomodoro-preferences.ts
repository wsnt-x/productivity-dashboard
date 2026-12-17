import { readStorage, writeStorage } from '@/lib/local-storage'
import {
  DEFAULT_POMODORO_SOUND,
  isPomodoroSound,
  type PomodoroSound,
} from '@/lib/pomodoro-sound'

export const POMODORO_PREFERENCES_KEY = 'dayflow.pomodoro.preferences.v1'

export type PomodoroPreferences = {
  /** Starts the next phase automatically when the current interval ends. */
  autoStartNextPhase: boolean
  /** Plays a short chime when a focus or break interval ends. */
  soundEnabled: boolean
  /** Which synthesized sound plays on phase changes. */
  soundId: PomodoroSound
  /** Chime volume from 0 to 100. */
  soundVolume: number
  /** Prevents the screen from turning off while the timer is running. */
  keepScreenAwake: boolean
}

export const DEFAULT_POMODORO_PREFERENCES: PomodoroPreferences = {
  autoStartNextPhase: true,
  soundEnabled: true,
  soundId: DEFAULT_POMODORO_SOUND,
  soundVolume: 80,
  keepScreenAwake: false,
}

export function loadPomodoroPreferences(): PomodoroPreferences {
  const stored = readStorage(POMODORO_PREFERENCES_KEY)
  if (typeof stored !== 'object' || stored === null) {
    return DEFAULT_POMODORO_PREFERENCES
  }

  const candidate = stored as Partial<PomodoroPreferences>
  const soundVolume =
    typeof candidate.soundVolume === 'number' && Number.isFinite(candidate.soundVolume)
      ? Math.min(100, Math.max(0, Math.round(candidate.soundVolume)))
      : DEFAULT_POMODORO_PREFERENCES.soundVolume

  return {
    autoStartNextPhase:
      typeof candidate.autoStartNextPhase === 'boolean'
        ? candidate.autoStartNextPhase
        : DEFAULT_POMODORO_PREFERENCES.autoStartNextPhase,
    soundEnabled:
      typeof candidate.soundEnabled === 'boolean'
        ? candidate.soundEnabled
        : DEFAULT_POMODORO_PREFERENCES.soundEnabled,
    soundId: isPomodoroSound(candidate.soundId)
      ? candidate.soundId
      : DEFAULT_POMODORO_PREFERENCES.soundId,
    soundVolume,
    keepScreenAwake:
      typeof candidate.keepScreenAwake === 'boolean'
        ? candidate.keepScreenAwake
        : DEFAULT_POMODORO_PREFERENCES.keepScreenAwake,
  }
}

export function savePomodoroPreferences(preferences: PomodoroPreferences): void {
  writeStorage(POMODORO_PREFERENCES_KEY, preferences)
}
