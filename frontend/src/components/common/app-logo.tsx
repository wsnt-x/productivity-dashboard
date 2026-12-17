import { useId } from 'react'

import { cn } from '@/lib/utils'

type AppLogoProps = {
  className?: string
}

export function AppLogo({ className }: AppLogoProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const maskId = `app-icon-moon-${id}`

  return (
    <svg
      viewBox="0 0 64 64"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <circle cx="32.5" cy="33.2" r="16.3" fill="#FFFFFF" />
          <circle cx="48" cy="16.5" r="20.5" fill="#000000" />
        </mask>
      </defs>
      <rect width="64" height="64" rx="15" fill="#2C2C2E" />
      <circle
        cx="32.5"
        cy="33.2"
        r="16.3"
        fill="#FFFFFF"
        mask={`url(#${maskId})`}
      />
    </svg>
  )
}
