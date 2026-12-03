import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type PomodoroRingProps = {
  progress: number
  size?: number
  /** Fill the available width while keeping a 1:1 aspect ratio. Constrain with className. */
  fluid?: boolean
  className?: string
  children: ReactNode
}

export function PomodoroRing({
  progress,
  size = 280,
  fluid = false,
  className,
  children,
}: PomodoroRingProps) {
  const strokeWidth = 8
  const radius = (size - strokeWidth) / 2
  const center = size / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - Math.min(1, Math.max(0, progress)))

  return (
    <div
      className={cn('relative', className)}
      style={fluid ? { width: '100%', aspectRatio: '1 / 1' } : { width: size, height: size }}
    >
      <svg
        width={fluid ? '100%' : size}
        height={fluid ? '100%' : size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-border"
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="stroke-primary transition-[stroke-dashoffset] duration-500 ease-linear"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-6 text-center">
        {children}
      </div>
    </div>
  )
}
