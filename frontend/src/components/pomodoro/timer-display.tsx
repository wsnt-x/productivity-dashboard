import { PomodoroRing } from '@/components/pomodoro/pomodoro-ring'
import type { ClockTheme } from '@/lib/clock-theme'
import { formatClock } from '@/lib/pomodoro'
import { cn } from '@/lib/utils'

type TimerDisplayProps = {
  clockTheme: ClockTheme
  remainingMs: number
  progress: number
  /** Scale factor for the clock size preference (1 = 100%). */
  sizeScale?: number
  compact?: boolean
}

function scaled(value: number, scale: number): number {
  return Number((value * scale).toFixed(2))
}

export function TimerDisplay({
  clockTheme,
  remainingMs,
  progress,
  sizeScale = 1,
  compact = false,
}: TimerDisplayProps) {
  const value = formatClock(remainingMs)
  const scale = Math.min(1.3, Math.max(0.7, sizeScale))

  if (clockTheme === 'ring') {
    const ringSize = Math.min(
      compact ? 224 : 340,
      Math.round((compact ? 184 : 276) * scale),
    )

    return (
      <PomodoroRing progress={progress} size={ringSize}>
        <p
          className="font-bold tracking-tight tabular-nums"
          style={{
            fontSize: compact
              ? `${scaled(2.25, scale)}rem`
              : `clamp(${scaled(3, scale)}rem, ${scaled(4, scale)}vw, ${scaled(3.75, scale)}rem)`,
          }}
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
          className="font-mono leading-none font-semibold tracking-wider tabular-nums"
          style={{
            fontSize: compact
              ? `${scaled(2.25, scale)}rem`
              : `clamp(${scaled(3, scale)}rem, ${scaled(9, scale)}vw, ${scaled(5, scale)}rem)`,
          }}
        >
          {value}
        </p>
      </div>
    )
  }

  if (clockTheme === 'thin') {
    return (
      <p
        className="leading-none font-extralight tracking-wide tabular-nums"
        style={{
          fontSize: compact
            ? `${scaled(3, scale)}rem`
            : `clamp(${scaled(4.25, scale)}rem, ${scaled(12, scale)}vw, ${scaled(7.25, scale)}rem)`,
        }}
      >
        {value}
      </p>
    )
  }

  return (
    <p
      className="leading-none font-bold tracking-tight tabular-nums"
      style={{
        fontSize: compact
          ? `${scaled(3, scale)}rem`
          : `clamp(${scaled(4, scale)}rem, ${scaled(11, scale)}vw, ${scaled(6.75, scale)}rem)`,
      }}
    >
      {value}
    </p>
  )
}
