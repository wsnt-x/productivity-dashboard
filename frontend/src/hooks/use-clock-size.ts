import { useCallback, useEffect, useState } from 'react'

import {
  applyClockSize,
  CLOCK_SIZE_EVENT,
  getStoredClockSize,
  normalizeClockSize,
  storeClockSize,
} from '@/lib/clock-size'

export function useClockSize() {
  const [clockSize, setClockSizeState] = useState<number>(getStoredClockSize)

  useEffect(() => {
    applyClockSize(clockSize)
    storeClockSize(clockSize)
  }, [clockSize])

  useEffect(() => {
    function handleClockSizeChange(event: Event) {
      const next = (event as CustomEvent<number>).detail
      if (typeof next === 'number') setClockSizeState(normalizeClockSize(next))
    }

    window.addEventListener(CLOCK_SIZE_EVENT, handleClockSizeChange)
    return () => window.removeEventListener(CLOCK_SIZE_EVENT, handleClockSizeChange)
  }, [])

  const setClockSize = useCallback((next: number) => {
    setClockSizeState(normalizeClockSize(next))
  }, [])

  return { clockSize, setClockSize }
}
