import { Check, Image, Palette } from 'lucide-react'
import type { CSSProperties } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { useBackground } from '@/hooks/use-background'
import { useClockProgress } from '@/hooks/use-clock-progress'
import { useClockSize } from '@/hooks/use-clock-size'
import { useClockTheme } from '@/hooks/use-clock-theme'
import { useTheme } from '@/hooks/use-theme'
import { BACKGROUND_OPTIONS, type Background } from '@/lib/background'
import {
  CLOCK_SIZE_MAX,
  CLOCK_SIZE_MIN,
  CLOCK_SIZE_STEP,
} from '@/lib/clock-size'
import { CLOCK_THEME_OPTIONS, type ClockTheme } from '@/lib/clock-theme'
import { THEME_OPTIONS, type Theme } from '@/lib/theme'
import { cn } from '@/lib/utils'

const THEME_PREVIEWS: Record<
  Theme,
  { background: string; foreground: string; button: string; border: string }
> = {
  dark: {
    background: '#000000',
    foreground: '#f4f4f5',
    button: '#1c1c1f',
    border: '#26262a',
  },
  white: {
    background: '#ffffff',
    foreground: '#18181b',
    button: '#f4f4f5',
    border: '#e4e4e7',
  },
  paper: {
    background: '#faf9f7',
    foreground: '#1c1917',
    button: '#e7e5e0',
    border: '#e7e5e4',
  },
}

function themePreviewStyle(theme: Theme): CSSProperties {
  const preview = THEME_PREVIEWS[theme]
  return {
    backgroundColor: preview.background,
    borderColor: preview.border,
    color: preview.foreground,
  }
}

function backgroundPreviewStyle(background: Background): CSSProperties {
  if (background === 'glow') {
    return {
      backgroundColor: 'var(--background)',
      backgroundImage:
        'radial-gradient(60% 85% at 50% 0%, var(--bg-preview-glow), transparent 70%), radial-gradient(50% 60% at 90% 100%, var(--bg-preview-glow-2), transparent 70%)',
    }
  }

  if (background === 'grid') {
    return {
      backgroundColor: 'var(--background)',
      backgroundImage:
        'linear-gradient(var(--bg-preview-line) 1px, transparent 1px), linear-gradient(90deg, var(--bg-preview-line) 1px, transparent 1px), radial-gradient(60% 85% at 50% 0%, var(--bg-preview-grid-glow), transparent 70%)',
      backgroundSize: '14px 14px, 14px 14px, 100% 100%',
    }
  }

  return { backgroundColor: 'var(--background)' }
}

function ClockPreview({ theme }: { theme: ClockTheme }) {
  if (theme === 'ring') {
    return (
      <span className="relative grid size-12 place-items-center rounded-full border-[3px] border-border text-[9px] font-bold tabular-nums">
        <span className="absolute -inset-[3px] rounded-full border-[3px] border-transparent border-t-primary" />
        25:00
      </span>
    )
  }

  if (theme === 'mono') {
    return (
      <span className="rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-base font-semibold tracking-wider tabular-nums">
        25:00
      </span>
    )
  }

  if (theme === 'thin') {
    return <span className="text-2xl font-extralight tracking-wide tabular-nums">25:00</span>
  }

  return <span className="text-2xl font-bold tracking-tight tabular-nums">25:00</span>
}

const optionCardClass =
  'flex flex-col gap-3 rounded-xl border p-3 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

