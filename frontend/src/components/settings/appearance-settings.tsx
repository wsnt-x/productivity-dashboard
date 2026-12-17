import { Check, ImagePlus, Palette } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type CSSProperties } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { useBackground } from '@/hooks/use-background'
import { useClockProgress } from '@/hooks/use-clock-progress'
import { useClockSize } from '@/hooks/use-clock-size'
import { useClockTheme } from '@/hooks/use-clock-theme'
import { useCustomBackground } from '@/hooks/use-custom-background'
import { useTheme } from '@/hooks/use-theme'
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
}

function themePreviewStyle(theme: Theme): CSSProperties {
  const preview = THEME_PREVIEWS[theme]
  return {
    backgroundColor: preview.background,
    borderColor: preview.border,
    color: preview.foreground,
  }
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
  const {
    imageUrl: customBackgroundUrl,
    isLoading: isCustomBackgroundLoading,
    uploadBackground,
    removeBackground,
  } = useCustomBackground()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [backgroundError, setBackgroundError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const clockSizePercent =
    ((clockSize - CLOCK_SIZE_MIN) / (CLOCK_SIZE_MAX - CLOCK_SIZE_MIN)) * 100

  function openBackgroundPicker() {
    setBackgroundError(null)
    fileInputRef.current?.click()
  }

  async function handleBackgroundFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setIsUploading(true)
    setBackgroundError(null)
    try {
      await uploadBackground(file)
      setBackground('custom')
    } catch (error) {
      setBackgroundError(
        error instanceof Error ? error.message : 'Не удалось загрузить фон',
      )
    } finally {
      setIsUploading(false)
    }
  }

  async function handleRemoveBackground() {
    setBackgroundError(null)
    try {
      await removeBackground()
      setBackground('plain')
    } catch (error) {
      setBackgroundError(
        error instanceof Error ? error.message : 'Не удалось удалить фон',
      )
    }
  }

  function handleCustomBackgroundClick() {
    if (customBackgroundUrl) {
      setBackground('custom')
    } else {
      openBackgroundPicker()
    }
  }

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
        <div role="group" aria-label="Тема оформления" className="grid gap-3 sm:grid-cols-2">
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
        <div role="group" aria-label="Фон оформления" className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            aria-pressed={background === 'plain'}
            onClick={() => {
              setBackground('plain')
              setBackgroundError(null)
            }}
            className={cn(
              optionCardClass,
              background === 'plain'
                ? 'border-primary bg-accent'
                : 'border-border hover:bg-muted',
            )}
          >
            <span
              className="block h-16 w-full shrink-0 rounded-lg border border-border bg-background"
              aria-hidden="true"
            />

            <span className="flex items-start gap-2">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm font-medium">Минимализм</span>
                <span className="text-xs text-muted-foreground">
                  Однотонный фон по умолчанию
                </span>
              </span>

              <span
                className={cn(
                  'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border',
                  background === 'plain'
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border text-transparent',
                )}
                aria-hidden="true"
              >
                <Check className="size-3" />
              </span>
            </span>
          </button>

          <div
            className={cn(
              optionCardClass,
              background === 'custom'
                ? 'border-primary bg-accent'
                : 'border-border hover:bg-muted',
            )}
          >
            <button
              type="button"
              aria-pressed={background === 'custom'}
              onClick={handleCustomBackgroundClick}
              className="flex w-full flex-col gap-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span
                className="relative flex h-16 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background"
                aria-hidden="true"
              >
                {customBackgroundUrl ? (
                  <img
                    src={customBackgroundUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus className="size-5 text-muted-foreground" />
                )}
              </span>

              <span className="flex w-full items-start gap-2">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium">Свой фон</span>
                  <span className="text-xs text-muted-foreground">
                    {isCustomBackgroundLoading
                      ? 'Загрузка…'
                      : customBackgroundUrl
                        ? 'Изображение с устройства'
                        : 'Загрузите изображение с устройства'}
                  </span>
                </span>

                <span
                  className={cn(
                    'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border',
                    background === 'custom'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border text-transparent',
                  )}
                  aria-hidden="true"
                >
                  <Check className="size-3" />
                </span>
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={openBackgroundPicker}
                disabled={isUploading || isCustomBackgroundLoading}
              >
                {isUploading ? 'Загрузка…' : customBackgroundUrl ? 'Заменить' : 'Загрузить'}
              </Button>
              {customBackgroundUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => void handleRemoveBackground()}
                >
                  Убрать
                </Button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void handleBackgroundFile(event)}
              aria-label="Файл фона"
            />
          </div>
        </div>

        {backgroundError && (
          <p role="alert" className="text-xs font-medium text-destructive-strong">
            {backgroundError}
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Часы
        </p>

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

        <div role="group" aria-label="Тема часов" className="mt-1 grid gap-3 sm:grid-cols-2">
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

        <label
          htmlFor="show-progress-bar"
          className="mt-2 flex items-start gap-2 text-sm"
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
    </section>
  )
}
