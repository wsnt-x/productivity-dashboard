import { ArrowLeft, Maximize2, Minimize2, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { ExtensionInstallHint } from '@/components/extension/extension-install-hint'
import { FocusPlanList } from '@/components/pomodoro/focus-plan-list'
import { FocusPlanPicker } from '@/components/pomodoro/focus-plan-picker'
import { PomodoroRing } from '@/components/pomodoro/pomodoro-ring'
import { Button } from '@/components/ui/button'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { useTasks } from '@/hooks/use-tasks'
import { currentTaskId, formatClock, PHASE_LABELS, sessionsWord } from '@/lib/pomodoro'
import { cn } from '@/lib/utils'

export function FocusPage() {
  const {
    settings,
    timer,
    remainingMs,
    progress,
    todayFocus,
    start,
    pause,
    resume,
    reset,
    skip,
    selectPlan,
    selectPlanTask,
    startFocus,
  } = usePomodoro()
  const { tasks, toggleTask } = useTasks()
  const [isFullscreen, setFullscreen] = useState(false)

  const activeTasks = tasks.filter((task) => task.status !== 'completed')
  const planTasks = timer.taskIds
    .map((taskId) => tasks.find((task) => task.id === taskId))
    .filter((task) => task !== undefined)
  const current = currentTaskId(timer)
  const currentTask = tasks.find((task) => task.id === current)
  const isIdle = timer.status === 'idle'
  const blockSize = settings.sessionsBeforeLongBreak
  const intervalNumber = Math.min(timer.focusStreak + 1, blockSize)
  const blockComplete = timer.focusStreak >= blockSize
  const cycleFilled = Math.min(timer.focusStreak, blockSize)
  const completedTasks = planTasks.filter((task) => task.status === 'completed').length
  const selectedDraft = timer.taskIds.filter((taskId) =>
    activeTasks.some((task) => task.id === taskId),
  )

  useEffect(() => {
    function handleFullscreenChange() {
      setFullscreen(document.fullscreenElement !== null)
    }

    handleFullscreenChange()
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      // Fullscreen can be blocked by the browser — the timer keeps working without it.
    }
  }

  function handlePlanChange(taskIds: string[]) {
    selectPlan(taskIds)
  }

  function handleToggleTask(taskId: string) {
    const task = tasks.find((item) => item.id === taskId)
    const willComplete = task !== undefined && task.status !== 'completed'
    toggleTask(taskId)

    // Keep the block moving: once the current task is done, the next
    // unfinished task becomes current without waiting for the interval end.
    if (willComplete && taskId === current) {
      const next = planTasks.find(
        (item) => item.id !== taskId && item.status !== 'completed',
      )
      if (next) selectPlanTask(next.id)
    }
  }

  function handleStart() {
    // Starting a fresh block drops tasks that were completed elsewhere;
    // continuing a block after a break keeps the current position.
    if (timer.phase === 'focus' && timer.focusStreak === 0) {
      startFocus(selectedDraft)
      return
    }

    start()
  }

  const statusLabel =
    timer.status === 'paused'
      ? 'Пауза'
      : timer.status === 'running'
        ? timer.phase === 'focus'
          ? 'Идёт сессия концентрации'
          : 'Время отдохнуть'
        : 'Готово к старту'

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg text-sm font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <img src="/dayflow.svg" alt="" className="size-6" aria-hidden="true" />
          Dayflow
        </Link>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим'}
          >
            {isFullscreen ? <Minimize2 /> : <Maximize2 />}
          </Button>
          <Link
            to="/"
            className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Выйти
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-7 px-4 pb-14">
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {PHASE_LABELS[timer.phase]}
            {timer.taskIds.length > 0 &&
              ` · ${blockComplete ? 'блок завершён' : `сессия ${intervalNumber} из ${blockSize}`}`}
          </p>
          <h1 className="max-w-lg text-xl font-semibold tracking-tight break-words">
            {currentTask ? currentTask.title : 'Без задачи'}
          </h1>
        </div>

        <PomodoroRing progress={progress} size={272}>
          <p className="text-5xl font-semibold tabular-nums">{formatClock(remainingMs)}</p>
          <p className="text-xs text-muted-foreground">{statusLabel}</p>
        </PomodoroRing>

        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {timer.status === 'running' ? (
              <Button size="lg" className="h-10 px-5" onClick={pause}>
                <Pause />
                Пауза
              </Button>
            ) : timer.status === 'paused' ? (
              <Button size="lg" className="h-10 px-5" onClick={resume}>
                <Play />
                Продолжить
              </Button>
            ) : (
              <Button size="lg" className="h-10 px-5" onClick={handleStart}>
                <Play />
                {timer.phase === 'focus'
                  ? timer.focusStreak > 0
                    ? 'Продолжить блок'
                    : 'Начать блок'
                  : 'Начать перерыв'}
              </Button>
            )}

            <Button
              variant="outline"
              size="lg"
              className="h-10"
              onClick={reset}
              disabled={isIdle && remainingMs === timer.durationMs}
            >
              <RotateCcw />
              Сброс
            </Button>

            {!isIdle && (
              <Button variant="ghost" size="lg" className="h-10" onClick={skip}>
                <SkipForward />
                {timer.phase === 'focus' ? 'К перерыву' : 'К фокусу'}
              </Button>
            )}
          </div>

          <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
            <p>
              Сессий сегодня: {todayFocus.count}
              {todayFocus.totalSeconds > 0 &&
                ` · ${Math.round(todayFocus.totalSeconds / 60)} мин концентрации`}
            </p>
            <div
              className="flex gap-1.5"
              role="img"
              aria-label={`Сессий в блоке: ${cycleFilled} из ${blockSize}`}
            >
              {Array.from({ length: blockSize }).map((_, index) => (
                <span
                  key={index}
                  className={cn(
                    'size-2 rounded-full',
                    index < cycleFilled ? 'bg-primary' : 'bg-border',
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        <section
          aria-labelledby="focus-plan-heading"
          className="w-full rounded-xl border border-border bg-card p-4 text-left"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <h2 id="focus-plan-heading" className="text-sm font-semibold">
                План фокуса
              </h2>
              <p className="text-xs text-muted-foreground">
                {isIdle
                  ? `Блок: ${blockSize} ${sessionsWord(blockSize)} по ${settings.workMinutes} мин (${blockSize * settings.workMinutes} мин фокуса). Отметьте задачи, которые нужно закрыть.`
                  : `${completedTasks} из ${planTasks.length} задач выполнено`}
              </p>
            </div>
            <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
              {blockComplete ? 'Блок завершён' : `Сессия ${intervalNumber} из ${blockSize}`}
            </span>
          </div>

          {isIdle ? (
            activeTasks.length > 0 ? (
              <>
                <FocusPlanPicker
                  className="mt-3 max-h-52"
                  tasks={activeTasks}
                  selectedIds={selectedDraft}
                  onChange={handlePlanChange}
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  Выбрано задач: {selectedDraft.length}
                </p>
              </>
            ) : (
              <p className="mt-3 rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground">
                Активных задач нет.{' '}
                <Link to="/tasks" className="font-medium text-primary hover:underline">
                  Создать задачу
                </Link>
              </p>
            )
          ) : (
            <FocusPlanList
              className="mt-3 max-h-52 overflow-y-auto"
              tasks={planTasks}
              currentTaskId={current}
              onSelectTask={selectPlanTask}
              onToggleTask={handleToggleTask}
            />
          )}
        </section>

        <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
          <Link to="/settings" className="hover:text-foreground">
            Настройки Pomodoro
          </Link>
          <div className="w-full max-w-sm">
            <ExtensionInstallHint compact />
          </div>
        </div>
      </main>
    </div>
  )
}
