import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { FocusModeContext, type FocusModeContextValue } from '@/hooks/use-focus-mode'
import {
  getStoredTimerMode,
  storeTimerMode,
  type TimerMode,
} from '@/lib/focus-mode'

export function FocusModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<TimerMode>(getStoredTimerMode)

  useEffect(() => {
    storeTimerMode(mode)
  }, [mode])

  const setMode = useCallback((next: TimerMode) => {
    setModeState(next)
  }, [])

  const value = useMemo<FocusModeContextValue>(() => ({ mode, setMode }), [mode, setMode])

  return <FocusModeContext.Provider value={value}>{children}</FocusModeContext.Provider>
}
