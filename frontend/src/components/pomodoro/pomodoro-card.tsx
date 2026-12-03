import { ArrowRight, Pause, Play, Timer } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { FocusPlanPicker } from '@/components/pomodoro/focus-plan-picker'
import { Button } from '@/components/ui/button'
import { useMiniTimer } from '@/hooks/use-mini-timer'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { currentTaskId, formatClock, PHASE_LABELS, sessionsWord } from '@/lib/pomodoro'
import type { Task } from '@/lib/tasks'

type PomodoroCardProps = {
  tasks: Task[]
}

export function PomodoroCard({ tasks }: PomodoroCardProps) {
  const { settings, timer, remainingMs, pause, resume, selectPlan, startFocus, start } =
    usePomodoro()
  const { open: openMiniTimer } = useMiniTimer()
  const navigate = useNavigate()

  const activeTasks = tasks.filter((task) => task.status !== 'completed')
  const currentTask = tasks.find((task) => task.id === currentTaskId(timer))
  const isIdle = timer.status === 'idle'
  const isPlanning = isIdle && timer.phase === 'focus'
  const blockSize = settings.sessionsBeforeLongBreak
  const intervalNumber = Math.min(timer.focusStreak + 1, blockSize)
  const blockComplete = timer.focusStreak >= blockSize
  const selectedDraft = timer.taskIds.filter((taskId) =>
    activeTasks.some((task) => task.id === taskId),
  )

  function handlePlanChange(taskIds: string[]) {
    selectPlan(taskIds)
  }

  function handleStart() {
    void openMiniTimer()
    const plan =
      selectedDraft.length > 0 ? selectedDraft : activeTasks.map((task) => task.id)

    if (
      timer.phase === 'focus' &&
      (timer.focusStreak === 0 || timer.taskIds.length === 0)
    ) {
      startFocus(plan)
    } else {
      start()
    }
    navigate('/')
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
          <p className="text-3xl font-semibold tabular-nums">{formatClock(remainingMs)}</p>
          <p className="text-xs text-muted-foreground">
            {isPlanning
              ? `Блок: ${blockSize} ${sessionsWord(blockSize)} по ${settings.workMinutes} мин · ${blockSize * settings.workMinutes} мин фокуса`
              : `${PHASE_LABELS[timer.phase]}${currentTask ? ` · ${currentTask.title}` : ''}${timer.taskIds.length > 0 ? ` · ${blockComplete ? 'блок завершён' : `${intervalNumber}/${blockSize}`}` : ''}`}
          </p>
        </div>

        {!isPlanning && (
          <div className="flex flex-wrap items-center gap-2">
            {isIdle ? (
              <Button onClick={handleStart}>
                <Play />
                Начать перерыв
              </Button>
            ) : timer.status === 'running' ? (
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
              to="/"
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Открыть таймер
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      {isPlanning && (
        <div className="mt-4 flex flex-col gap-3">
          {activeTasks.length > 0 ? (
            <FocusPlanPicker
              className="max-h-44"
              tasks={activeTasks}
              selectedIds={selectedDraft}
              onChange={handlePlanChange}
            />
          ) : (
            <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground">
              Активных задач нет.{' '}
              <Link to="/tasks" className="font-medium text-primary hover:underline">
                Создать задачу
              </Link>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Выбрано задач: {selectedDraft.length}
            </p>
            <Button onClick={handleStart}>
              <Play />
              {timer.focusStreak > 0 ? 'Продолжить блок' : 'Начать блок'}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
