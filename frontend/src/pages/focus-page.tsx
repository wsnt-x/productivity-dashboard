import { ArrowLeft, Maximize2, Minimize2, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { SelectField } from '@/components/common/select-field'
import { ExtensionInstallHint } from '@/components/extension/extension-install-hint'
import { PomodoroRing } from '@/components/pomodoro/pomodoro-ring'
import { Button } from '@/components/ui/button'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { useTasks } from '@/hooks/use-tasks'
import { formatClock, PHASE_LABELS } from '@/lib/pomodoro'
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
    selectTask,
  } = usePomodoro()
  const { tasks } = useTasks()
  const [isFullscreen, setFullscreen] = useState(false)

  const activeTasks = tasks.filter((task) => task.status !== 'completed')
  const currentTask = tasks.find((task) => task.id === timer.taskId)
  const isIdle = timer.status === 'idle'
  const cycleFilled = Math.min(timer.focusStreak, settings.sessionsBeforeLongBreak)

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

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-8 px-4 pb-14">
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {PHASE_LABELS[timer.phase]}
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
              <Button size="lg" className="h-10 px-5" onClick={start}>
                <Play />
                {timer.phase === 'focus' ? 'Начать фокус' : 'Начать перерыв'}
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
              aria-label={`Сессий до длинного перерыва: ${cycleFilled} из ${settings.sessionsBeforeLongBreak}`}
            >
              {Array.from({ length: settings.sessionsBeforeLongBreak }).map((_, index) => (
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

        <div className="flex w-full max-w-xs flex-col items-center gap-2">
          <label
            htmlFor="focus-task"
            className="text-xs font-medium text-muted-foreground"
          >
            Задача сессии
          </label>
          <SelectField
            id="focus-task"
            value={timer.taskId ?? ''}
            options={[
              { value: '', label: 'Без задачи' },
              ...activeTasks.map((task) => ({ value: task.id, label: task.title })),
            ]}
            onValueChange={(value) => selectTask(value === '' ? null : value)}
            disabled={!isIdle}
            className="w-full"
            aria-label="Задача для Pomodoro-сессии"
          />
          {activeTasks.length === 0 && (
            <p className="text-center text-xs text-muted-foreground">
              Активных задач нет.{' '}
              <Link to="/tasks" className="font-medium text-primary hover:underline">
                Создать задачу
              </Link>
            </p>
          )}
          <Link to="/settings" className="text-xs text-muted-foreground hover:text-foreground">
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
