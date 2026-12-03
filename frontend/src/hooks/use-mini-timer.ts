import { createContext, useContext } from 'react'

export type MiniTimerContextValue = {
  /** Document Picture-in-Picture is available in this browser. */
  supported: boolean
  /** The floating window is currently open. */
  isActive: boolean
  /** Human-readable reason the last open attempt failed. */
  error: string | null
  open: () => Promise<boolean>
  close: () => Promise<void>
}

export const MiniTimerContext = createContext<MiniTimerContextValue | null>(null)

export function useMiniTimer(): MiniTimerContextValue {
  const context = useContext(MiniTimerContext)
  if (!context) throw new Error('useMiniTimer must be used inside MiniTimerProvider')
  return context
}
