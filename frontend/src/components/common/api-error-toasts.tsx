import { AlertTriangle, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

type ApiErrorToast = {
  id: number
  message: string
}

export function ApiErrorToasts() {
  const [toasts, setToasts] = useState<ApiErrorToast[]>([])
  const lastError = useRef<{ message: string; at: number } | null>(null)

  useEffect(() => {
    function handleApiError(event: Event) {
      const message = (event as CustomEvent<string>).detail
      if (!message) return

      const now = Date.now()
      if (
        lastError.current &&
        lastError.current.message === message &&
        now - lastError.current.at < 3000
      ) {
        return
      }
      lastError.current = { message, at: now }

      const id = now + Math.random()
      setToasts((current) => [...current.slice(-2), { id, message }])
      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id))
      }, 8000)
    }

    window.addEventListener('dayflow:api-error', handleApiError)
    return () => window.removeEventListener('dayflow:api-error', handleApiError)
  }, [])

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="assertive"
      className="fixed bottom-4 left-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-card p-4 shadow-lg"
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive-strong">
            <AlertTriangle className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Не удалось выполнить запрос</p>
            <p className="text-sm break-words text-muted-foreground">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() =>
              setToasts((current) => current.filter((item) => item.id !== toast.id))
            }
            aria-label="Закрыть сообщение об ошибке"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  )
}
