import { useState, type FormEvent } from 'react'
import { Volume2 } from 'lucide-react'

import { AppearanceSettings } from '@/components/settings/appearance-settings'
import { BlockerSettings } from '@/components/settings/blocker-settings'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { DEFAULT_POMODORO_SETTINGS, type PomodoroSettings } from '@/lib/pomodoro'
import {
  POMODORO_SOUND_OPTIONS,
  playPomodoroChime,
  primePomodoroSound,
  type PomodoroSound,
} from '@/lib/pomodoro-sound'
import { cn } from '@/lib/utils'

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

function isWakeLockSupported(): boolean {
  if (typeof navigator === 'undefined') return false
  const wakeLock = (navigator as Navigator & { wakeLock?: { request?: unknown } }).wakeLock
  return typeof wakeLock?.request === 'function'
}

export function SettingsContent() {
  const { settings, updateSettings, preferences, updatePreferences, timer } =
    usePomodoro()
  const [wakeLockSupported] = useState(isWakeLockSupported)
  const [form, setForm] = useState<SettingsForm>(() => toForm(settings))
  const [error, setError] = useState<string | null>(null)
  const [isSaved, setSaved] = useState(false)
  const [isSaving, setSaving] = useState(false)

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

  function previewSound(soundId: PomodoroSound = preferences.soundId) {
    primePomodoroSound()
    playPomodoroChime('test', soundId, preferences.soundVolume)
  }

  function selectSound(soundId: PomodoroSound) {
    updatePreferences({ soundId })
    previewSound(soundId)
  }

  return (
    <div className="flex flex-col gap-6">
      <AppearanceSettings />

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

          <div className="flex flex-col gap-3">
            <label htmlFor="pomodoro-sound" className="flex items-start gap-2 text-sm">
              <Checkbox
                id="pomodoro-sound"
                className="mt-0.5"
                checked={preferences.soundEnabled}
                onCheckedChange={(checked) =>
                  updatePreferences({ soundEnabled: checked })
                }
              />
              <span>
                Звуковой сигнал при смене обстановки
                <span className="block text-xs text-muted-foreground">
                  Короткий встроенный сигнал при переходе между фокусом и перерывом.
                </span>
              </span>
            </label>

            {preferences.soundEnabled && (
              <div className="ml-6 flex flex-col gap-4 rounded-xl border border-border bg-background/40 p-3.5">
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Звук
                  </span>
                  <div
                    role="group"
                    aria-label="Выбор звука"
                    className="grid gap-2 sm:grid-cols-2"
                  >
                    {POMODORO_SOUND_OPTIONS.map((option) => {
                      const selected = preferences.soundId === option.id

                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => selectSound(option.id)}
                          className={cn(
                            'rounded-lg border px-3 py-2 text-left transition-colors outline-none',
                            'focus-visible:ring-3 focus-visible:ring-ring/50',
                            selected
                              ? 'border-primary bg-accent'
                              : 'border-border hover:bg-muted',
                          )}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium">{option.label}</span>
                            {selected && (
                              <span
                                className="size-2 rounded-full bg-primary"
                                aria-hidden="true"
                              />
                            )}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {option.description}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="pomodoro-volume" className="text-sm font-medium">
                      Громкость
                    </label>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {preferences.soundVolume}%
                    </span>
                  </div>
                  <input
                    id="pomodoro-volume"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={preferences.soundVolume}
                    onChange={(event) =>
                      updatePreferences({ soundVolume: Number(event.target.value) })
                    }
                    className="volume-slider"
                    style={{
                      background: `linear-gradient(to right, var(--primary) ${preferences.soundVolume}%, var(--border) ${preferences.soundVolume}%)`,
                    }}
                    aria-label="Громкость звука"
                  />
                </div>

                <div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => previewSound()}
                  >
                    <Volume2 />
                    Прослушать
                  </Button>
                </div>
              </div>
            )}
          </div>

          <label htmlFor="keep-screen-awake" className="flex items-start gap-2 text-sm">
            <Checkbox
              id="keep-screen-awake"
              className="mt-0.5"
              checked={preferences.keepScreenAwake}
              disabled={!wakeLockSupported}
              onCheckedChange={(checked) =>
                updatePreferences({ keepScreenAwake: checked })
              }
            />
            <span>
              Предотвращать выключение экрана
              <span className="block text-xs text-muted-foreground">
                Пока таймер запущен, экран не будет гаснуть.
                {!wakeLockSupported &&
                  ' Этот браузер не поддерживает функцию удержания экрана.'}
              </span>
            </span>
          </label>
        </div>
      </section>

      <BlockerSettings />
    </div>
  )
}
