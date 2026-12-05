export const THEMES = ['dayflow', 'nord', 'catppuccin', 'everforest', 'flocus'] as const
export type Theme = (typeof THEMES)[number]

export const THEME_STORAGE_KEY = 'dayflow.theme.v1'
export const THEME_EVENT = 'dayflow:theme-change'

export type ThemeOption = {
  id: Theme
  label: string
  description: string
  scheme: 'light' | 'dark'
  swatches: [string, string, string, string]
  favicon: string
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'dayflow',
    label: 'Dayflow',
    description: 'Светлая тема по умолчанию',
    scheme: 'light',
    swatches: ['#f8f9fb', '#ffffff', '#5146e5', '#20232a'],
    favicon: '/favicon-dayflow.svg',
  },
  {
    id: 'nord',
    label: 'Nord',
    description: 'Холодная арктическая тёмная',
    scheme: 'dark',
    swatches: ['#2e3440', '#3b4252', '#88c0d0', '#eceff4'],
    favicon: '/favicon-nord.svg',
  },
  {
    id: 'catppuccin',
    label: 'Catppuccin',
    description: 'Catppuccin Mocha · тёмная',
    scheme: 'dark',
    swatches: ['#1e1e2e', '#24273a', '#cba6f7', '#cdd6f4'],
    favicon: '/favicon-catppuccin.svg',
  },
  {
    id: 'everforest',
    label: 'Everforest Pro',
    description: 'Тёплая зелёная тёмная',
    scheme: 'dark',
    swatches: ['#2d353b', '#343f44', '#a7c080', '#d3c6aa'],
    favicon: '/favicon-everforest.svg',
  },
  {
    id: 'flocus',
    label: 'Flocus',
    description: 'Чёрная минималистичная',
    scheme: 'dark',
    swatches: ['#000000', '#141414', '#c4b5fd', '#f4f4f5'],
    favicon: '/favicon-flocus.svg',
  },
]

export function isTheme(value: unknown): value is Theme {
  return THEMES.includes(value as Theme)
}

export function getStoredTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isTheme(stored) ? stored : 'dayflow'
  } catch {
    return 'dayflow'
  }
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.colorScheme = theme === 'dayflow' ? 'light' : 'dark'

  const option = THEME_OPTIONS.find((item) => item.id === theme)
  const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (option && favicon) favicon.setAttribute('href', option.favicon)

  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: theme }))
}

export function storeTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Private browsing or blocked storage: the theme still applies for this session.
  }
}
