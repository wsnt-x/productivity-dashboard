import { Dialog } from '@base-ui/react/dialog'
import { XIcon } from 'lucide-react'

import { SettingsContent } from '@/components/settings/settings-content'
import { Button } from '@/components/ui/button'

type SettingsDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SettingsDrawer({ open, onOpenChange }: SettingsDrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="app-background fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-2xl flex-col border-l border-border text-foreground shadow-2xl transition-transform duration-200 ease-out outline-none data-ending-style:translate-x-full data-starting-style:translate-x-full">
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 py-4">
            <Dialog.Title className="text-sm font-semibold tracking-tight">
              Настройки
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              Оформление, Pomodoro и блокировка отвлекающих сайтов.
            </Dialog.Description>
            <Dialog.Close
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="-mt-1 -mr-1"
                  aria-label="Закрыть настройки"
                  title="Закрыть"
                />
              }
            >
              <XIcon className="size-4" />
            </Dialog.Close>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-6">
            <SettingsContent />
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
