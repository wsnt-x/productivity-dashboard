;(() => {
  const api = globalThis.browser ?? globalThis.chrome
  const DEFAULT_SITE_URL = 'https://productivity-dashboard-n1tm.vercel.app'
  const THEME_KEY = 'dayflowTheme'
  const THEMES = new Set(['dayflow', 'nord', 'catppuccin', 'everforest', 'flocus'])
  const DEFAULT_THEME = 'dayflow'

  function normalizeTheme(value) {
    return typeof value === 'string' && THEMES.has(value) ? value : DEFAULT_THEME
  }

  function applyTheme(value) {
    const theme = normalizeTheme(value)
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme === 'dayflow' ? 'light' : 'dark'
  }

  const params = new URLSearchParams(window.location.search)
  applyTheme(params.get('theme'))

  document.addEventListener('DOMContentLoaded', () => {
    const domain = params.get('domain')
    const domainEl = document.getElementById('domain')
    const countdownEl = document.getElementById('countdown')
    const labelEl = document.getElementById('countdown-label')
    const returnLink = document.getElementById('return-link')
    const backButton = document.getElementById('back')

    if (domain) {
      domainEl.textContent = domain
    }

    let session = null

    function formatRemaining(ms) {
      const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
      const hours = Math.floor(totalSeconds / 3600)
      const minutes = Math.floor((totalSeconds % 3600) / 60)
      const seconds = totalSeconds % 60
      const pad = (value) => String(value).padStart(2, '0')

      return hours > 0
        ? `${hours}:${pad(minutes)}:${pad(seconds)}`
        : `${pad(minutes)}:${pad(seconds)}`
    }

    function tick() {
      if (!session || !session.endTime) {
        countdownEl.textContent = '—'
        labelEl.textContent = 'Блокировка активна'
        return
      }

      const remaining = session.endTime - Date.now()
      if (remaining <= 0) {
        countdownEl.textContent = '00:00'
        labelEl.textContent = 'Сессия завершена'
        return
      }

      countdownEl.textContent = formatRemaining(remaining)
    }

    async function init() {
      try {
        const data = await api.storage.local.get(['dayflowSession', THEME_KEY])
        session = data ? data.dayflowSession : null
        if (data && data[THEME_KEY]) applyTheme(data[THEME_KEY])
      } catch {
        session = null
      }

      returnLink.href = session?.siteUrl || DEFAULT_SITE_URL
      tick()
      window.setInterval(tick, 1000)
    }

    backButton.addEventListener('click', () => {
      if (window.history.length > 1) {
        window.history.back()
      } else {
        window.location.href = returnLink.href
      }
    })

    api.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[THEME_KEY]) {
        applyTheme(changes[THEME_KEY].newValue)
      }
    })

    init()
  })
})()
