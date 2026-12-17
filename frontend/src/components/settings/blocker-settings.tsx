import { format, parseISO } from 'date-fns'
import { Download, Globe, ShieldCheck, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { ExtensionInstallHint } from '@/components/extension/extension-install-hint'
import { Button, buttonVariants } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { useBlocker } from '@/hooks/use-blocker'

const QUICK_BLOCK_MINUTES = [15, 30, 60]

export function BlockerSettings() {
  const { sites, state, addSite, toggleSite, removeSite, activate, deactivate, updateSettings } =
    useBlocker()
  const [domain, setDomain] = useState('')
  const [error, setError] = useState<string | null>(null)

  const isActive = Boolean(state?.blocking && state.activeUntil)

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = domain.trim()
    if (value === '') return

    setError(null)
    addSite.mutate(value, {
      onSuccess: () => setDomain(''),
      onError: (mutationError) => setError(mutationError.message),
    })
  }

  function handleActivate(minutes: number) {
    setError(null)
    activate.mutate(
      { minutes, source: 'manual' },
      { onError: (mutationError) => setError(mutationError.message) },
    )
  }

  function handleDeactivate() {
    setError(null)
    deactivate.mutate(undefined, {
      onError: (mutationError) => setError(mutationError.message),
    })
  }

  return (
    <section
      aria-labelledby="blocker-settings-heading"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2
            id="blocker-settings-heading"
            className="flex items-center gap-1.5 text-sm font-semibold"
          >
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            Блокировка отвлекающих сайтов
          </h2>
          <p className="text-sm text-muted-foreground">
            Сайты из списка блокируются расширением-компаньоном, пока включён режим
            блокировки или идёт сессия Pomodoro — включая перерывы.
          </p>
        </div>
        <a
          href="/dayflow-focus-blocker.zip"
          download="dayflow-focus-blocker.zip"
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          <Download />
          Скачать расширение
        </a>
      </div>

      {state ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm">
          <span
            className={
              isActive ? 'font-medium text-success-strong' : 'font-medium text-muted-strong'
            }
          >
            {isActive && state.activeUntil
              ? `Блокировка активна до ${format(parseISO(state.activeUntil), 'HH:mm')}`
              : 'Блокировка выключена'}
          </span>
          {isActive && (
            <span className="text-xs text-muted-strong">
              {state.source === 'focus' ? 'Pomodoro' : 'включена вручную'}
            </span>
          )}
          <span className="ml-auto text-xs text-muted-strong">
            Активных доменов: {sites.filter((site) => site.isActive).length}
          </span>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Загрузка состояния блокировки…</p>
      )}

      <label className="flex items-start gap-2 text-sm">
        <Checkbox
          className="mt-0.5"
          checked={state?.blockOnFocus ?? false}
          disabled={!state || updateSettings.isPending}
          onCheckedChange={(checked) => updateSettings.mutate(checked)}
          aria-label="Блокировать сайты во время работы и перерывов"
        />
        <span>
          Блокировать автоматически во время работы и перерывов
          <span className="block text-xs text-muted-foreground">
            Блокировка действует, пока идёт активная сессия Pomodoro — включая
            короткие и длинные перерывы. Ручная блокировка не прерывается запуском
            или завершением таймера.
          </span>
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Включить сейчас:</span>
        {QUICK_BLOCK_MINUTES.map((minutes) => (
          <Button
            key={minutes}
            variant="outline"
            size="sm"
            disabled={activate.isPending}
            onClick={() => handleActivate(minutes)}
          >
            {minutes} мин
          </Button>
        ))}
        {isActive && (
          <Button variant="ghost" size="sm" disabled={deactivate.isPending} onClick={handleDeactivate}>
            Остановить
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <form onSubmit={handleAdd} className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={domain}
            onChange={(inputEvent) => {
              setDomain(inputEvent.target.value)
              if (error) setError(null)
            }}
            placeholder="youtube.com"
            aria-label="Домен для блокировки"
            className="h-9 sm:max-w-xs"
          />
          <Button
            type="submit"
            variant="outline"
            className="h-9"
            disabled={addSite.isPending || domain.trim() === ''}
          >
            Добавить домен
          </Button>
        </form>

        {sites.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground">
            Список пуст. Добавьте домены, которые отвлекают во время работы.
          </p>
        ) : (
          <ul className="flex list-none flex-col divide-y divide-border rounded-lg border border-border">
            {sites.map((site) => (
              <li key={site.id} className="flex items-center gap-2 px-3 py-2">
                <Checkbox
                  checked={site.isActive}
                  disabled={toggleSite.isPending}
                  onCheckedChange={(checked) =>
                    toggleSite.mutate(
                      { id: site.id, isActive: checked },
                      { onError: (mutationError) => setError(mutationError.message) },
                    )
                  }
                  aria-label={`Блокировать ${site.domain}`}
                />
                <Globe
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span
                  className={`flex-1 text-sm ${
                    site.isActive ? '' : 'text-muted-foreground line-through'
                  }`}
                >
                  {site.domain}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground hover:text-destructive-strong"
                  aria-label={`Удалить домен ${site.domain}`}
                  onClick={() =>
                    removeSite.mutate(site.id, {
                      onError: (mutationError) => setError(mutationError.message),
                    })
                  }
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-destructive-strong">
          {error}
        </p>
      )}

      <ExtensionInstallHint />
    </section>
  )
}
