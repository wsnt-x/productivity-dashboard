import { useCallback, useEffect, useState } from 'react'

import {
  applyClockProgress,
  CLOCK_PROGRESS_EVENT,
  getStoredClockProgress,
  storeClockProgress,
} from '@/lib/clock-progress'

export function useClockProgress() {
  const [showProgressBar, setShowProgressBarState] = useState<boolean>(
    getStoredClockProgress,
  )

  useEffect(() => {
    applyClockProgress(showProgressBar)
    storeClockProgress(showProgressBar)
  }, [showProgressBar])

  useEffect(() => {
    function handleClockProgressChange(event: Event) {
      const next = (event as CustomEvent<boolean>).detail
      if (typeof next === 'boolean') setShowProgressBarState(next)
    }

    window.addEventListener(CLOCK_PROGRESS_EVENT, handleClockProgressChange)
    return () => window.removeEventListener(CLOCK_PROGRESS_EVENT, handleClockProgressChange)
  }, [])

  const setShowProgressBar = useCallback((next: boolean) => {
    setShowProgressBarState(next)
  }, [])

  return { showProgressBar, setShowProgressBar }
}
