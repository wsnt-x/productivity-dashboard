import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'

import { useExtensionStatus } from '@/hooks/use-extension-status'
import { fetchBlockerState, fetchBlockedSites } from '@/lib/api'
import {
  setExtensionTheme,
  startFocusBlocking,
  stopFocusBlocking,
} from '@/lib/extension-bridge'
import {
  BLOCKER_SITES_QUERY_KEY,
  BLOCKER_STATE_QUERY_KEY,
} from '@/lib/query-keys'
import { getStoredTheme, isTheme, THEME_EVENT, type Theme } from '@/lib/theme'

/**
 * Mirrors the blocking session managed by the site into the companion
 * extension. The site remains the only source of truth.
 */
export function ExtensionBlockerSync() {
  const { status } = useExtensionStatus()
  const stateQuery = useQuery({
    queryKey: BLOCKER_STATE_QUERY_KEY,
    queryFn: fetchBlockerState,
    refetchInterval: 30_000,
  })
  const sitesQuery = useQuery({
    queryKey: BLOCKER_SITES_QUERY_KEY,
    queryFn: fetchBlockedSites,
  })
  const lastSignature = useRef<string | null>(null)
  const [theme, setTheme] = useState<Theme>(getStoredTheme)

  useEffect(() => {
    function handleThemeChange(event: Event) {
      const next = (event as CustomEvent<Theme>).detail
      if (isTheme(next)) setTheme(next)
    }

    window.addEventListener(THEME_EVENT, handleThemeChange)
    return () => window.removeEventListener(THEME_EVENT, handleThemeChange)
  }, [])

  useEffect(() => {
    if (status !== 'installed') return

    void setExtensionTheme(theme).catch((error: unknown) => {
      console.error('Не удалось передать тему расширению', error)
    })
  }, [status, theme])

  useEffect(() => {
    if (status !== 'installed' || !stateQuery.data || !sitesQuery.data) return

    const state = stateQuery.data
    const activeUntil = state.activeUntil ? Date.parse(state.activeUntil) : NaN
    const isActive =
      state.blocking && Number.isFinite(activeUntil) && activeUntil > Date.now()
    const activeSites = sitesQuery.data
      .filter((site) => site.isActive)
      .map((site) => site.domain)

    const signature = isActive
      ? `start|${activeUntil}|${activeSites.join(',')}|${window.location.origin}|${theme}`
      : 'stop'

    if (lastSignature.current === signature) return
    lastSignature.current = signature

    if (isActive) {
      void startFocusBlocking({
        endTime: activeUntil,
        sites: activeSites,
        siteUrl: window.location.origin,
        theme,
      }).catch((error: unknown) => {
        console.error('Не удалось передать блокировку расширению', error)
      })
    } else {
      void stopFocusBlocking().catch((error: unknown) => {
        console.error('Не удалось остановить блокировку расширения', error)
      })
    }
  }, [status, stateQuery.data, sitesQuery.data, theme])

  return null
}
