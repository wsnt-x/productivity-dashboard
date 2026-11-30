import { format, parseISO } from 'date-fns'
import { CheckCircle2, ListChecks, Timer, TrendingUp } from 'lucide-react'
import { useState } from 'react'

import { PageShell } from '@/components/common/page-shell'
import { StatCard } from '@/components/common/stat-card'
import { BarChart } from '@/components/statistics/bar-chart'
import { CategoryBars } from '@/components/statistics/category-bars'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { useTasks } from '@/hooks/use-tasks'
import {
  formatDuration,
  getCategoryTotals,
  getDayBuckets,
  getPeriodStats,
  STATS_PERIOD_LABELS,
  STATS_PERIODS,
  type StatsPeriod,
} from '@/lib/statistics'
import { cn } from '@/lib/utils'

export function StatisticsPage() {
  const [now] = useState(() => new Date())
  const [period, setPeriod] = useState<StatsPeriod>('week')
  const { tasks } = useTasks()
  const { sessions } = usePomodoro()

  const stats = getPeriodStats(tasks, sessions, period, now)
  const buckets = getDayBuckets(period, tasks, sessions, now)
  const categories = getCategoryTotals(stats.focusSessions, tasks)
  const tasksById = new Map(tasks.map((task) => [task.id, task.title]))
  const periodLabel = STATS_PERIOD_LABELS[period].toLowerCase()

  return (
    <PageShell
      title="Statistics"
      description="Реальные данные: завершённые сессии, время концентрации и выполненные задачи."
      actions={
        <div
          className="flex rounded-lg border border-border p-0.5"
          role="group"
          aria-label="Период статистики"
        >
          {STATS_PERIODS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={period === option}
              onClick={() => setPeriod(option)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                period === option
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {STATS_PERIOD_LABELS[option]}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Время концентрации"
          value={formatDuration(stats.totalSeconds)}
          icon={Timer}
        />
        <StatCard
          label="Завершённых сессий"
          value={stats.focusSessions.length}
          icon={TrendingUp}
          hint={
            stats.focusSessions.length > 0
              ? `Средняя ${formatDuration(stats.averageSeconds)}`
              : undefined
          }
        />
        <StatCard
          label="Выполнено задач"
          value={stats.completedTasks.length}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Незавершённые задачи"
          value={stats.openTasks.length}
          icon={ListChecks}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section
          aria-labelledby="focus-dynamics-heading"
          className="rounded-xl border border-border bg-card p-5"
        >
          <h2 id="focus-dynamics-heading" className="text-sm font-semibold">
            {period === 'day' ? 'Сессии за сегодня' : 'Концентрация по дням'}
          </h2>

          {period === 'day' ? (
            stats.focusSessions.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                Сегодня ещё нет завершённых фокус-сессий.
              </p>
            ) : (
              <ul className="mt-4 flex list-none flex-col gap-2">
                {[...stats.focusSessions]
                  .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
                  .map((session) => (
                    <li
                      key={session.id}
                      className="flex items-center gap-3 rounded-lg bg-secondary/60 px-3 py-2 text-sm"
                    >
                      <span className="w-12 shrink-0 tabular-nums text-muted-foreground">
                        {format(parseISO(session.startedAt), 'HH:mm')}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {session.taskId
                          ? (tasksById.get(session.taskId) ?? 'Задача удалена')
                          : 'Без задачи'}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {formatDuration(session.durationSeconds)}
                      </span>
                    </li>
                  ))}
              </ul>
            )
          ) : (
            <div className="mt-4">
              <BarChart
                data={buckets.map((bucket) => ({
                  label: bucket.label,
                  value: bucket.focusSeconds,
                }))}
                ariaLabel={`Время концентрации по дням за период «${periodLabel}»`}
                formatValue={(value) => formatDuration(value)}
                emptyLabel="За этот период нет завершённых фокус-сессий."
                labelEvery={period === 'month' ? 5 : 1}
              />
            </div>
          )}
        </section>

        <section
          aria-labelledby="task-dynamics-heading"
          className="rounded-xl border border-border bg-card p-5"
        >
          <h2 id="task-dynamics-heading" className="text-sm font-semibold">
            {period === 'day' ? 'Выполненные задачи' : 'Завершённые задачи по дням'}
          </h2>

          {period === 'day' ? (
            stats.completedTasks.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                Сегодня ещё нет выполненных задач.
              </p>
            ) : (
              <ul className="mt-4 flex list-none flex-col gap-2">
                {[...stats.completedTasks]
                  .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
                  .map((task) => (
                    <li
                      key={task.id}
                      className="flex items-center gap-3 rounded-lg bg-secondary/60 px-3 py-2 text-sm"
                    >
                      <CheckCircle2
                        className="size-4 shrink-0 text-success-strong"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate">{task.title}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {task.completedAt ? format(parseISO(task.completedAt), 'HH:mm') : ''}
                      </span>
                    </li>
                  ))}
              </ul>
            )
          ) : (
            <div className="mt-4">
              <BarChart
                data={buckets.map((bucket) => ({
                  label: bucket.label,
                  value: bucket.completedTasks,
                }))}
                ariaLabel={`Количество выполненных задач по дням за период «${periodLabel}»`}
                formatValue={(value) => `${value} задач`}
                emptyLabel="За этот период нет выполненных задач."
                labelEvery={period === 'month' ? 5 : 1}
              />
            </div>
          )}
        </section>
      </div>

      <section
        aria-labelledby="categories-heading"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-col gap-1">
          <h2 id="categories-heading" className="text-sm font-semibold">
            Время по категориям
          </h2>
          <p className="text-xs text-muted-foreground">
            На основе завершённых фокус-сессий за выбранный период.
          </p>
        </div>
        <div className="mt-4">
          <CategoryBars data={categories} />
        </div>
      </section>
    </PageShell>
  )
}
