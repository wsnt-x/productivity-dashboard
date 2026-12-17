import { useCallback, useEffect, useState } from 'react'

import {
  applyClockTheme,
  CLOCK_THEME_EVENT,
  getStoredClockTheme,
  isClockTheme,
  storeClockTheme,
  type ClockTheme,
} from '@/lib/clock-theme'

export function useClockTheme() {
  const [clockTheme, setClockThemeState] = useState<ClockTheme>(getStoredClockTheme)

  useEffect(() => {
    applyClockTheme(clockTheme)
    storeClockTheme(clockTheme)
  }, [clockTheme])

  useEffect(() => {
    function handleClockThemeChange(event: Event) {
      const next = (event as CustomEvent<ClockTheme>).detail
      if (isClockTheme(next)) setClockThemeState(next)
    }

    window.addEventListener(CLOCK_THEME_EVENT, handleClockThemeChange)
    return () => window.removeEventListener(CLOCK_THEME_EVENT, handleClockThemeChange)
  }, [])

  const setClockTheme = useCallback((next: ClockTheme) => {
    setClockThemeState(next)
  }, [])

  return { clockTheme, setClockTheme }
}
