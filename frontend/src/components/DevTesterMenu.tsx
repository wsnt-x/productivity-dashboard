import {
  ChevronDown,
  ChevronUp,
  Coffee,
  FlaskConical,
  ListPlus,
  Play,
  Upload,
  Volume2,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { useTasks } from '@/hooks/use-tasks'
import { playPomodoroChime, primePomodoroSound } from '@/lib/pomodoro-sound'
import { cn } from '@/lib/utils'

export function DevTesterMenu() {
  const { timer, start, resume, skip } = usePomodoro()
  const { createTask } = useTasks()
  const navigate = useNavigate()
  const [isOpen, setOpen] = useState(false)

  if (!import.meta.env.DEV) return null

  function testSound() {
    primePomodoroSound()
    playPomodoroChime('test')
  }

  function testBreakTransition() {
    if (timer.phase === 'focus') {
      // State updates are queued in order: focus -> idle break -> running break.
      skip()
      start()
    } else if (timer.status === 'paused') {
      resume()
    } else if (timer.status === 'idle') {
      start()
    }
    navigate('/')
  }

  function testImporter() {
    navigate('/tasks#task-importer')
    window.setTimeout(() => {
      document
        .getElementById('task-importer')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 250)
  }

  function testCreateTask() {
    createTask({
      title: `Dev test ${new Date().toLocaleTimeString('ru-RU')}`,
      description: 'Задача создана из DevTesterMenu во время проверки.',
      status: 'todo',
      priority: 'medium',
      category: 'Dev test',
      dueDate: null,
    })
    navigate('/tasks')
  }

  function testTaskDuringSession() {
    if (timer.status === 'idle') start()
    testCreateTask()
  }

  return (
    <div className="fixed bottom-4 left-4 z-50 flex flex-col items-start gap-2 print:hidden">
      {isOpen && (
        <div className="flex w-64 flex-col gap-1 rounded-xl border border-border bg-card p-2 shadow-xl">
          <p className="px-2 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Только для разработки
          </p>
          <Button variant="ghost" size="sm" className="justify-start" onClick={testSound}>
            <Volume2 />
            Тест: Звук
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="justify-start"
            onClick={testBreakTransition}
          >
            <Coffee />
            Тест: Переход на Break
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="justify-start"
            onClick={testImporter}
          >
            <Upload />
            Тест: Импорт ЕГЭ
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="justify-start"
            onClick={testCreateTask}
          >
            <ListPlus />
            Тест: Создать задачу
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="justify-start"
            onClick={testTaskDuringSession}
          >
            <Play />
            Тест: Задача в сессии
          </Button>
        </div>
      )}

      <Button
        type="button"
        variant={isOpen ? 'default' : 'outline'}
        size="sm"
        className={cn('gap-1.5 shadow-lg', isOpen && 'bg-fuchsia-600 hover:bg-fuchsia-700')}
        onClick={() => setOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Скрыть меню тестов' : 'Открыть меню тестов'}
      >
        <FlaskConical />
        Dev tests
        {isOpen ? <ChevronDown /> : <ChevronUp />}
      </Button>
    </div>
  )
}

export default DevTesterMenu