export function AppearanceSettings() {
  const { theme, setTheme } = useTheme()
  const { background, setBackground } = useBackground()
  const { clockTheme, setClockTheme } = useClockTheme()
  const { clockSize, setClockSize } = useClockSize()
  const { showProgressBar, setShowProgressBar } = useClockProgress()
  const clockSizePercent =
    ((clockSize - CLOCK_SIZE_MIN) / (CLOCK_SIZE_MAX - CLOCK_SIZE_MIN)) * 100

  return (
    <section
      aria-labelledby="appearance-settings-heading"
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="appearance-settings-heading"
          className="flex items-center gap-1.5 text-sm font-semibold"
        >
          <Palette className="size-4 text-primary" aria-hidden="true" />
          Оформление
        </h2>
        <p className="text-sm text-muted-foreground">
          Тёмная или белая тема, фон и стиль часов. Изменения применяются сразу и сохраняются
          в этом браузере.
        </p>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Тема
        </p>
        <div role="group" aria-label="Тема оформления" className="grid gap-3 sm:grid-cols-3">
          {THEME_OPTIONS.map((option) => {
            const selected = option.id === theme
            const preview = THEME_PREVIEWS[option.id]

            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setTheme(option.id)}
                className={cn(
                  optionCardClass,
                  selected ? 'border-primary bg-accent' : 'border-border hover:bg-muted',
                )}
              >
                <span
                  className="flex h-16 w-full shrink-0 items-center justify-center rounded-lg border"
                  style={themePreviewStyle(option.id)}
                  aria-hidden="true"
                >
                  <span className="flex flex-col items-center gap-1.5">
                    <span
                      className="h-2 w-11 rounded-full"
                      style={{ backgroundColor: preview.foreground }}
                    />
                    <span className="flex gap-1">
                      <span
                        className="size-3 rounded-md"
                        style={{ backgroundColor: preview.button }}
                      />
                      <span
                        className="size-3 rounded-md"
                        style={{ backgroundColor: preview.button }}
                      />
                      <span
                        className="size-3 rounded-md border"
                        style={{
                          backgroundColor: preview.button,
                          borderColor: preview.border,
                        }}
                      />
                    </span>
                  </span>
                </span>

                <span className="flex items-start gap-2">
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm font-medium">{option.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  </span>

                  <span
                    className={cn(
                      'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border',
                      selected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border text-transparent',
                    )}
                    aria-hidden="true"
                  >
                    <Check className="size-3" />
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Фон
        </p>
        <div role="group" aria-label="Фон оформления" className="grid gap-3 sm:grid-cols-3">
          {BACKGROUND_OPTIONS.map((option) => {
            const selected = option.id === background

            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setBackground(option.id)}
                className={cn(
                  optionCardClass,
                  selected ? 'border-primary bg-accent' : 'border-border hover:bg-muted',
                )}
              >
                <span
                  className="block h-16 w-full shrink-0 rounded-lg border border-border"
                  style={backgroundPreviewStyle(option.id)}
                  aria-hidden="true"
                />

                <span className="flex items-start gap-2">
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm font-medium">{option.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  </span>

                  <span
                    className={cn(
                      'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border',
                      selected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border text-transparent',
                    )}
                    aria-hidden="true"
                  >
                    <Check className="size-3" />
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Часы
        </p>
        <div role="group" aria-label="Тема часов" className="grid gap-3 sm:grid-cols-2">
          {CLOCK_THEME_OPTIONS.map((option) => {
            const selected = option.id === clockTheme

            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setClockTheme(option.id)}
                className={cn(
                  optionCardClass,
                  selected ? 'border-primary bg-accent' : 'border-border hover:bg-muted',
                )}
              >
                <span
                  className="flex h-16 w-full shrink-0 items-center justify-center rounded-lg border border-border bg-background"
                  aria-hidden="true"
                >
                  <ClockPreview theme={option.id} />
                </span>

                <span className="flex items-start gap-2">
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm font-medium">{option.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  </span>

                  <span
                    className={cn(
                      'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border',
                      selected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border text-transparent',
                    )}
                    aria-hidden="true"
                  >
                    <Check className="size-3" />
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-2 flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="clock-size" className="text-sm font-medium">
                Размер часов
              </label>
              <span className="text-xs tabular-nums text-muted-foreground">
                {clockSize}%
              </span>
            </div>
            <input
              id="clock-size"
              type="range"
              min={CLOCK_SIZE_MIN}
              max={CLOCK_SIZE_MAX}
              step={CLOCK_SIZE_STEP}
              value={clockSize}
              onChange={(event) => setClockSize(Number(event.target.value))}
              className="range-slider"
              style={{
                background: `linear-gradient(to right, var(--primary) ${clockSizePercent}%, var(--border) ${clockSizePercent}%)`,
              }}
              aria-label="Размер часов"
            />
          </div>

          <label
            htmlFor="show-progress-bar"
            className="flex items-start gap-2 text-sm"
          >
            <Checkbox
              id="show-progress-bar"
              className="mt-0.5"
              checked={showProgressBar}
              onCheckedChange={(checked) => setShowProgressBar(checked)}
            />
            <span>
              Показывать прогресс-бар
              <span className="block text-xs text-muted-foreground">
                Полоса прогресса текущего интервала под часами.
              </span>
            </span>
          </label>
        </div>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Image className="size-3.5" aria-hidden="true" />
        Фон работает и с тёмной, и с белыми темами.
      </p>
    </section>
  )
}
