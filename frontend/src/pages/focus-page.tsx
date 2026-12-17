import {
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { ExtensionInstallHint } from '@/components/extension/extension-install-hint'
import { AppLogo } from '@/components/common/app-logo'
import { FocusPlanList } from '@/components/pomodoro/focus-plan-list'
import { PomodoroRing } from '@/components/pomodoro/pomodoro-ring'
import { Button } from '@/components/ui/button'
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
  const { tasks, toggleTask, createTask } = useTasks()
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

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-background/85 px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg text-sm font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <AppLogo className="size-6" />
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
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-10">
        <div className="flex flex-1 flex-col items-center justify-center gap-7 py-6">
          <h1 className="sr-only">Таймер фокуса</h1>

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

            {pipSupported && (
              <Button
                variant="outline"
                size="icon-lg"
                className={cn('size-10', pipActive && 'text-primary')}
                onClick={() => void openMiniTimer()}
                aria-label={
                  pipActive ? 'Перейти к плавающему таймеру' : 'Открыть плавающий таймер'
                }
                aria-pressed={pipActive}
                title={pipActive ? 'Перейти к плавающему таймеру' : 'Плавающий таймер'}
              >
                <PictureInPicture2 />
              </Button>
            )}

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

            {visibleTasks.length > 0 ? (
              <FocusPlanList
                variant="cards"
                className="max-h-64"
                tasks={visibleTasks}
                currentTaskId={current}
                onSelectTask={selectPlanTask}
                onToggleTask={handleToggleTask}
              />
            ) : (
              <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground">
                Активных задач нет. Добавьте задачу выше.
              </p>
            )}
          </div>

          <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
            <nav
              aria-label="Быстрые ссылки"
              className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1"
            >
              <Link to="/settings" className="hover:text-foreground">
                Настройки Pomodoro
              </Link>
            </nav>
            <div className="w-full max-w-sm">
              <ExtensionInstallHint compact />
            </div>
          </div>
        </div>
      </main>

      {DevTesterMenu && (
        <Suspense fallback={null}>
          <DevTesterMenu />
        </Suspense>
      )}
    </div>
  )
}
