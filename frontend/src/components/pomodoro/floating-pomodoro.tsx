import { Pause, Play, Square, Timer } from 'lucide-react'
import { useState } from 'react'
import { Rnd } from 'react-rnd'
import { useLocation } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { formatClock } from '@/lib/pomodoro'

const POSITION_STORAGE_KEY = 'pomodoro_position'
const CARD_WIDTH = 240
const CARD_ESTIMATED_HEIGHT = 76
const VIEWPORT_MARGIN = 16
const BOTTOM_OFFSET = 96
const TIMER_PATHS = new Set(['/', '/focus', '/pomodoro'])

type WidgetPosition = {
  x: number
  y: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function getInitialPosition(): WidgetPosition {
  const fallback = {
    x: VIEWPORT_MARGIN,
    y: VIEWPORT_MARGIN,
  }

  if (typeof window === 'undefined') return fallback

  const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - CARD_WIDTH - VIEWPORT_MARGIN)
  const maxY = Math.max(
    VIEWPORT_MARGIN,
    window.innerHeight - CARD_ESTIMATED_HEIGHT - VIEWPORT_MARGIN,
  )
  const defaultPosition = {
    x: Math.max(VIEWPORT_MARGIN, window.innerWidth - CARD_WIDTH - VIEWPORT_MARGIN),
    y: Math.max(
      VIEWPORT_MARGIN,
      window.innerHeight - CARD_ESTIMATED_HEIGHT - BOTTOM_OFFSET,
    ),
  }

  try {
    const stored = window.localStorage.getItem(POSITION_STORAGE_KEY)
    if (!stored) return defaultPosition

    const parsed = JSON.parse(stored) as Partial<WidgetPosition>
    if (typeof parsed.x !== 'number' || typeof parsed.y !== 'number') {
      return defaultPosition
    }

    return {
      x: clamp(parsed.x, VIEWPORT_MARGIN, maxX),
      y: clamp(parsed.y, VIEWPORT_MARGIN, maxY),
    }
  } catch {
    return defaultPosition
  }
}

function savePosition(position: WidgetPosition) {
  try {
    window.localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(position))
  } catch {
    // Dragging still works when storage is unavailable.
  }
}

/**
 * Global Pomodoro mini-window. It is mounted in the router root layout, so it
 * keeps running across pages while staying hidden on the full timer page.
 */
export function FloatingPomodoro() {
  const location = useLocation()
  const [initialPosition, setInitialPosition] = useState(getInitialPosition)
  const { timer, remainingMs, pause, resume, reset } = usePomodoro()
  const isTimerPage =
    TIMER_PATHS.has(location.pathname) || location.pathname.startsWith('/focus/')

  if (isTimerPage) return null
  if (timer.status === 'idle') return null

  const isRunning = timer.status === 'running'
  const phaseLabel = timer.phase === 'focus' ? 'Работа' : 'Перерыв'
  const statusLabel = isRunning ? phaseLabel : `${phaseLabel} · пауза`

  return (
    <Rnd
      default={{
        ...initialPosition,
        width: CARD_WIDTH,
        height: 'auto',
      }}
      minWidth={CARD_WIDTH}
      maxWidth={CARD_WIDTH}
      enableResizing={false}
      dragHandleClassName="drag-handle"
      cancel=".pomodoro-no-drag"
      style={{ position: 'fixed', zIndex: 30 }}
      onDragStop={(_event, data) => {
        const nextPosition = { x: data.x, y: data.y }
        setInitialPosition(nextPosition)
        savePosition(nextPosition)
      }}
    >
      <aside
        aria-label="Pomodoro"
        className="drag-handle flex h-full w-full cursor-move flex-col rounded-xl border border-border bg-card/95 p-3 shadow-xl backdrop-blur"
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

          <div className="pomodoro-no-drag flex items-center gap-1">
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
    </Rnd>
  )
}
