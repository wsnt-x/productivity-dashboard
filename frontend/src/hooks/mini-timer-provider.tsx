import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { MiniTimerWindow } from '@/components/pomodoro/mini-timer-window'
import { useCustomBackground } from '@/hooks/use-custom-background'
import { useFocusMode } from '@/hooks/use-focus-mode'
import { MiniTimerContext, type MiniTimerContextValue } from '@/hooks/use-mini-timer'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { useStopwatch } from '@/hooks/use-stopwatch'
import { isBackground, type Background } from '@/lib/background'
import { normalizeClockSize } from '@/lib/clock-size'
import { isClockTheme, type ClockTheme } from '@/lib/clock-theme'
import { formatClock, PHASE_LABELS } from '@/lib/pomodoro'
import { formatStopwatch } from '@/lib/stopwatch'
import { isTheme, type Theme } from '@/lib/theme'

const PIP_WIDTH = 320
const PIP_HEIGHT = 360

type DocumentPictureInPictureApi = {
  requestWindow: (options?: {
    width?: number
    height?: number
    disallowReturnToOpener?: boolean
  }) => Promise<Window>
  window: Window | null
}

type WindowWithDocumentPip = Window & {
  documentPictureInPicture?: DocumentPictureInPictureApi
}

type PipAppearance = {
  theme: Theme
  background: Background
  clock: ClockTheme
  clockSize: number
  progressBar: boolean
}

function getDocumentPictureInPicture(): DocumentPictureInPictureApi | null {
  const api = (window as WindowWithDocumentPip).documentPictureInPicture
  return api && typeof api.requestWindow === 'function' ? api : null
}

function readAppearance(): PipAppearance {
  const root = document.documentElement
  return {
    theme: isTheme(root.dataset.theme) ? root.dataset.theme : 'dark',
    background: isBackground(root.dataset.background) ? root.dataset.background : 'plain',
    clock: isClockTheme(root.dataset.clock) ? root.dataset.clock : 'minimal',
    clockSize: normalizeClockSize(root.dataset.clockSize),
    progressBar: root.dataset.progressBar === 'on',
  }
}

function applyAppearanceToDocument(
  target: Document,
  appearance: PipAppearance,
  customBackgroundUrl: string | null,
): void {
  const root = target.documentElement
  root.dataset.theme = appearance.theme
  root.dataset.background = appearance.background
  root.dataset.clock = appearance.clock
  root.dataset.clockSize = String(appearance.clockSize)
  root.dataset.progressBar = appearance.progressBar ? 'on' : 'off'
  root.style.colorScheme = appearance.theme === 'dark' ? 'dark' : 'light'
  if (customBackgroundUrl) {
    root.style.setProperty('--custom-background-image', `url("${customBackgroundUrl}")`)
  } else {
    root.style.removeProperty('--custom-background-image')
  }
}

/**
 * The PiP document is a separate about:blank document, so the app styles
 * have to be copied into it. Inline rules are cloned as text; cross-origin
 * sheets fall back to a <link> pointing at the original URL.
 */
function preparePipDocument(
  target: Document,
  appearance: PipAppearance,
  customBackgroundUrl: string | null,
): void {
  const head = target.head

  const meta = target.createElement('meta')
  meta.setAttribute('charset', 'utf-8')
  head.appendChild(meta)

  // Relative font URLs in the copied rules must resolve against the app.
  const base = target.createElement('base')
  base.href = document.baseURI
  head.appendChild(base)

  for (const sheet of Array.from(document.styleSheets)) {
    let node: HTMLElement | null = null

    try {
      const css = Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n')
      const style = target.createElement('style')
      style.textContent = css
      node = style
    } catch {
      if (sheet.href) {
        const link = target.createElement('link')
        link.rel = 'stylesheet'
        link.href = sheet.href
        node = link
      }
    }

    if (node) head.appendChild(node)
  }

  const root = target.documentElement
  root.lang = 'ru'
  root.style.height = '100%'
  applyAppearanceToDocument(target, appearance, customBackgroundUrl)

  target.body.style.margin = '0'
  target.body.style.height = '100%'
  target.body.style.overflow = 'hidden'
}

function describePipError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') {
      return 'Браузер не разрешил открыть плавающее окно. Нажмите кнопку ещё раз.'
    }
    if (error.name === 'NotSupportedError') {
      return 'Этот браузер не поддерживает плавающий таймер.'
    }
  }

  return 'Не удалось открыть плавающее окно. Попробуйте ещё раз.'
}

type MiniTimerProviderProps = {
  children: ReactNode
}

