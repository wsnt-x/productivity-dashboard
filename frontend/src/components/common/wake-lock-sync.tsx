import { useFocusMode } from '@/hooks/use-focus-mode'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { useStopwatch } from '@/hooks/use-stopwatch'
import { useWakeLock } from '@/hooks/use-wake-lock'

/** Keeps the screen awake for whichever timer is active when the option is enabled. */
export function WakeLockSync() {
  const { preferences, timer } = usePomodoro()
  const { mode } = useFocusMode()
  const stopwatch = useStopwatch()

  const isRunning =
    mode === 'stopwatch' ? stopwatch.status === 'running' : timer.status === 'running'

  useWakeLock(preferences.keepScreenAwake && isRunning)

  return null
}
