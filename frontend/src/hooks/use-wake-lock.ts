import { useEffect, useRef } from 'react'

type WakeLockSentinelLike = {
  released: boolean
  release: () => Promise<void>
  addEventListener: (type: 'release', listener: () => void) => void
}

type WakeLockLike = {
  request: (type: 'screen') => Promise<WakeLockSentinelLike>
}

function getWakeLock(): WakeLockLike | null {
  if (typeof navigator === 'undefined') return null

  const candidate = (navigator as Navigator & { wakeLock?: unknown }).wakeLock
  if (typeof candidate !== 'object' || candidate === null) return null

  const wakeLock = candidate as Partial<WakeLockLike>
  return typeof wakeLock.request === 'function' ? (wakeLock as WakeLockLike) : null
}

/** Keeps the screen awake while `enabled` is true, re-acquiring after tab switches. */
export function useWakeLock(enabled: boolean): void {
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null)

  useEffect(() => {
    const wakeLock = getWakeLock()
    if (!wakeLock) return

    let disposed = false
    let requesting = false

    const release = () => {
      const sentinel = sentinelRef.current
      sentinelRef.current = null
      if (!sentinel) return

      try {
        void sentinel.release().catch(() => {})
      } catch {
        // The browser may have already released the lock.
      }
    }

    const acquire = async () => {
      if (disposed || !enabled || requesting) return
      if (document.visibilityState !== 'visible') return

      const current = sentinelRef.current
      if (current && !current.released) return

      requesting = true
      try {
        const sentinel = await wakeLock.request('screen')
        if (disposed || !enabled || document.visibilityState !== 'visible') {
          try {
            await sentinel.release()
          } catch {
            // The lock may already be gone.
          }
          return
        }

        sentinelRef.current = sentinel
        sentinel.addEventListener('release', () => {
          if (sentinelRef.current === sentinel) sentinelRef.current = null
        })
      } catch {
        // Permissions or browser policy can reject the request; the timer still works.
      } finally {
        requesting = false
      }
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void acquire()
      } else {
        release()
      }
    }

    if (enabled) {
      void acquire()
      document.addEventListener('visibilitychange', handleVisibilityChange)
    } else {
      release()
    }

    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      release()
    }
  }, [enabled])
}