export function MiniTimerProvider({ children }: MiniTimerProviderProps) {
  const { timer, remainingMs, progress, start, pause, resume, reset, skipBreak } =
    usePomodoro()
  const { mode } = useFocusMode()
  const stopwatch = useStopwatch()
  const { imageUrl: customBackgroundUrl } = useCustomBackground()
  const [supported] = useState(() => getDocumentPictureInPicture() !== null)
  const [isActive, setIsActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [appearance, setAppearance] = useState<PipAppearance>(readAppearance)

  const pipWindowRef = useRef<Window | null>(null)
  const rootRef = useRef<Root | null>(null)

  useEffect(() => {
    const update = () => {
      const next = readAppearance()
      setAppearance((current) =>
        current.theme === next.theme &&
        current.background === next.background &&
        current.clock === next.clock &&
        current.clockSize === next.clockSize &&
        current.progressBar === next.progressBar
          ? current
          : next,
      )
    }

    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: [
        'data-theme',
        'data-background',
        'data-clock',
        'data-clock-size',
        'data-progress-bar',
      ],
    })
    return () => observer.disconnect()
  }, [])

  // Latest provider snapshot used when the window is (re)opened, so a new
  // PiP window immediately shows the current timer instead of stale props.
  const latestRef = useRef({
    timer,
    remainingMs,
    progress,
    start,
    pause,
    resume,
    reset,
    skipBreak,
    mode,
    stopwatch,
    appearance,
    customBackgroundUrl,
  })

  useEffect(() => {
    latestRef.current = {
      timer,
      remainingMs,
      progress,
      start,
      pause,
      resume,
      reset,
      skipBreak,
      mode,
      stopwatch,
      appearance,
      customBackgroundUrl,
    }
  })

  const renderPip = useCallback(() => {
    const root = rootRef.current
    const pipWindow = pipWindowRef.current
    if (!root || !pipWindow || pipWindow.closed) return

    const latest = latestRef.current
    const { appearance: pipAppearance } = latest

    if (latest.mode === 'stopwatch') {
      const sw = latest.stopwatch
      pipWindow.document.title = 'Dayflow — Секундомер'
      root.render(
        <MiniTimerWindow
          value={formatStopwatch(sw.elapsedMs)}
          progress={0}
          status={sw.status}
          startLabel="Запустить секундомер"
          canSkipBreak={false}
          resetDisabled={sw.status === 'idle' && sw.elapsedMs === 0}
          clockTheme={pipAppearance.clock}
          clockSize={pipAppearance.clockSize}
          showProgressBar={false}
          onStart={sw.start}
          onPause={sw.pause}
          onResume={sw.start}
          onReset={sw.reset}
          onSkipBreak={() => {}}
        />,
      )
      return
    }

    pipWindow.document.title = `Dayflow — ${PHASE_LABELS[latest.timer.phase]}`
    root.render(
      <MiniTimerWindow
        value={formatClock(latest.remainingMs)}
        progress={latest.progress}
        status={latest.timer.status}
        startLabel={
          latest.timer.phase === 'focus'
            ? latest.timer.focusStreak > 0
              ? 'Продолжить блок'
              : 'Начать блок'
            : 'Начать перерыв'
        }
        canSkipBreak={latest.timer.phase !== 'focus'}
        resetDisabled={
          latest.timer.status === 'idle' &&
          latest.remainingMs === latest.timer.durationMs
        }
        clockTheme={pipAppearance.clock}
        clockSize={pipAppearance.clockSize}
        showProgressBar={pipAppearance.progressBar}
        onStart={latest.start}
        onPause={latest.pause}
        onResume={latest.resume}
        onReset={latest.reset}
        onSkipBreak={latest.skipBreak}
      />,
    )
  }, [])

  const handlePipPageHide = useCallback(() => {
    const root = rootRef.current
    rootRef.current = null
    pipWindowRef.current = null

    if (root) {
      try {
        root.unmount()
      } catch {
        // The PiP document may already be gone.
      }
    }

    setIsActive(false)
  }, [])

  useEffect(() => {
    return () => {
      const pipWindow = pipWindowRef.current
      pipWindowRef.current = null
      if (pipWindow) {
        pipWindow.removeEventListener('pagehide', handlePipPageHide)
        if (!pipWindow.closed) {
          try {
            pipWindow.close()
          } catch {
            // The window may already be closing.
          }
        }
      }

      const root = rootRef.current
      rootRef.current = null
      if (root) {
        try {
          root.unmount()
        } catch {
          // The PiP document may already be gone on unload.
        }
      }
    }
  }, [handlePipPageHide])

  useEffect(() => {
    const pipWindow = pipWindowRef.current
    if (!pipWindow || pipWindow.closed) return
    applyAppearanceToDocument(pipWindow.document, appearance, customBackgroundUrl)
  }, [appearance, customBackgroundUrl])

  useEffect(() => {
    if (!isActive) return
    renderPip()
  }, [
    isActive,
    mode,
    timer,
    remainingMs,
    progress,
    stopwatch.status,
    stopwatch.elapsedMs,
    appearance,
    customBackgroundUrl,
    renderPip,
  ])

  const open = useCallback(async () => {
    const api = getDocumentPictureInPicture()
    if (!api) return false

    const existing = pipWindowRef.current
    if (existing && !existing.closed) {
      existing.focus()
      renderPip()
      return true
    }

    try {
      // requestWindow must run in the same user gesture as the click, so it
      // is the first asynchronous call here.
      const pipWindow = await api.requestWindow({
        width: PIP_WIDTH,
        height: PIP_HEIGHT,
      })

      pipWindowRef.current = pipWindow
      pipWindow.document.title = 'Dayflow — таймер'
      preparePipDocument(
        pipWindow.document,
        latestRef.current.appearance,
        latestRef.current.customBackgroundUrl,
      )

      const container = pipWindow.document.createElement('div')
      container.id = 'dayflow-pip-root'
      container.style.height = '100%'
      pipWindow.document.body.appendChild(container)

      rootRef.current = createRoot(container)
      pipWindow.addEventListener('pagehide', handlePipPageHide, { once: true })

      setIsActive(true)
      setError(null)
      renderPip()

      return true
    } catch (openError) {
      setError(describePipError(openError))
      return false
    }
  }, [handlePipPageHide, renderPip])

  const close = useCallback(async () => {
    const pipWindow = pipWindowRef.current
    if (!pipWindow || pipWindow.closed) {
      handlePipPageHide()
      return
    }

    try {
      pipWindow.close()
    } catch {
      // The user may have closed the window already.
    }
    handlePipPageHide()
  }, [handlePipPageHide])

  const value = useMemo<MiniTimerContextValue>(
    () => ({ supported, isActive, error, open, close }),
    [supported, isActive, error, open, close],
  )

  return <MiniTimerContext.Provider value={value}>{children}</MiniTimerContext.Provider>
}
