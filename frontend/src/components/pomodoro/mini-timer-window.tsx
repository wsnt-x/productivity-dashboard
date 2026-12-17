import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react'

import { TimerDisplay } from '@/components/pomodoro/timer-display'
import { Button } from '@/components/ui/button'
import type { ClockTheme } from '@/lib/clock-theme'
import type { PomodoroTimerState } from '@/lib/pomodoro'

type MiniTimerWindowProps = {
  timer: PomodoroTimerState
  remainingMs: number
  progress: number
  clockTheme: ClockTheme
  clockSize: number
  showProgressBar: boolean
  onStart: () => void
  onPause: () => void
  onResume: () => void
  onReset: () => void
  onSkipBreak: () => void
}

const timerButtonClass =
  'size-12 rounded-2xl bg-secondary p-0 text-foreground hover:bg-accent'

/**
 * Compact timer rendered into the Document Picture-in-Picture window.
 * It mirrors the main screen's minimal style and is a view only: all state
 * and actions come from PomodoroProvider in the main window.
 */
export function MiniTimerWindow({
  timer,
  remainingMs,
  progress,
  clockTheme,
  clockSize,
  showProgressBar,
  onStart,
  onPause,
  onResume,
  onReset,
  onSkipBreak,
}: MiniTimerWindowProps) {
  const resetDisabled = timer.status === 'idle' && remainingMs === timer.durationMs
  const startLabel = timer.phase === 'focus' ? 'Начать блок' : 'Начать перерыв'

  return (
    <div className="flex h-svh w-full flex-col bg-background p-4 text-foreground">
      <header className="flex shrink-0 items-center">
        <span className="text-sm font-semibold tracking-tight">Dayflow</span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4">
        <TimerDisplay
          clockTheme={clockTheme}
          remainingMs={remainingMs}
          progress={progress}
          sizeScale={clockSize / 100}
          compact
        />

        {showProgressBar && (
          <div
            role="progressbar"
            aria-label="Прогресс интервала"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="h-1 w-36 overflow-hidden rounded-full bg-border"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500 ease-linear"
              style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
            />
          </div>
        )}

        <div className="flex items-center justify-center gap-2.5">
          {timer.status === 'running' ? (
            <Button
              variant="secondary"
              size="icon-lg"
              className={timerButtonClass}
              onClick={onPause}
              aria-label="Пауза"
              title="Пауза"
            >
              <Pause className="size-5" />
            </Button>
          ) : timer.status === 'paused' ? (
            <Button
              variant="secondary"
              size="icon-lg"
              className={timerButtonClass}
              onClick={onResume}
              aria-label="Продолжить"
              title="Продолжить"
            >
              <Play className="size-5" />
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="icon-lg"
              className={timerButtonClass}
              onClick={onStart}
              aria-label={startLabel}
              title={startLabel}
            >
              <Play className="size-5" />
            </Button>
          )}

          {timer.phase !== 'focus' && (
            <Button
              variant="secondary"
              size="icon-lg"
              className={timerButtonClass}
              onClick={onSkipBreak}
              aria-label="Пропустить перерыв"
              title="Пропустить перерыв"
            >
              <SkipForward className="size-5" />
            </Button>
          )}

          <Button
            variant="secondary"
            size="icon-lg"
            className={timerButtonClass}
            onClick={onReset}
            disabled={resetDisabled}
            aria-label="Сброс"
            title="Сброс"
          >
            <RotateCcw className="size-5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
