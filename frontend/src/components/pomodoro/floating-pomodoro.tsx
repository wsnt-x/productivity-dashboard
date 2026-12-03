import { Pause, Play, Square, Timer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { formatClock } from '@/lib/pomodoro'

/**
 * Global Pomodoro mini-window. It lives next to the router in App, so it keeps
 * running and remains mounted when the user switches pages.
 */
export function FloatingPomodoro() {
  const { timer, remainingMs, pause, resume, reset } = usePomodoro()

  if (timer.status === 'idle') return null

  const isRunning = timer.status === 'running'
  const phaseLabel = timer.phase === 'focus' ? 'Работа' : 'Перерыв'
  const statusLabel = isRunning ? phaseLabel : `${phaseLabel} · пауза`

  return (
    <aside
      aria-label="Pomodoro"
      className="fixed right-4 bottom-24 z-30 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card/95 p-3 shadow-xl backdrop-blur sm:right-6"
    >
      <div className="flex items-center gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Timer className="size-4" aria-hidden="true" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-muted-foreground">{statusLabel}</p>
          <p className="text-xl font-semibold tabular-nums" aria-live="polite">
            {formatClock(remainingMs)}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={isRunning ? 'Пауза' : 'Продолжить'}
            title={isRunning ? 'Пауза' : 'Продолжить'}
            onClick={isRunning ? pause : resume}
          >
            {isRunning ? <Pause /> : <Play />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Остановить таймер"
            title="Остановить таймер"
            onClick={reset}
          >
            <Square />
          </Button>
        </div>
      </div>
    </aside>
  )
}
