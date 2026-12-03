(() => {
  const api = globalThis.browser ?? globalThis.chrome
  const HOST_ID = 'dayflow-pomodoro-widget'
  const POSITION_KEY = 'dayflowTimerPosition'
  const API_BASE = 'http://127.0.0.1:8000/api/pomodoro'
  const POLL_INTERVAL_MS = 5_000
  const TICK_INTERVAL_MS = 1_000

  const hostname = window.location.hostname
  const isDayflowHost =
    hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1'

  // The Dayflow site already renders its own global timer. On other sites we
  // add a small mirror that follows the same backend state.
  if (isDayflowHost || document.getElementById(HOST_ID)) return

  function sendToBackground(message) {
    if (!api?.runtime?.sendMessage) {
      return Promise.resolve({ ok: false, error: 'Extension API unavailable' })
    }

    const isFirefox = typeof globalThis.browser !== 'undefined' && globalThis.browser.runtime
    if (isFirefox) {
      return api.runtime
        .sendMessage(message)
        .catch((error) => ({ ok: false, error: String(error) }))
    }

    return new Promise((resolve) => {
      try {
        api.runtime.sendMessage(message, (response) => {
          const lastError = api.runtime.lastError
          if (lastError) {
            resolve({ ok: false, error: lastError.message })
            return
          }
          resolve(response ?? { ok: false, error: 'Empty response' })
        })
      } catch (error) {
        resolve({ ok: false, error: String(error) })
      }
    })
  }

  async function fetchJson(path, init) {
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 4_000)

    try {
      const response = await fetch(`${API_BASE}${path}`, {
        ...init,
        cache: 'no-store',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...init?.headers,
        },
      })
      if (!response.ok) throw new Error(`Pomodoro API ${response.status}`)
      if (response.status === 204) return null
      return await response.json()
    } finally {
      window.clearTimeout(timeoutId)
    }
  }

  function makeElement(tag, styles, text) {
    const node = document.createElement(tag)
    Object.assign(node.style, styles)
    if (text !== undefined) node.textContent = text
    return node
  }

  const host = document.createElement('div')
  host.id = HOST_ID
  host.style.position = 'fixed'
  host.style.zIndex = '2147483647'
  host.style.right = '16px'
  host.style.bottom = '16px'
  host.style.display = 'none'
  host.style.pointerEvents = 'auto'

  const shadow = host.attachShadow({ mode: 'open' })
  const card = makeElement('div', {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: '178px',
    padding: '10px 12px',
    borderRadius: '12px',
    border: '1px solid #334155',
    background: '#0f172a',
    color: '#f8fafc',
    boxShadow: '0 12px 32px rgba(15, 23, 42, 0.35)',
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    userSelect: 'none',
    cursor: 'grab',
    boxSizing: 'border-box',
  })

  const header = makeElement('div', {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    minHeight: '16px',
  })
  const dot = makeElement('span', {
    width: '8px',
    height: '8px',
    borderRadius: '999px',
    background: '#818cf8',
    boxShadow: '0 0 0 3px rgba(129, 140, 248, 0.16)',
    flex: '0 0 auto',
  })
  const statusLabel = makeElement(
    'span',
    {
      fontSize: '12px',
      fontWeight: '600',
      letterSpacing: '0.01em',
      color: '#cbd5e1',
    },
    'Работа',
  )
  header.append(dot, statusLabel)

  const body = makeElement('div', {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
  })
  const timeLabel = makeElement(
    'span',
    {
      fontSize: '24px',
      lineHeight: '1',
      fontWeight: '700',
      fontVariantNumeric: 'tabular-nums',
      letterSpacing: '0.02em',
    },
    '25:00',
  )

  const actions = makeElement('div', {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
  })

  function makeButton(label, title) {
    const button = makeElement(
      'button',
      {
        width: '30px',
        height: '30px',
        padding: '0',
        border: '1px solid #334155',
        borderRadius: '8px',
        background: '#1e293b',
        color: '#f8fafc',
        cursor: 'pointer',
        fontSize: '13px',
        lineHeight: '1',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'inherit',
      },
      label,
    )
    button.type = 'button'
    button.title = title
    button.setAttribute('aria-label', title)
    button.addEventListener('mouseenter', () => {
      button.style.background = '#334155'
    })
    button.addEventListener('mouseleave', () => {
      button.style.background = '#1e293b'
    })
    button.addEventListener('mousedown', (event) => {
      event.stopPropagation()
    })
    return button
  }

  const toggleButton = makeButton('⏸', 'Пауза')
  const stopButton = makeButton('■', 'Остановить')
  actions.append(toggleButton, stopButton)
  body.append(timeLabel, actions)
  card.append(header, body)
  shadow.append(card)
  document.documentElement.append(host)

  let active = false
  let paused = false
  let phase = 'idle'
  let secondsLeft = 0
  let dragging = null
  let pollInFlight = false
  let controlInFlight = false

  function formatTime(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds))
    const minutes = Math.floor(safe / 60)
    const seconds = safe % 60
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }

  function render() {
    if (!active) {
      host.style.display = 'none'
      return
    }

    host.style.display = 'block'
    timeLabel.textContent = formatTime(secondsLeft)

    if (phase === 'break') {
      statusLabel.textContent = paused ? 'Перерыв · пауза' : 'Перерыв'
      dot.style.background = paused ? '#fbbf24' : '#34d399'
      dot.style.boxShadow = paused
        ? '0 0 0 3px rgba(251, 191, 36, 0.16)'
        : '0 0 0 3px rgba(52, 211, 153, 0.16)'
    } else {
      statusLabel.textContent = paused ? 'Работа · пауза' : 'Работа'
      dot.style.background = paused ? '#fbbf24' : '#818cf8'
      dot.style.boxShadow = paused
        ? '0 0 0 3px rgba(251, 191, 36, 0.16)'
        : '0 0 0 3px rgba(129, 140, 248, 0.16)'
    }

    toggleButton.textContent = paused ? '▶' : '⏸'
    toggleButton.title = paused ? 'Продолжить' : 'Пауза'
    toggleButton.setAttribute('aria-label', paused ? 'Продолжить' : 'Пауза')
  }

  function applyState(next) {
    const isActive = next?.is_active ?? next?.isActive
    const isPaused = next?.is_paused ?? next?.isPaused
    const timeLeft = next?.time_left ?? next?.timeLeft

    active = Boolean(isActive)
    paused = Boolean(isPaused)
    phase = next?.status === 'break' ? 'break' : next?.status === 'work' ? 'work' : 'idle'
    secondsLeft = Number.isFinite(Number(timeLeft)) ? Number(timeLeft) : 0
    render()
  }

  async function pollState() {
    if (pollInFlight) return
    pollInFlight = true

    try {
      try {
        applyState(await fetchJson('/state'))
        return
      } catch {
        // Mixed content/CORS can block a direct request from a foreign page.
        // The background worker has extension host permissions, so use it.
      }

      const response = await sendToBackground({ type: 'GET_POMODORO_STATE' })
      if (response?.ok && response.state) applyState(response.state)
    } finally {
      pollInFlight = false
    }
  }

  async function sendControl(action) {
    if (controlInFlight) return
    controlInFlight = true

    try {
      try {
        await fetchJson('/control', {
          method: 'POST',
          body: JSON.stringify({ action }),
        })
      } catch {
        await sendToBackground({ type: 'POMODORO_CONTROL', action })
      }

      window.setTimeout(() => void pollState(), 350)
    } finally {
      controlInFlight = false
    }
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), Math.max(min, max))
  }

  function setPosition(x, y) {
    host.style.left = `${x}px`
    host.style.top = `${y}px`
    host.style.right = 'auto'
    host.style.bottom = 'auto'
  }

  function currentPosition() {
    const rect = host.getBoundingClientRect()
    return {
      x: clamp(rect.left, 0, window.innerWidth - rect.width - 8),
      y: clamp(rect.top, 0, window.innerHeight - rect.height - 8),
    }
  }

  async function savePosition(x, y) {
    try {
      await api.storage.local.set({ [POSITION_KEY]: { x, y } })
    } catch {
      // Position persistence is a convenience; the timer still works.
    }
  }

  async function loadPosition() {
    try {
      const data = await api.storage.local.get(POSITION_KEY)
      const position = data?.[POSITION_KEY]
      if (
        position &&
        Number.isFinite(position.x) &&
        Number.isFinite(position.y)
      ) {
        setPosition(
          clamp(position.x, 0, window.innerWidth - 60),
          clamp(position.y, 0, window.innerHeight - 40),
        )
      }
    } catch {
      // Keep the default bottom-right position.
    }
  }

  card.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return
    event.preventDefault()

    const rect = host.getBoundingClientRect()
    dragging = {
      startX: event.clientX,
      startY: event.clientY,
      left: rect.left,
      top: rect.top,
    }
    card.style.cursor = 'grabbing'
  })

  document.addEventListener(
    'mousemove',
    (event) => {
      if (!dragging) return

      const rect = host.getBoundingClientRect()
      const nextX = clamp(
        dragging.left + event.clientX - dragging.startX,
        0,
        window.innerWidth - rect.width - 4,
      )
      const nextY = clamp(
        dragging.top + event.clientY - dragging.startY,
        0,
        window.innerHeight - rect.height - 4,
      )
      setPosition(nextX, nextY)
    },
    true,
  )

  document.addEventListener(
    'mouseup',
    () => {
      if (!dragging) return
      dragging = null
      card.style.cursor = 'grab'

      const position = currentPosition()
      setPosition(position.x, position.y)
      void savePosition(position.x, position.y)
    },
    true,
  )

  window.addEventListener('resize', () => {
    if (!active) return
    const position = currentPosition()
    setPosition(position.x, position.y)
  })

  toggleButton.addEventListener('click', () => {
    void sendControl(paused ? 'resume' : 'pause')
  })
  stopButton.addEventListener('click', () => {
    void sendControl('stop')
  })

  window.setInterval(() => {
    if (!active || paused || secondsLeft <= 0) return
    secondsLeft = Math.max(0, secondsLeft - 1)
    if (secondsLeft === 0) active = false
    render()
  }, TICK_INTERVAL_MS)

  window.setInterval(() => void pollState(), POLL_INTERVAL_MS)

  void loadPosition()
  void pollState()
})()
