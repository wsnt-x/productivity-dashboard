import { useId } from 'react'

import { cn } from '@/lib/utils'

type AppLogoProps = {
  className?: string
}

export function AppLogo({ className }: AppLogoProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const bgId = `app-icon-bg-${id}`
  const topGlowId = `app-icon-top-${id}`
  const rimId = `app-icon-rim-${id}`
  const glowId = `app-icon-glow-${id}`
  const glyphId = `app-icon-glyph-${id}`
  const shadowId = `app-icon-shadow-${id}`

  return (
    <svg
      viewBox="0 0 64 64"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#35353A" />
          <stop offset="0.48" stopColor="#1C1C1F" />
          <stop offset="1" stopColor="#09090B" />
        </linearGradient>
        <radialGradient id={topGlowId} cx="0.5" cy="0" r="0.78">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="0.58" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={rimId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.4" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.08" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.05" />
        </linearGradient>
        <radialGradient id={glowId} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.13" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={glyphId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#D2D2D7" />
        </linearGradient>
        <filter id={shadowId} x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="1.2" stdDeviation="1.3" floodColor="#000000" floodOpacity="0.5" />
        </filter>
      </defs>
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="14.75" fill={`url(#${bgId})`} />
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="14.75" fill={`url(#${topGlowId})`} />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="14"
        fill="none"
        stroke={`url(#${rimId})`}
        strokeWidth="1.5"
      />
      <circle cx="32" cy="32" r="20" fill={`url(#${glowId})`} />
      <path
        d="M32 11C33.6 22.4 41.6 30.4 53 32C41.6 33.6 33.6 41.6 32 53C30.4 41.6 22.4 33.6 11 32C22.4 30.4 30.4 22.4 32 11Z"
        fill={`url(#${glyphId})`}
        filter={`url(#${shadowId})`}
      />
    </svg>
  )
}
