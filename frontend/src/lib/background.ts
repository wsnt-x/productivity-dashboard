export const BACKGROUNDS = ['plain', 'glow', 'grid'] as const
export type Background = (typeof BACKGROUNDS)[number]

export const BACKGROUND_STORAGE_KEY = 'dayflow.background.v1'

export type BackgroundOption = {
  id: Background
  label: string
  description: string
}

export const BACKGROUND_OPTIONS: BackgroundOption[] = [
  {
    id: 'plain',
    label: 'Минимализм',
    description: 'Однотонный тёмный фон по умолчанию',
  },
  {
    id: 'glow',
    label: 'Сияние',
    description: 'Тестовый фон: мягкое нейтральное свечение',
  },
  {
    id: 'grid',
    label: 'Сетка',
    description: 'Тестовый фон: тонкая сетка с подсветкой',
  },
]

export function isBackground(value: unknown): value is Background {
  return BACKGROUNDS.includes(value as Background)
}

export function getStoredBackground(): Background {
  try {
    const stored = window.localStorage.getItem(BACKGROUND_STORAGE_KEY)
    return isBackground(stored) ? stored : 'plain'
  } catch {
    return 'plain'
  }
}

export function applyBackground(background: Background): void {
  document.documentElement.dataset.background = background
}

export function storeBackground(background: Background): void {
  try {
    window.localStorage.setItem(BACKGROUND_STORAGE_KEY, background)
  } catch {
    // Private browsing or blocked storage: the background still applies for this session.
  }
}
