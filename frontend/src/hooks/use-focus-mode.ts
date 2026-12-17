import { createContext, useContext } from 'react'

import type { TimerMode } from '@/lib/focus-mode'

export type FocusModeContextValue = {
  mode: TimerMode
  setMode: (mode: TimerMode) => void
}

export const FocusModeContext = createContext<FocusModeContextValue | null>(null)

export function useFocusMode(): FocusModeContextValue {
  const context = useContext(FocusModeContext)
  if (!context) throw new Error('useFocusMode must be used inside FocusModeProvider')
  return context
}
