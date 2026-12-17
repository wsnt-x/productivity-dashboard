import { Check, Image } from 'lucide-react'
import type { CSSProperties } from 'react'

import { useBackground } from '@/hooks/use-background'
import { BACKGROUND_OPTIONS, type Background } from '@/lib/background'
import { cn } from '@/lib/utils'

function previewStyle(background: Background): CSSProperties {
  if (background === 'glow') {
    return {
      backgroundColor: 'var(--background)',
      backgroundImage:
        'radial-gradient(60% 85% at 50% 0%, rgba(255, 255, 255, 0.14), transparent 70%), radial-gradient(50% 60% at 90% 100%, rgba(255, 255, 255, 0.07), transparent 70%)',
    }
  }

  if (background === 'grid') {
    return {
      backgroundColor: 'var(--background)',
      backgroundImage:
        'linear-gradient(rgba(255, 255, 255, 0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.07) 1px, transparent 1px), radial-gradient(60% 85% at 50% 0%, rgba(255, 255, 255, 0.12), transparent 70%)',
      backgroundSize: '14px 14px, 14px 14px, 100% 100%',
    }
  }

  return { backgroundColor: 'var(--background)' }
}

export function BackgroundSettings() {
  const { background, setBackground } = useBackground()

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
          <Image className="size-4 text-primary" aria-hidden="true" />
          Оформление
        </h2>
        <p className="text-sm text-muted-foreground">
          Тёмная минималистичная тема. Фон применяется сразу и сохраняется в этом браузере.
        </p>
      </div>

      <div
        role="group"
        aria-label="Фон оформления"
        className="mt-4 grid gap-3 sm:grid-cols-3"
      >
        {BACKGROUND_OPTIONS.map((option) => {
          const selected = option.id === background

          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setBackground(option.id)}
              className={cn(
                'flex flex-col gap-3 rounded-xl border p-3 text-left transition-colors outline-none',
                'focus-visible:ring-3 focus-visible:ring-ring/50',
                selected
                  ? 'border-primary bg-accent'
                  : 'border-border hover:bg-muted',
              )}
            >
              <span
                className="block h-20 w-full shrink-0 rounded-lg border border-border"
                style={previewStyle(option.id)}
                aria-hidden="true"
              />

              <span className="flex items-start gap-2">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium">{option.label}</span>
                  <span className="text-xs text-muted-foreground">{option.description}</span>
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
    </section>
  )
}
