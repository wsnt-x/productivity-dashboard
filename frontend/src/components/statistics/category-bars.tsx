import { formatDuration, type CategoryTotal } from '@/lib/statistics'

type CategoryBarsProps = {
  data: CategoryTotal[]
}

export function CategoryBars({ data }: CategoryBarsProps) {
  if (data.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        Пока нет завершённых сессий с привязкой к категориям.
      </p>
    )
  }

  return (
    <ul className="flex list-none flex-col gap-3">
      {data.map((item) => (
        <li key={item.category} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 break-words">{item.category}</span>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {formatDuration(item.seconds)} · {Math.round(item.share * 100)}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.max(2, item.share * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
