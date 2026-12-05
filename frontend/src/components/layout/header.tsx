import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Menu } from 'lucide-react'
import { Link } from 'react-router-dom'

import { AppLogo } from '@/components/common/app-logo'
import { Button } from '@/components/ui/button'

type HeaderProps = {
  onOpenMenu: () => void
}

function formatToday(): string {
  const label = format(new Date(), 'EEEE, d MMMM', { locale: ru })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function Header({ onOpenMenu }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/85 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Открыть меню"
          onClick={onOpenMenu}
        >
          <Menu />
        </Button>
        <Link
          to="/dashboard"
          aria-label="Dayflow — на дашборд"
          className="rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:hidden"
        >
          <AppLogo className="size-6" />
        </Link>
        <p className="truncate text-sm font-medium text-muted-foreground">
          {formatToday()}
        </p>
      </div>

    </header>
  )
}
