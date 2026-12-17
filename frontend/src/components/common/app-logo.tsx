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
  const glyphId = `app-icon-glyph-${id}`
  const maskId = `app-icon-moon-${id}`

  return (
    <svg
      viewBox="0 0 64 64"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34343A" />
          <stop offset="0.48" stopColor="#1C1C1F" />
          <stop offset="1" stopColor="#09090B" />
        </linearGradient>
        <radialGradient id={topGlowId} cx="0.5" cy="0" r="0.78">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.2" />
          <stop offset="0.58" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={rimId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.36" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.07" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={glyphId} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E9E9EE" />
        </linearGradient>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <circle cx="32.5" cy="33.2" r="16.3" fill="#FFFFFF" />
          <circle cx="48" cy="16.5" r="20.5" fill="#000000" />
        </mask>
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
      <circle
        cx="32.5"
        cy="33.2"
        r="16.3"
        fill={`url(#${glyphId})`}
        mask={`url(#${maskId})`}
      />
    </svg>
  )
}
