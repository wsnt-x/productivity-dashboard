import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import {
  ExtensionContext,
  type ExtensionStatus,
} from '@/hooks/use-extension-status'
import { isExtensionReadyEvent, pingExtension } from '@/lib/extension-bridge'

export function ExtensionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ExtensionStatus>('checking')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    function handleReady(event: MessageEvent) {
      if (isExtensionReadyEvent(event)) setStatus('installed')
    }

    async function check() {
      const installed = await pingExtension(1000)
      if (cancelled) return
      // A READY message may already have confirmed the extension; never downgrade it.
      setStatus((current) =>
        current === 'installed' ? current : installed ? 'installed' : 'missing',
      )
    }

    window.addEventListener('message', handleReady)
    void check()

    return () => {
      cancelled = true
      window.removeEventListener('message', handleReady)
    }
  }, [attempt])

  const recheck = useCallback(() => {
    setStatus('checking')
    setAttempt((current) => current + 1)
  }, [])

  const value = useMemo(() => ({ status, recheck }), [status, recheck])

  return <ExtensionContext.Provider value={value}>{children}</ExtensionContext.Provider>
}
