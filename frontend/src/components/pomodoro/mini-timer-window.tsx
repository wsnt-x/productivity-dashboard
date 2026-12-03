import { Pause, Play, RotateCcw } from 'lucide-react'

import { AppLogo } from '@/components/common/app-logo'
import { PomodoroRing } from '@/components/pomodoro/pomodoro-ring'
import { Button } from '@/components/ui/button'
import { formatClock, type PomodoroPhase, type PomodoroTimerState } from '@/lib/pomodoro'

const PHASE_TITLES: Record<PomodoroPhase, string> = {
  focus: 'Focus',
  short_break: 'Short Break',
  long_break: 'Long Break',
}

type MiniTimerWindowProps = {
  timer: PomodoroTimerState
  remainingMs: number
  progress: number
  onStart: () => void
  onPause: () => void
  onResume: () => void
  onReset: () => void
}

function statusLabel(timer: PomodoroTimerState): string {
  if (timer.status === 'paused') return 'Пауза'
  if (timer.status === 'idle') return 'Готово к старту'
  return timer.phase === 'focus' ? 'Идёт фокус' : 'Перерыв'
}

/**
 * Compact timer rendered into the Document Picture-in-Picture window.
 * It is a view only: all state and actions come from PomodoroProvider
 * in the main window, so both surfaces stay in sync.
 */
export function MiniTimerWindow({
  timer,
  remainingMs,
  progress,
  onStart,
  onPause,
  onResume,
  onReset,
}: MiniTimerWindowProps) {
  const resetDisabled = timer.status === 'idle' && remainingMs === timer.durationMs

  return (
    <div className="flex h-svh w-full flex-col justify-between gap-3 bg-background p-4 text-foreground">
      <header className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[0.65rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          <AppLogo className="size-4" />
          Dayflow
        </span>
        <span className="rounded-full bg-accent px-2 py-0.5 text-[0.65rem] font-medium text-accent-foreground">
          {PHASE_TITLES[timer.phase]}
        </span>
      </header>

      <div className="flex min-h-0 flex-1 items-center justify-center">
        <PomodoroRing
          fluid
          size={210}
          progress={progress}
          className="w-full max-w-[min(56vw,56vh,210px)]"
        >
          <p className="text-[clamp(1.5rem,10vw,2.25rem)] leading-none font-semibold tabular-nums">
            {formatClock(remainingMs)}
          </p>
          <p className="text-[0.65rem] text-muted-foreground">{statusLabel(timer)}</p>
        </PomodoroRing>
      </div>

      <div className="flex w-full items-center justify-center gap-2">
        {timer.status === 'running' ? (
          <Button className="h-9 flex-1" onClick={onPause}>
            <Pause />
            Пауза
          </Button>
        ) : timer.status === 'paused' ? (
          <Button className="h-9 flex-1" onClick={onResume}>
            <Play />
            Продолжить
          </Button>
        ) : (
          <Button className="h-9 flex-1" onClick={onStart}>
            <Play />
            Начать
          </Button>
        )}

        <Button
          variant="outline"
          size="icon-lg"
          className="size-9"
          onClick={onReset}
          disabled={resetDisabled}
          aria-label="Сброс"
          title="Сброс"
        >
          <RotateCcw />
        </Button>
      </div>
    </div>
  )
}
