import {
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  Settings,
  SkipForward,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { ExtensionInstallHint } from '@/components/extension/extension-install-hint'
import { FocusPlanList } from '@/components/pomodoro/focus-plan-list'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useMiniTimer } from '@/hooks/use-mini-timer'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { useTasks } from '@/hooks/use-tasks'
import { currentTaskId, formatClock } from '@/lib/pomodoro'
import { cn } from '@/lib/utils'

const DevTesterMenu = import.meta.env.DEV
  ? lazy(() => import('@/components/DevTesterMenu'))
  : null

export function FocusPage() {
  const {
    settings,
    timer,
    remainingMs,
    todayFocus,
    start,
    pause,
    resume,
    reset,
    skip,
    selectPlan,
    selectPlanTask,
    removeTaskFromPlan,
    startFocus,
  } = usePomodoro()
  const { tasks, toggleTask, createTask, deleteTask } = useTasks()
  const {
    supported: pipSupported,
    isActive: pipActive,
    error: pipError,
    open: openMiniTimer,
  } = useMiniTimer()
  const [isFullscreen, setFullscreen] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')

  const activeTasks = tasks.filter((task) => task.status !== 'completed')
  const planTasks = timer.taskIds
    .map((taskId) => tasks.find((task) => task.id === taskId))
    .filter((task) => task !== undefined)
  const current = currentTaskId(timer)
  const isIdle = timer.status === 'idle'
  const blockSize = settings.sessionsBeforeLongBreak
  const cycleFilled = Math.min(timer.focusStreak, blockSize)
  const selectedDraft = timer.taskIds.filter((taskId) =>
    activeTasks.some((task) => task.id === taskId),
  )
  const plannedTaskIds = new Set(planTasks.map((task) => task.id))
  // Tasks created while a block is running are not in the original plan yet,
  // so append them to the visible list instead of hiding them until next block.
  const unplannedActiveTasks = activeTasks.filter(
    (task) => !plannedTaskIds.has(task.id),
  )
  // While a block has a plan, keep completed tasks visible so they can be
  // struck through. Before the first start the block mirrors active tasks.
  const visibleTasks =
    timer.taskIds.length > 0 ? [...planTasks, ...unplannedActiveTasks] : activeTasks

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

  function handleAddTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = newTaskTitle.trim()
    if (title === '') return

    createTask({
      title,
      description: '',
      status: 'todo',
      priority: 'medium',
      category: null,
      dueDate: null,
    })
    setNewTaskTitle('')
  }

  function handleToggleTask(taskId: string) {
    // Marking a task done before the block starts should not make it vanish.
    if (timer.status === 'idle' && timer.taskIds.length === 0) {
      selectPlan(activeTasks.map((item) => item.id))
    }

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

  function handleDeleteTask(taskId: string) {
    removeTaskFromPlan(taskId)
    deleteTask(taskId)
  }

  function handleStart() {
    // Starting a fresh block drops tasks that were completed elsewhere;
    // continuing a block after a break keeps the current position.
    const plan =
      selectedDraft.length > 0 ? selectedDraft : activeTasks.map((task) => task.id)

    if (
      timer.phase === 'focus' &&
      (timer.focusStreak === 0 || timer.taskIds.length === 0)
    ) {
      startFocus(plan)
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
  const startLabel =
    timer.phase === 'focus'
      ? timer.focusStreak > 0
        ? 'Продолжить блок'
        : 'Начать блок'
      : 'Начать перерыв'
  const timerButtonClass =
    'size-14 rounded-2xl bg-secondary p-0 text-foreground hover:bg-accent sm:size-16'
  const timerIconClass = 'size-6 sm:size-7'

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-background/85 px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
        <span className="text-sm font-semibold tracking-tight">Dayflow</span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим'}
          >
            {isFullscreen ? <Minimize2 /> : <Maximize2 />}
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-10">
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6">
          <h1 className="sr-only">Таймер фокуса</h1>

          <div className="flex flex-col items-center gap-2">
            <p className="text-[clamp(4.5rem,13vw,7.5rem)] leading-none font-bold tracking-tight tabular-nums">
              {formatClock(remainingMs)}
            </p>
            <p className="text-xs text-muted-foreground">{statusLabel}</p>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="flex flex-wrap items-center justify-center gap-3">
              {timer.status === 'running' ? (
                <Button
                  variant="secondary"
                  size="icon-lg"
                  className={timerButtonClass}
                  onClick={pause}
                  aria-label="Пауза"
                  title="Пауза"
                >
                  <Pause className={timerIconClass} />
                </Button>
              ) : timer.status === 'paused' ? (
                <Button
                  variant="secondary"
                  size="icon-lg"
                  className={timerButtonClass}
                  onClick={resume}
                  aria-label="Продолжить"
                  title="Продолжить"
                >
                  <Play className={timerIconClass} />
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="icon-lg"
                  className={timerButtonClass}
                  onClick={handleStart}
                  aria-label={startLabel}
                  title={startLabel}
                >
                  <Play className={timerIconClass} />
                </Button>
              )}

              <Button
                variant="secondary"
                size="icon-lg"
                className={timerButtonClass}
                onClick={reset}
                disabled={isIdle && remainingMs === timer.durationMs}
                aria-label="Сброс"
                title="Сброс"
              >
                <RotateCcw className={timerIconClass} />
              </Button>

              {pipSupported && (
                <Button
                  variant="secondary"
                  size="icon-lg"
                  className={cn(
                    timerButtonClass,
                    pipActive && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
                  )}
                  onClick={() => void openMiniTimer()}
                  aria-label={
                    pipActive ? 'Перейти к плавающему таймеру' : 'Открыть плавающий таймер'
                  }
                  aria-pressed={pipActive}
                  title={pipActive ? 'Перейти к плавающему таймеру' : 'Плавающий таймер'}
                >
                  <PictureInPicture2 className={timerIconClass} />
                </Button>
              )}

              {!isIdle && (
                <Button
                  variant="secondary"
                  size="icon-lg"
                  className={timerButtonClass}
                  onClick={skip}
                  aria-label={timer.phase === 'focus' ? 'К перерыву' : 'К фокусу'}
                  title={timer.phase === 'focus' ? 'К перерыву' : 'К фокусу'}
                >
                  <SkipForward className={timerIconClass} />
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
              {pipError ? (
                <p role="status" className="max-w-xs text-center text-xs text-destructive">
                  {pipError}
                </p>
              ) : !pipSupported ? (
                <p className="max-w-xs text-center text-xs text-muted-foreground">
                  Плавающий таймер не поддерживается этим браузером. Откройте Dayflow в
                  Chrome, Edge или Opera.
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col items-center gap-5 border-t border-border pt-5">
          <div className="w-full max-w-xl">
            <form onSubmit={handleAddTask} className="mb-3 flex gap-2">
              <Input
                value={newTaskTitle}
                onChange={(event) => setNewTaskTitle(event.target.value)}
                aria-label="Название новой задачи"
                placeholder="Новая задача"
                maxLength={200}
                className="h-9 bg-card"
              />
              <Button
                type="submit"
                className="h-9 shrink-0"
                disabled={newTaskTitle.trim() === ''}
              >
                <Plus />
                Добавить
              </Button>
            </form>

            {visibleTasks.length > 0 && (
              <FocusPlanList
                variant="cards"
                className="max-h-64"
                tasks={visibleTasks}
                currentTaskId={current}
                onSelectTask={selectPlanTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
              />
            )}
          </div>

          <div className="w-full max-w-sm">
            <ExtensionInstallHint compact />
          </div>
        </div>
      </main>

      <Link
        to="/settings"
        aria-label="Настройки Pomodoro"
        title="Настройки Pomodoro"
        className={cn(
          buttonVariants({ variant: 'outline', size: 'icon-lg' }),
          'fixed right-4 bottom-4 z-40 size-10 rounded-full bg-card shadow-lg sm:right-6 sm:bottom-6',
        )}
      >
        <Settings className="size-5" />
      </Link>

      {DevTesterMenu && (
        <Suspense fallback={null}>
          <DevTesterMenu />
        </Suspense>
      )}
    </div>
  )
}
