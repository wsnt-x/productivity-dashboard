import {
  Focus,
  ListTodo,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  Settings,
  SkipForward,
  Timer,
  X,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'

import { ExtensionInstallHint } from '@/components/extension/extension-install-hint'
import { FocusPlanList } from '@/components/pomodoro/focus-plan-list'
import { ResetTimerDialog } from '@/components/pomodoro/reset-timer-dialog'
import { TimerDisplay } from '@/components/pomodoro/timer-display'
import { SettingsDrawer } from '@/components/settings/settings-drawer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useClockProgress } from '@/hooks/use-clock-progress'
import { useClockSize } from '@/hooks/use-clock-size'
import { useClockTheme } from '@/hooks/use-clock-theme'
import { useFocusMode } from '@/hooks/use-focus-mode'
import { useMiniTimer } from '@/hooks/use-mini-timer'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { useStopwatch } from '@/hooks/use-stopwatch'
import { useTasks } from '@/hooks/use-tasks'
import { currentTaskId, formatClock } from '@/lib/pomodoro'
import { formatStopwatch } from '@/lib/stopwatch'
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
    restartCurrentTimer,
    restartSession,
    skipBreak,
    selectPlan,
    selectPlanTask,
    removeTaskFromPlan,
    startFocus,
  } = usePomodoro()
  const { tasks, toggleTask, createTask, deleteTask } = useTasks()
  const { clockTheme } = useClockTheme()
  const { clockSize } = useClockSize()
  const { showProgressBar } = useClockProgress()
  const { mode, setMode } = useFocusMode()
  const stopwatch = useStopwatch()
  const {
    supported: pipSupported,
    isActive: pipActive,
    error: pipError,
    open: openMiniTimer,
  } = useMiniTimer()
  const [isFullscreen, setFullscreen] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [isResetDialogOpen, setResetDialogOpen] = useState(false)
  const [isSettingsOpen, setSettingsOpen] = useState(false)
  const [isTasksOpen, setTasksOpen] = useState(false)
  const tasksPanelRef = useRef<HTMLElement>(null)
  const tasksButtonRef = useRef<HTMLButtonElement>(null)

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

  useEffect(() => {
    if (!isTasksOpen) return

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node
      if (
        tasksPanelRef.current?.contains(target) ||
        tasksButtonRef.current?.contains(target)
      ) {
        return
      }
      setTasksOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setTasksOpen(false)
      tasksButtonRef.current?.focus()
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isTasksOpen])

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

  function handleToggleMode() {
    if (mode === 'pomodoro') {
      if (timer.status === 'running') pause()
      setMode('stopwatch')
      return
    }

    if (stopwatch.status === 'running') stopwatch.pause()
    setMode('pomodoro')
  }

  const startLabel =
    timer.phase === 'focus'
      ? timer.focusStreak > 0
        ? 'Продолжить блок'
        : 'Начать блок'
      : 'Начать перерыв'
  const timerButtonClass =
    'size-12 rounded-2xl bg-secondary p-0 text-foreground hover:bg-accent sm:size-14'
  const timerIconClass = 'size-5 sm:size-6'
  const pipButton = pipSupported ? (
    <Button
      variant="secondary"
      size="icon-lg"
      className={cn(
        timerButtonClass,
        pipActive && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
      )}
      onClick={() => void openMiniTimer()}
      aria-label={pipActive ? 'Перейти к плавающему таймеру' : 'Открыть плавающий таймер'}
      aria-pressed={pipActive}
      title={pipActive ? 'Перейти к плавающему таймеру' : 'Плавающий таймер'}
    >
      <PictureInPicture2 className={timerIconClass} />
    </Button>
  ) : null

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <span className="text-sm font-semibold tracking-tight">Dayflow</span>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-10">
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6">
          <h1 className="sr-only">{mode === 'stopwatch' ? 'Секундомер' : 'Таймер фокуса'}</h1>

          {mode === 'stopwatch' ? (
            <>
              <TimerDisplay
                clockTheme={clockTheme}
                value={formatStopwatch(stopwatch.elapsedMs)}
                progress={0}
                sizeScale={clockSize / 100}
              />

              <div className="flex flex-wrap items-center justify-center gap-3">
                {stopwatch.status === 'running' ? (
                  <Button
                    variant="secondary"
                    size="icon-lg"
                    className={timerButtonClass}
                    onClick={stopwatch.pause}
                    aria-label="Пауза"
                    title="Пауза"
                  >
                    <Pause className={timerIconClass} />
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="icon-lg"
                    className={timerButtonClass}
                    onClick={stopwatch.start}
                    aria-label={
                      stopwatch.status === 'paused' ? 'Продолжить' : 'Запустить секундомер'
                    }
                    title={
                      stopwatch.status === 'paused' ? 'Продолжить' : 'Запустить секундомер'
                    }
                  >
                    <Play className={timerIconClass} />
                  </Button>
                )}

                <Button
                  variant="secondary"
                  size="icon-lg"
                  className={timerButtonClass}
                  onClick={stopwatch.reset}
                  disabled={stopwatch.status === 'idle' && stopwatch.elapsedMs === 0}
                  aria-label="Сброс"
                  title="Сброс"
                >
                  <RotateCcw className={timerIconClass} />
                </Button>

                {pipButton}
              </div>
            </>
          ) : (
            <>
              <TimerDisplay
                clockTheme={clockTheme}
                value={formatClock(remainingMs)}
                progress={progress}
                sizeScale={clockSize / 100}
              />

              {showProgressBar && (
                <div
                  role="progressbar"
                  aria-label="Прогресс интервала"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress * 100)}
                  className="h-1 w-full max-w-xs overflow-hidden rounded-full bg-border"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-500 ease-linear"
                    style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
                  />
                </div>
              )}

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

              {timer.phase !== 'focus' && (
                <Button
                  variant="secondary"
                  size="icon-lg"
                  className={timerButtonClass}
                  onClick={skipBreak}
                  aria-label="Пропустить перерыв"
                  title="Пропустить перерыв"
                >
                  <SkipForward className={timerIconClass} />
                </Button>
              )}

              <Button
                variant="secondary"
                size="icon-lg"
                className={timerButtonClass}
                onClick={() => setResetDialogOpen(true)}
                disabled={isIdle && remainingMs === timer.durationMs}
                aria-label="Сброс"
                aria-haspopup="dialog"
                title="Сброс"
              >
                <RotateCcw className={timerIconClass} />
              </Button>

              {pipButton}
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
            </>
          )}
        </div>

        <div className="mx-auto w-full max-w-sm">
          <ExtensionInstallHint compact />
        </div>
      </main>

      <ResetTimerDialog
        open={isResetDialogOpen}
        onOpenChange={setResetDialogOpen}
        onRestartCurrentTimer={restartCurrentTimer}
        onRestartSession={() => restartSession(activeTasks.map((task) => task.id))}
      />

      <div className="fixed bottom-4 left-4 z-40 sm:bottom-6 sm:left-6">
        <Button
          ref={tasksButtonRef}
          variant="outline"
          size="icon-lg"
          className={cn(
            'size-10 rounded-full bg-card shadow-lg',
            isTasksOpen && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
          )}
          onClick={() => setTasksOpen((open) => !open)}
          aria-label="Панель задач"
          aria-expanded={isTasksOpen}
          aria-controls="tasks-panel"
          title="Задачи"
        >
          <ListTodo className="size-5" />
        </Button>
      </div>

      {isTasksOpen && (
        <section
          id="tasks-panel"
          ref={tasksPanelRef}
          aria-label="Задачи"
          className="fixed bottom-20 left-4 z-40 flex max-h-[min(32rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2rem))] flex-col gap-3 rounded-2xl border border-border bg-card/95 p-4 shadow-2xl backdrop-blur-xl sm:bottom-24 sm:left-6"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Задачи</h2>
            <Button
              variant="ghost"
              size="icon-xs"
              className="-mr-1 text-muted-foreground hover:text-foreground"
              onClick={() => setTasksOpen(false)}
              aria-label="Закрыть панель задач"
              title="Закрыть"
            >
              <X className="size-4" />
            </Button>
          </div>

          <form onSubmit={handleAddTask} className="flex shrink-0 gap-2">
            <Input
              value={newTaskTitle}
              onChange={(event) => setNewTaskTitle(event.target.value)}
              aria-label="Название новой задачи"
              placeholder="Новая задача"
              maxLength={200}
              className="h-9 bg-background"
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
              variant="panel"
              className="max-h-72 overflow-y-auto pr-1"
              tasks={visibleTasks}
              currentTaskId={current}
              onSelectTask={selectPlanTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
          )}
        </section>
      )}

      <div className="fixed right-4 bottom-4 z-40 flex items-center gap-2 sm:right-6 sm:bottom-6">
        <Button
          variant="outline"
          size="icon-lg"
          className={cn(
            'size-10 rounded-full bg-card shadow-lg',
            mode === 'stopwatch' && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
          )}
          onClick={handleToggleMode}
          aria-label={
            mode === 'pomodoro' ? 'Переключить на секундомер' : 'Переключить на режим фокуса'
          }
          aria-pressed={mode === 'stopwatch'}
          title={mode === 'pomodoro' ? 'Секундомер' : 'Режим фокуса'}
        >
          {mode === 'pomodoro' ? <Timer className="size-5" /> : <Focus className="size-5" />}
        </Button>

        <Button
          variant="outline"
          size="icon-lg"
          className="size-10 rounded-full bg-card shadow-lg"
          onClick={() => setSettingsOpen(true)}
          aria-label="Настройки Pomodoro"
          title="Настройки Pomodoro"
        >
          <Settings className="size-5" />
        </Button>

        <Button
          variant="outline"
          size="icon-lg"
          className="size-10 rounded-full bg-card shadow-lg"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим'}
          title={isFullscreen ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим'}
        >
          {isFullscreen ? <Minimize2 className="size-5" /> : <Maximize2 className="size-5" />}
        </Button>
      </div>

      <SettingsDrawer open={isSettingsOpen} onOpenChange={setSettingsOpen} />

      {DevTesterMenu && (
        <Suspense fallback={null}>
          <DevTesterMenu />
        </Suspense>
      )}
    </div>
  )
}
