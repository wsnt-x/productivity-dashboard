export const CLOCK_THEMES = ['minimal', 'ring', 'mono', 'thin'] as const
export type ClockTheme = (typeof CLOCK_THEMES)[number]

export const CLOCK_THEME_STORAGE_KEY = 'dayflow.clock.v1'
export const CLOCK_THEME_EVENT = 'dayflow:clock-change'

export type ClockThemeOption = {
  id: ClockTheme
  label: string
  description: string
}

export const CLOCK_THEME_OPTIONS: ClockThemeOption[] = [
  {
    id: 'minimal',
    label: 'Минимализм',
    description: 'Крупные плотные цифры',
  },
  {
    id: 'ring',
    label: 'Кольцо',
    description: 'Цифры внутри кольца прогресса',
  },
  {
    id: 'mono',
    label: 'Моно',
    description: 'Моноширинное табло в рамке',
  },
  {
    id: 'thin',
    label: 'Тонкий',
    description: 'Лёгкие крупные цифры',
  },
]

export function isClockTheme(value: unknown): value is ClockTheme {
  return CLOCK_THEMES.includes(value as ClockTheme)
}

export function getStoredClockTheme(): ClockTheme {
  try {
    const stored = window.localStorage.getItem(CLOCK_THEME_STORAGE_KEY)
    return isClockTheme(stored) ? stored : 'minimal'
  } catch {
    return 'minimal'
  }
}

export function applyClockTheme(theme: ClockTheme): void {
  document.documentElement.dataset.clock = theme
  window.dispatchEvent(new CustomEvent(CLOCK_THEME_EVENT, { detail: theme }))
}

export function storeClockTheme(theme: ClockTheme): void {
  try {
    window.localStorage.setItem(CLOCK_THEME_STORAGE_KEY, theme)
  } catch {
    // Private browsing or blocked storage: the style still applies for this session.
  }
}
