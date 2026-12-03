import {
  ChevronDown,
  ChevronUp,
  FlaskConical,
  RefreshCw,
  ShieldCheck,
  Upload,
  Volume2,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { playPomodoroChime, primePomodoroSound } from '@/lib/pomodoro-sound'
import { cn } from '@/lib/utils'

export function DevTesterMenu() {
  const { timer, preferences, updatePreferences, start, resume, skip } = usePomodoro()
  const navigate = useNavigate()
  const [isOpen, setOpen] = useState(false)

  if (!import.meta.env.DEV) return null

  function testSound() {
    primePomodoroSound()
    playPomodoroChime('test')
  }

  function testAutoCycle() {
    updatePreferences({ autoStartNextPhase: !preferences.autoStartNextPhase })
    navigate('/')
  }

  function testImporter() {
    navigate('/tasks')
    window.setTimeout(() => {
      document
        .getElementById('task-importer')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 250)
  }

  function testBreakBlocking() {
    if (timer.phase === 'focus') {
      // Queued state updates run in order: focus -> break -> running break.
      skip()
      start()
    } else if (timer.status === 'paused') {
      resume()
    } else if (timer.status === 'idle') {
      start()
    }
    navigate('/settings')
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
            Тест: Звук таймера
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="justify-start"
            onClick={testAutoCycle}
          >
            <RefreshCw />
            Тест: Авто-цикл
            <span className="ml-auto text-[11px] text-muted-foreground">
              {preferences.autoStartNextPhase ? 'вкл' : 'выкл'}
            </span>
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
            onClick={testBreakBlocking}
          >
            <ShieldCheck />
            Тест: Блокировка на перерыве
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
