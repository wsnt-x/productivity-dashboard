import {
  BarChart3,
  LayoutDashboard,
  ListTodo,
  Settings,
  Timer,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = {
  label: string
  path: string
  icon: LucideIcon
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Tasks', path: '/tasks', icon: ListTodo },
  { label: 'Focus', path: '/focus', icon: Timer },
  { label: 'Statistics', path: '/statistics', icon: BarChart3 },
  { label: 'Settings', path: '/settings', icon: Settings },
]
