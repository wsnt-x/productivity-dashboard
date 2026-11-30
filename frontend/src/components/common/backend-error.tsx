import { ServerCrash } from 'lucide-react'

import { Button } from '@/components/ui/button'

type BackendErrorProps = {
  onRetry: () => void
}

export function BackendError({ onRetry }: BackendErrorProps) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive-strong">
        <ServerCrash className="size-5" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-lg font-semibold">Backend недоступен</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Не удалось загрузить данные Dayflow. Запустите API и повторите попытку.
        </p>
      </div>
      <code className="rounded-lg bg-secondary px-3 py-2 text-xs">
        cd backend && .venv/bin/uvicorn app.main:app --reload
      </code>
      <Button onClick={onRetry}>Повторить</Button>
    </div>
  )
}
