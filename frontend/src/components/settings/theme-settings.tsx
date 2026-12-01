import { Check, Palette } from 'lucide-react'

import { useTheme } from '@/hooks/use-theme'
import { THEME_OPTIONS } from '@/lib/theme'
import { cn } from '@/lib/utils'

export function ThemeSettings() {
  const { theme, setTheme } = useTheme()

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
          Тема применяется сразу и сохраняется в этом браузере.
        </p>
      </div>

      <div
        role="group"
        aria-label="Тема оформления"
        className="mt-4 grid gap-3 sm:grid-cols-2"
      >
        {THEME_OPTIONS.map((option) => {
          const selected = option.id === theme

          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setTheme(option.id)}
              className={cn(
                'flex items-center gap-3 rounded-xl border p-3 text-left transition-colors outline-none',
                'focus-visible:ring-3 focus-visible:ring-ring/50',
                selected
                  ? 'border-primary bg-accent'
                  : 'border-border hover:bg-muted',
              )}
            >
              <span
                className="flex h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-black/10"
                aria-hidden="true"
              >
                {option.swatches.map((color) => (
                  <span
                    key={color}
                    className="h-full flex-1"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>

              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm font-medium">{option.label}</span>
                <span className="text-xs text-muted-foreground">{option.description}</span>
              </span>

              <span
                className={cn(
                  'grid size-5 shrink-0 place-items-center rounded-full border',
                  selected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border text-transparent',
                )}
                aria-hidden="true"
              >
                <Check className="size-3" />
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
