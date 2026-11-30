import { cn } from '@/lib/utils'

type BarChartProps = {
  data: { label: string; value: number }[]
  ariaLabel: string
  formatValue: (value: number) => string
  emptyLabel: string
  labelEvery?: number
}

export function BarChart({
  data,
  ariaLabel,
  formatValue,
  emptyLabel,
  labelEvery = 1,
}: BarChartProps) {
  const max = Math.max(1, ...data.map((item) => item.value))
  const isEmpty = data.every((item) => item.value === 0)

  if (isEmpty) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        {emptyLabel}
      </p>
    )
  }

  return (
    <div role="list" aria-label={ariaLabel} className="flex h-40 items-stretch gap-1">
      {data.map((item, index) => (
        <div
          key={`${item.label}-${index}`}
          role="listitem"
          aria-label={`${item.label}: ${formatValue(item.value)}`}
          title={`${item.label}: ${formatValue(item.value)}`}
          className="flex h-full flex-1 flex-col items-center gap-1"
        >
          <div className="flex w-full flex-1 items-end">
            <div
              className={cn(
                'w-full rounded-t transition-colors',
                item.value > 0 ? 'bg-primary/80 hover:bg-primary' : 'bg-border',
              )}
              style={{
                height: item.value > 0 ? `${Math.max(4, (item.value / max) * 100)}%` : '2px',
              }}
            />
          </div>
          <span className="h-3 text-[10px] leading-none text-muted-foreground" aria-hidden="true">
            {index % labelEvery === 0 ? item.label : ''}
          </span>
        </div>
      ))}
    </div>
  )
}
