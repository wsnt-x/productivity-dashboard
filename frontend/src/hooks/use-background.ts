import { useCallback, useEffect, useState } from 'react'

import {
  applyBackground,
  getStoredBackground,
  storeBackground,
  type Background,
} from '@/lib/background'

export function useBackground() {
  const [background, setBackgroundState] = useState<Background>(getStoredBackground)

  useEffect(() => {
    applyBackground(background)
    storeBackground(background)
  }, [background])

  const setBackground = useCallback((next: Background) => {
    setBackgroundState(next)
  }, [])

  return { background, setBackground }
}
