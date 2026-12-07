import { useState } from 'react'

import { cn } from '@/lib/utils'
import { Button, buttonVariants } from '@/components/ui/button'

import { useExtensionStatus } from '@/hooks/use-extension-status'

const CHROME_DOCS =
  'https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked'
const FIREFOX_DOCS =
  'https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/'
const HIDE_BANNER_KEY = 'hide_extension_banner'

function bannerIsHidden() {
  if (typeof window === 'undefined') return false

  try {
    return window.localStorage.getItem(HIDE_BANNER_KEY) === 'true'
  } catch {
    return false
  }
}

type ExtensionInstallHintProps = {
  compact?: boolean
}

export function ExtensionInstallHint({ compact = false }: ExtensionInstallHintProps) {
  const [isHidden, setHidden] = useState(bannerIsHidden)
  const { status, recheck } = useExtensionStatus()

  function hideBanner() {
    try {
      window.localStorage.setItem(HIDE_BANNER_KEY, 'true')
    } catch {
      // The banner can still be dismissed for this session.
    }
    setHidden(true)
  }

  if (isHidden) return null

  if (status === 'checking') {
    return compact ? null : (
      <p className="text-xs text-muted-foreground">Проверяем расширение-компаньон…</p>
    )
  }

  if (status === 'installed') {
    return compact ? null : (
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs font-medium text-success-strong">
          Расширение-компаньон подключено — сайты блокируются во время сессии.
        </p>
        <a
          href="/dayflow-focus-blocker.zip"
          download="dayflow-focus-blocker.zip"
          className={buttonVariants({ variant: 'outline', size: 'xs' })}
        >
          Скачать ZIP
        </a>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-3',
        compact ? 'text-xs' : 'text-sm',
      )}
    >
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-warning-strong">Расширение-компаньон не найдено</p>
        <p className="text-muted-strong">
          Без него сайты не блокируются. Установите расширение для Chrome или Firefox и
          перезагрузите вкладку.
        </p>
        {!compact && (
          <p className="text-xs text-muted-strong">
            Папка <code>extension/</code>. Chrome: <code>chrome://extensions</code> → режим
            разработчика → «Загрузить распакованное». Firefox:{' '}
            <code>about:debugging</code> → «Load Temporary Add-on» →{' '}
            <code>manifest.json</code>.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <a
          href={CHROME_DOCS}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: 'outline', size: compact ? 'xs' : 'sm' })}
        >
          Chrome
        </a>
        <a
          href={FIREFOX_DOCS}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: 'outline', size: compact ? 'xs' : 'sm' })}
        >
          Firefox
        </a>
        <a
          href="/dayflow-focus-blocker.zip"
          download="dayflow-focus-blocker.zip"
          className={buttonVariants({ variant: 'default', size: compact ? 'xs' : 'sm' })}
        >
          Скачать ZIP
        </a>
        <Button variant="ghost" size={compact ? 'xs' : 'sm'} onClick={recheck}>
          Проверить снова
        </Button>
        <Button variant="ghost" size={compact ? 'xs' : 'sm'} onClick={hideBanner}>
          Скрыть
        </Button>
      </div>
    </div>
  )
}
