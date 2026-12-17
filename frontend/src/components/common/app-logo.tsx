import { cn } from '@/lib/utils'

type AppLogoProps = {
  className?: string
}

export function AppLogo({ className }: AppLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="8.5"
        strokeWidth="1.5"
        className="fill-zinc-900 stroke-zinc-700"
      />
      <path
        d="M16 5.5c1 5.3 4.2 8.5 9.5 9.5-5.3 1-8.5 4.2-9.5 9.5-1-5.3-4.2-8.5-9.5-9.5 5.3-1 8.5-4.2 9.5-9.5Z"
        className="fill-zinc-50"
      />
    </svg>
  )
}
