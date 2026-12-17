import { createContext, useContext } from 'react'

export type CustomBackgroundContextValue = {
  imageUrl: string | null
  isLoading: boolean
  uploadBackground: (file: File) => Promise<void>
  removeBackground: () => Promise<void>
}

export const CustomBackgroundContext = createContext<CustomBackgroundContextValue | null>(null)

export function useCustomBackground(): CustomBackgroundContextValue {
  const context = useContext(CustomBackgroundContext)
  if (!context) {
    throw new Error('useCustomBackground must be used inside CustomBackgroundProvider')
  }
  return context
}
