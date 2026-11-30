import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { CalendarDays, Menu } from 'lucide-react'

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
        <img src="/dayflow.svg" alt="" className="size-6 lg:hidden" aria-hidden="true" />
        <p className="truncate text-sm font-medium text-muted-foreground">
          {formatToday()}
        </p>
      </div>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <CalendarDays className="size-4" aria-hidden="true" />
        <span className="hidden sm:inline">Личное пространство</span>
      </div>
    </header>
  )
}
