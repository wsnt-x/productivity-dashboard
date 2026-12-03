import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'

import { usePomodoro } from '@/hooks/use-pomodoro'
import { activateBlocker, deactivateBlocker, fetchBlockerState } from '@/lib/api'
import { BLOCKER_STATE_QUERY_KEY } from '@/lib/query-keys'

/**
 * Keeps the backend blocking session in sync with the running Pomodoro
 * interval. Any running phase — focus or a short/long break — keeps the listed
 * sites blocked. Pausing, skipping or resetting the timer removes the
 * focus-driven blocker. Manual blocking sessions are never shortened by the
 * Pomodoro timer.
 */
export function useFocusBlocking() {
  const { timer } = usePomodoro()
  const queryClient = useQueryClient()
  const stateQuery = useQuery({
    queryKey: BLOCKER_STATE_QUERY_KEY,
    queryFn: fetchBlockerState,
    staleTime: 30_000,
    refetchInterval: 60_000,
  })
  const lastActivated = useRef<string | null>(null)

  useEffect(() => {
    const state = stateQuery.data
    if (!state) return

    const sessionRunning = timer.status === 'running' && timer.endsAt !== null

    if (sessionRunning && state.blockOnFocus && timer.endsAt !== null) {
      const key = String(timer.endsAt)
      if (lastActivated.current === key) return

      lastActivated.current = key
      void activateBlocker({
        until: new Date(timer.endsAt).toISOString(),
        source: 'focus',
      })
        .then(() =>
          queryClient.invalidateQueries({ queryKey: BLOCKER_STATE_QUERY_KEY }),
        )
        .catch((error: unknown) => {
          console.error('Не удалось включить блокировку', error)
        })
      return
    }

    // Also covers a reload during pause/idle: the backend may still report an
    // active focus-driven blocker even though this component lost its ref.
    const focusBlockerIsActive = state.blocking && state.source === 'focus'
    if (!focusBlockerIsActive) {
      lastActivated.current = null
      return
    }

    lastActivated.current = null
    void deactivateBlocker('focus')
      .then(() => queryClient.invalidateQueries({ queryKey: BLOCKER_STATE_QUERY_KEY }))
      .catch((error: unknown) => {
        console.error('Не удалось выключить блокировку', error)
      })
  }, [timer.status, timer.endsAt, stateQuery.data, queryClient])
}
