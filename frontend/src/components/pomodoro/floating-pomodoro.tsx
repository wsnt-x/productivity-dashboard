import { ChevronDown, ChevronUp, Pause, Play, Timer } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { formatClock, PHASE_LABELS } from '@/lib/pomodoro'
import { cn } from '@/lib/utils'

/**
 * Compact timer shown outside Focus Mode. It is deliberately hidden on the
 * pages where it would sit on top of forms or long task lists, and it always
 * returns to the collapsed state after a route change.
 */
const HIDDEN_ROUTES = new Set(['/', '/tasks', '/settings'])

export function FloatingPomodoro() {
  const { timer, remainingMs, pause, resume } = usePomodoro()
  const location = useLocation()
  const [expandedKey, setExpandedKey] = useState<string | null>(null)
  const collapsed = expandedKey !== location.key

  if (timer.status === 'idle' || HIDDEN_ROUTES.has(location.pathname)) {
    return null
  }

  const isRunning = timer.status === 'running'

  return (
    <div
      className={cn(
        'fixed left-4 z-40 print:hidden',
        import.meta.env.DEV ? 'bottom-24' : 'bottom-6',
      )}
    >
      <div className="flex items-center gap-2 rounded-full border border-border bg-card/95 py-1.5 pr-1.5 pl-3 text-sm shadow-lg backdrop-blur">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          title="Открыть таймер"
        >
          <Timer className="size-4 shrink-0 text-primary" aria-hidden="true" />
          {collapsed ? (
            <span className="flex items-center gap-1.5 font-medium tabular-nums">
              <span>{formatClock(remainingMs)}</span>
              <span className="hidden text-xs font-normal text-muted-foreground sm:inline">
                {PHASE_LABELS[timer.phase]}
              </span>
            </span>
          ) : (
            <span className="flex min-w-0 flex-col">
              <span className="text-xs text-muted-foreground">{PHASE_LABELS[timer.phase]}</span>
              <span className="font-semibold tabular-nums">{formatClock(remainingMs)}</span>
            </span>
          )}
        </Link>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={isRunning ? 'Пауза' : 'Продолжить'}
          onClick={isRunning ? pause : resume}
        >
          {isRunning ? <Pause /> : <Play />}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={collapsed ? 'Развернуть таймер' : 'Свернуть таймер'}
          onClick={() =>
            setExpandedKey((current) => (current === location.key ? null : location.key))
          }
        >
          {collapsed ? <ChevronUp /> : <ChevronDown />}
        </Button>
      </div>
    </div>
  )
}
