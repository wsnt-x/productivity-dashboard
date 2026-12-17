import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import {
  CustomBackgroundContext,
  type CustomBackgroundContextValue,
} from '@/hooks/use-custom-background'
import {
  applyBackground,
  getStoredBackground,
  storeBackground,
} from '@/lib/background'
import {
  deleteCustomBackgroundBlob,
  loadCustomBackgroundBlob,
  saveCustomBackgroundBlob,
} from '@/lib/custom-background'

const MAX_BACKGROUND_BYTES = 20 * 1024 * 1024

export function CustomBackgroundProvider({ children }: { children: ReactNode }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const urlRef = useRef<string | null>(null)

  useEffect(() => {
    let cancelled = false

    void loadCustomBackgroundBlob()
      .then((blob) => {
        if (cancelled) return
        if (!blob) {
          if (getStoredBackground() === 'custom') {
            applyBackground('plain')
            storeBackground('plain')
          }
          return
        }

        const url = URL.createObjectURL(blob)
        urlRef.current = url
        setImageUrl(url)
      })
      .catch(() => {
        if (cancelled) return
        if (getStoredBackground() === 'custom') {
          applyBackground('plain')
          storeBackground('plain')
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current)
        urlRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (imageUrl) {
      root.style.setProperty('--custom-background-image', `url("${imageUrl}")`)
    } else {
      root.style.removeProperty('--custom-background-image')
    }
  }, [imageUrl])

  const uploadBackground = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      throw new Error('Выберите файл изображения')
    }
    if (file.size > MAX_BACKGROUND_BYTES) {
      throw new Error('Файл слишком большой — максимум 20 МБ')
    }

    await saveCustomBackgroundBlob(file)
    const url = URL.createObjectURL(file)
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = url
    setImageUrl(url)
  }, [])

  const removeBackground = useCallback(async () => {
    await deleteCustomBackgroundBlob()
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
    setImageUrl(null)
  }, [])

  const value = useMemo<CustomBackgroundContextValue>(
    () => ({ imageUrl, isLoading, uploadBackground, removeBackground }),
    [imageUrl, isLoading, uploadBackground, removeBackground],
  )

  return (
    <CustomBackgroundContext.Provider value={value}>
      {children}
    </CustomBackgroundContext.Provider>
  )
}
