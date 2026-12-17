import { PomodoroRing } from '@/components/pomodoro/pomodoro-ring'
import type { ClockTheme } from '@/lib/clock-theme'
import { formatClock } from '@/lib/pomodoro'
import { cn } from '@/lib/utils'

type TimerDisplayProps = {
  clockTheme: ClockTheme
  remainingMs: number
  progress: number
  compact?: boolean
}

export function TimerDisplay({
  clockTheme,
  remainingMs,
  progress,
  compact = false,
}: TimerDisplayProps) {
  const value = formatClock(remainingMs)

  if (clockTheme === 'ring') {
    return (
      <PomodoroRing progress={progress} size={compact ? 184 : 252}>
        <p
          className={cn(
            'font-bold tracking-tight tabular-nums',
            compact ? 'text-4xl' : 'text-5xl sm:text-6xl',
          )}
        >
          {value}
        </p>
      </PomodoroRing>
    )
  }

  if (clockTheme === 'mono') {
    return (
      <div
        className={cn(
          'rounded-2xl border border-border bg-card shadow-sm',
          compact ? 'px-4 py-2.5' : 'px-6 py-4 sm:px-8 sm:py-5',
        )}
      >
        <p
          className={cn(
            'font-mono leading-none font-semibold tracking-wider tabular-nums',
            compact ? 'text-4xl' : 'text-[clamp(2.75rem,8vw,4.5rem)]',
          )}
        >
          {value}
        </p>
      </div>
    )
  }

  if (clockTheme === 'thin') {
    return (
      <p
        className={cn(
          'leading-none font-extralight tracking-wide tabular-nums',
          compact ? 'text-5xl' : 'text-[clamp(3.75rem,11vw,6.75rem)]',
        )}
      >
        {value}
      </p>
    )
  }

  return (
    <p
      className={cn(
        'leading-none font-bold tracking-tight tabular-nums',
        compact ? 'text-5xl' : 'text-[clamp(3.5rem,10vw,6rem)]',
      )}
    >
      {value}
    </p>
  )
}
