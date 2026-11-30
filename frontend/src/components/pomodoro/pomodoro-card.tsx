import { ArrowRight, Pause, Play, Timer } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { SelectField } from '@/components/common/select-field'
import { Button } from '@/components/ui/button'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { formatClock, PHASE_LABELS } from '@/lib/pomodoro'
import type { Task } from '@/lib/tasks'

type PomodoroCardProps = {
  tasks: Task[]
}

export function PomodoroCard({ tasks }: PomodoroCardProps) {
  const { settings, timer, remainingMs, pause, resume, startFocus } = usePomodoro()
  const [selectedTaskId, setSelectedTaskId] = useState('')
  const navigate = useNavigate()

  const activeTasks = tasks.filter((task) => task.status !== 'completed')
  const currentTask = tasks.find((task) => task.id === timer.taskId)
  const isIdle = timer.status === 'idle'

  function handleStart() {
    startFocus(selectedTaskId === '' ? null : selectedTaskId)
    navigate('/focus')
  }

  return (
    <section
      aria-labelledby="pomodoro-heading"
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2
            id="pomodoro-heading"
            className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase"
          >
            <Timer className="size-3.5" aria-hidden="true" />
            Pomodoro
          </h2>
          <p className="text-3xl font-semibold tabular-nums">
            {formatClock(isIdle ? settings.workMinutes * 60_000 : remainingMs)}
          </p>
          <p className="text-xs text-muted-foreground">
            {isIdle
              ? `Фокус-сессия на ${settings.workMinutes} мин`
              : `${PHASE_LABELS[timer.phase]} · ${currentTask ? currentTask.title : 'Без задачи'}`}
          </p>
        </div>

        {isIdle ? (
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <SelectField
              value={selectedTaskId}
              options={[
                { value: '', label: 'Без задачи' },
                ...activeTasks.map((task) => ({ value: task.id, label: task.title })),
              ]}
              onValueChange={setSelectedTaskId}
              aria-label="Задача для Pomodoro-сессии"
              className="w-full sm:w-56"
            />
            <Button onClick={handleStart}>
              <Play />
              Начать фокус
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {timer.status === 'running' ? (
              <Button variant="outline" onClick={pause}>
                <Pause />
                Пауза
              </Button>
            ) : (
              <Button onClick={resume}>
                <Play />
                Продолжить
              </Button>
            )}
            <Link
              to="/focus"
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Открыть Focus
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
