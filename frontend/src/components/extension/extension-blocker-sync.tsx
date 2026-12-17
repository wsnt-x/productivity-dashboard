import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'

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

  useEffect(() => {
    if (status !== 'installed') return

    void setExtensionTheme().catch((error: unknown) => {
      console.error('Не удалось передать тему расширению', error)
    })
  }, [status])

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
      ? `start|${activeUntil}|${activeSites.join(',')}|${window.location.origin}`
      : 'stop'

    if (lastSignature.current === signature) return
    lastSignature.current = signature

    if (isActive) {
      void startFocusBlocking({
        endTime: activeUntil,
        sites: activeSites,
        siteUrl: window.location.origin,
      }).catch((error: unknown) => {
        console.error('Не удалось передать блокировку расширению', error)
      })
    } else {
      void stopFocusBlocking().catch((error: unknown) => {
        console.error('Не удалось остановить блокировку расширения', error)
      })
    }
  }, [status, stateQuery.data, sitesQuery.data])

  return null
}
