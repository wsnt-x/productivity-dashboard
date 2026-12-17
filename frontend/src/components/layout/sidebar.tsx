import { Link, NavLink } from 'react-router-dom'

import { AppLogo } from '@/components/common/app-logo'
import { cn } from '@/lib/utils'
import { NAV_ITEMS } from '@/lib/navigation'

type SidebarNavProps = {
  onNavigate?: () => void
}

export function SidebarNav({ onNavigate }: SidebarNavProps) {
  return (
    <nav aria-label="Основная навигация" className="flex flex-col gap-1 px-3">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.path === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors',
              'hover:bg-sidebar-accent hover:text-foreground',
              'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              isActive && 'bg-accent font-medium text-accent-foreground',
            )
          }
        >
          <item.icon className="size-4 shrink-0" aria-hidden="true" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

export function SidebarBrand() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2.5 px-5 py-5 text-base font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <AppLogo className="size-7" />
      Dayflow
    </Link>
  )
}

export function Sidebar() {
  return (
    <aside className="hidden border-r border-sidebar-border bg-sidebar/80 backdrop-blur-xl lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col">
      <SidebarBrand />
      <SidebarNav />
    </aside>
  )
}
