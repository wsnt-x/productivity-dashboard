import { useFocusBlocking } from '@/hooks/use-focus-blocking'

/**
 * Mounted at the app root (outside the routed layouts) so Focus Mode,
 * which has no sidebar layout, also controls the blocker.
 */
export function FocusBlockerSync() {
  useFocusBlocking()
  return null
}
