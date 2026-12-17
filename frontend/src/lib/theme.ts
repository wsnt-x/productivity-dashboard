export const THEMES = ['dark', 'white', 'paper'] as const
export type Theme = (typeof THEMES)[number]

export const THEME_STORAGE_KEY = 'dayflow.theme.v2'

export type ThemeOption = {
  id: Theme
  label: string
  description: string
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'dark',
    label: 'Тёмная',
    description: 'Чёрный минимализм по умолчанию',
  },
  {
    id: 'white',
    label: 'Белая',
    description: 'Чистый белый фон и графитовые акценты',
  },
  {
    id: 'paper',
    label: 'Мягкая белая',
    description: 'Тёплый молочный фон для глаз',
  },
]

export function isTheme(value: unknown): value is Theme {
  return THEMES.includes(value as Theme)
}

export function getStoredTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isTheme(stored) ? stored : 'dark'
  } catch {
    return 'dark'
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
}

export function storeTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Private browsing or blocked storage: the theme still applies for this session.
  }
}
