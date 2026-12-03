import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { PageShell } from '@/components/common/page-shell'
import { BlockerSettings } from '@/components/settings/blocker-settings'
import { ThemeSettings } from '@/components/settings/theme-settings'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { resetStatistics } from '@/lib/api'
import { DEFAULT_POMODORO_SETTINGS, type PomodoroSettings } from '@/lib/pomodoro'

type SettingsForm = {
  work: string
  short: string
  long: string
  sessions: string
}

function toForm(settings: PomodoroSettings): SettingsForm {
  return {
    work: String(settings.workMinutes),
    short: String(settings.shortBreakMinutes),
    long: String(settings.longBreakMinutes),
    sessions: String(settings.sessionsBeforeLongBreak),
  }
}

function parseNumber(value: string, min: number, max: number): number | null {
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) return null
  return parsed
}

export function SettingsPage() {
  const {
    settings,
    updateSettings,
    preferences,
    updatePreferences,
    timer,
    clearSessions,
  } = usePomodoro()
  const [form, setForm] = useState<SettingsForm>(() => toForm(settings))
  const [error, setError] = useState<string | null>(null)
  const [isSaved, setSaved] = useState(false)
  const [isSaving, setSaving] = useState(false)
  const [isResetOpen, setResetOpen] = useState(false)
  const [isResetting, setResetting] = useState(false)
  const [resetStatus, setResetStatus] = useState<string | null>(null)
  const [resetError, setResetError] = useState<string | null>(null)

  function updateField(field: keyof SettingsForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    setSaved(false)
    setError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const work = parseNumber(form.work, 1, 180)
    const short = parseNumber(form.short, 1, 60)
    const long = parseNumber(form.long, 1, 120)
    const sessions = parseNumber(form.sessions, 1, 12)

    if (work === null || short === null || long === null || sessions === null) {
      setError(
        'Проверьте значения: работа 1–180 мин, короткий перерыв 1–60 мин, длинный перерыв 1–120 мин, сессий до длинного перерыва 1–12.',
      )
      setSaved(false)
      return
    }

    const next: PomodoroSettings = {
      workMinutes: work,
      shortBreakMinutes: short,
      longBreakMinutes: long,
      sessionsBeforeLongBreak: sessions,
    }

    setSaving(true)
    try {
      await updateSettings(next)
      setForm(toForm(next))
      setError(null)
      setSaved(true)
    } catch (error) {
      setSaved(false)
      setError(
        error instanceof Error ? error.message : 'Не удалось сохранить настройки',
      )
    } finally {
      setSaving(false)
    }
  }

  function handleDefaults() {
    setForm(toForm(DEFAULT_POMODORO_SETTINGS))
    setError(null)
    setSaved(false)
  }

  async function handleResetStatistics() {
    setResetting(true)
    setResetError(null)

    try {
      const result = await resetStatistics()
      clearSessions()
      setResetOpen(false)
      setResetStatus(
        result.deletedSessions > 0
          ? `Удалено сессий: ${result.deletedSessions}. Статистика обнулена.`
          : 'Статистика уже была пуста.',
      )
    } catch (error) {
      setResetError(
        error instanceof Error ? error.message : 'Не удалось сбросить статистику',
      )
    } finally {
      setResetting(false)
    }
  }

  return (
    <PageShell
      title="Settings"
      description="Оформление, настройки Pomodoro и блокировки отвлекающих сайтов."
    >
      <ThemeSettings />

      <section
        aria-labelledby="pomodoro-settings-heading"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-col gap-1">
          <h2 id="pomodoro-settings-heading" className="text-sm font-semibold">
            Pomodoro
          </h2>
          <p className="text-sm text-muted-foreground">
            Длительности интервалов и количество сессий до длинного перерыва.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="work-minutes">Рабочая сессия, мин</Label>
              <Input
                id="work-minutes"
                type="number"
                inputMode="numeric"
                min={1}
                max={180}
                step={1}
                value={form.work}
                onChange={(event) => updateField('work', event.target.value)}
                className="h-9"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="short-break-minutes">Короткий перерыв, мин</Label>
              <Input
                id="short-break-minutes"
                type="number"
                inputMode="numeric"
                min={1}
                max={60}
                step={1}
                value={form.short}
                onChange={(event) => updateField('short', event.target.value)}
                className="h-9"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="long-break-minutes">Длинный перерыв, мин</Label>
              <Input
                id="long-break-minutes"
                type="number"
                inputMode="numeric"
                min={1}
                max={120}
                step={1}
                value={form.long}
                onChange={(event) => updateField('long', event.target.value)}
                className="h-9"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sessions-before-long">Сессий до длинного перерыва</Label>
              <Input
                id="sessions-before-long"
                type="number"
                inputMode="numeric"
                min={1}
                max={12}
                step={1}
                value={form.sessions}
                onChange={(event) => updateField('sessions', event.target.value)}
                className="h-9"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-destructive-strong">
              {error}
            </p>
          )}

          {timer.status !== 'idle' && (
            <p className="text-xs text-muted-foreground">
              Новые длительности применятся к следующим интервалам. Текущая сессия продолжится
              по прежним настройкам.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Сохранение…' : 'Сохранить'}
            </Button>
            <Button type="button" variant="ghost" onClick={handleDefaults}>
              Значения по умолчанию
            </Button>
            {isSaved && (
              <p role="status" className="text-xs font-medium text-success-strong">
                Настройки сохранены
              </p>
            )}
          </div>
        </form>

        <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4">
          <label htmlFor="auto-start-phases" className="flex items-start gap-2 text-sm">
            <Checkbox
              id="auto-start-phases"
              className="mt-0.5"
              checked={preferences.autoStartNextPhase}
              onCheckedChange={(checked) =>
                updatePreferences({ autoStartNextPhase: checked })
              }
            />
            <span>
              Автоматически запускать следующий интервал
              <span className="block text-xs text-muted-foreground">
                После работы сразу начнётся перерыв, после перерыва — новая рабочая сессия.
              </span>
            </span>
          </label>

          <label htmlFor="pomodoro-sound" className="flex items-start gap-2 text-sm">
            <Checkbox
              id="pomodoro-sound"
              className="mt-0.5"
              checked={preferences.soundEnabled}
              onCheckedChange={(checked) => updatePreferences({ soundEnabled: checked })}
            />
            <span>
              Звуковой сигнал по окончании интервала
              <span className="block text-xs text-muted-foreground">
                Короткий встроенный сигнал браузера, без внешних аудиофайлов.
              </span>
            </span>
          </label>
        </div>
      </section>

      <BlockerSettings />

      <section
        aria-labelledby="data-settings-heading"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-col gap-1">
          <h2 id="data-settings-heading" className="text-sm font-semibold">
            Данные
          </h2>
          <p className="text-sm text-muted-foreground">
            Сброс статистики удаляет всю историю Pomodoro-сессий: время концентрации, сессии и
            графики. Задачи, дедлайны и статусы остаются.
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            variant="destructive"
            onClick={() => {
              setResetStatus(null)
              setResetError(null)
              setResetOpen(true)
            }}
          >
            <Trash2 />
            Сбросить статистику
          </Button>
          {resetStatus && (
            <p role="status" className="text-xs font-medium text-success-strong">
              {resetStatus}
            </p>
          )}
        </div>
      </section>

      <AlertDialog
        open={isResetOpen}
        onOpenChange={(open) => {
          if (!isResetting) setResetOpen(open)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Сбросить статистику?</AlertDialogTitle>
            <AlertDialogDescription>
              Вся история Pomodoro-сессий будет удалена без возможности восстановления. Задачи
              и их статусы останутся на месте.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {resetError && (
            <p role="alert" className="text-xs font-medium text-destructive-strong">
              {resetError}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isResetting}>Отмена</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isResetting}
              onClick={handleResetStatistics}
            >
              {isResetting ? 'Сброс…' : 'Сбросить'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageShell>
  )
}
