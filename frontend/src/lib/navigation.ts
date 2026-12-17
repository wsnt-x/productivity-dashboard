import { Settings, Timer, type LucideIcon } from 'lucide-react'

export type NavItem = {
  label: string
  path: string
  icon: LucideIcon
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Focus', path: '/', icon: Timer },
  { label: 'Settings', path: '/settings', icon: Settings },
]
