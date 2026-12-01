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
  { label: 'Focus', path: '/', icon: Timer },
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Tasks', path: '/tasks', icon: ListTodo },
  { label: 'Statistics', path: '/statistics', icon: BarChart3 },
  { label: 'Settings', path: '/settings', icon: Settings },
]
