import { Dialog } from '@base-ui/react/dialog'
import { RefreshCcw, RotateCcw } from 'lucide-react'

import { Button } from '@/components/ui/button'

type ResetTimerDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onRestartCurrentTimer: () => void
  onRestartSession: () => void
}

export function ResetTimerDialog({
  open,
  onOpenChange,
  onRestartCurrentTimer,
  onRestartSession,
}: ResetTimerDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl border border-border bg-popover p-5 text-popover-foreground shadow-2xl transition duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <div className="flex flex-col gap-1">
            <Dialog.Title className="text-base font-semibold">Сбросить таймер?</Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground">
              Выберите, что перезапустить.
            </Dialog.Description>
          </div>

          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant="secondary"
              className="h-auto w-full justify-start gap-3 px-4 py-3 text-left whitespace-normal"
              onClick={() => {
                onOpenChange(false)
                onRestartCurrentTimer()
              }}
            >
              <RotateCcw className="size-4 shrink-0" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium">Текущий таймер</span>
                <span className="text-xs font-normal text-muted-foreground">
                  Запустить текущий интервал заново
                </span>
              </span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              className="h-auto w-full justify-start gap-3 px-4 py-3 text-left whitespace-normal"
              onClick={() => {
                onOpenChange(false)
                onRestartSession()
              }}
            >
              <RefreshCcw className="size-4 shrink-0" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium">Вся сессия</span>
                <span className="text-xs font-normal text-muted-foreground">
                  Начать весь блок заново с первой задачи
                </span>
              </span>
            </Button>
          </div>

          <div className="flex justify-end">
            <Dialog.Close
              render={<Button variant="ghost" size="sm" />}
            >
              Отмена
            </Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
