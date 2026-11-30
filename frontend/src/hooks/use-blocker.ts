import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  activateBlocker,
  createBlockedSite,
  deactivateBlocker,
  deleteBlockedSite,
  fetchBlockerState,
  fetchBlockedSites,
  updateBlockerSettings,
  updateBlockedSite,
} from '@/lib/api'
import {
  BLOCKER_SITES_QUERY_KEY,
  BLOCKER_STATE_QUERY_KEY,
} from '@/lib/query-keys'
import type { BlockerActivation, BlockerSource } from '@/lib/blocker'

export function useBlocker() {
  const queryClient = useQueryClient()
  const sitesQuery = useQuery({
    queryKey: BLOCKER_SITES_QUERY_KEY,
    queryFn: fetchBlockedSites,
  })
  const stateQuery = useQuery({
    queryKey: BLOCKER_STATE_QUERY_KEY,
    queryFn: fetchBlockerState,
    refetchInterval: 30_000,
  })

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: BLOCKER_SITES_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: BLOCKER_STATE_QUERY_KEY })
  }

  const addSite = useMutation({
    mutationFn: createBlockedSite,
    onSuccess: invalidate,
  })
  const toggleSite = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateBlockedSite(id, isActive),
    onSuccess: invalidate,
  })
  const removeSite = useMutation({
    mutationFn: deleteBlockedSite,
    onSuccess: invalidate,
  })
  const activate = useMutation({
    mutationFn: (activation: BlockerActivation) => activateBlocker(activation),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BLOCKER_STATE_QUERY_KEY })
    },
  })
  const deactivate = useMutation({
    mutationFn: (source?: BlockerSource) => deactivateBlocker(source),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BLOCKER_STATE_QUERY_KEY })
    },
  })
  const updateSettings = useMutation({
    mutationFn: updateBlockerSettings,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BLOCKER_STATE_QUERY_KEY })
    },
  })

  return {
    sites: sitesQuery.data ?? [],
    state: stateQuery.data,
    sitesError: sitesQuery.error,
    stateError: stateQuery.error,
    addSite,
    toggleSite,
    removeSite,
    activate,
    deactivate,
    updateSettings,
  }
}
