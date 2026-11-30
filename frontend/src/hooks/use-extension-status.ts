import { createContext, useContext } from 'react'

export type ExtensionStatus = 'checking' | 'installed' | 'missing'

export type ExtensionContextValue = {
  status: ExtensionStatus
  recheck: () => void
}

export const ExtensionContext = createContext<ExtensionContextValue | null>(null)

export function useExtensionStatus(): ExtensionContextValue {
  const context = useContext(ExtensionContext)
  if (!context) throw new Error('useExtensionStatus must be used inside ExtensionProvider')
  return context
}
