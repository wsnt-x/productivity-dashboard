;(() => {
  const api = globalThis.browser ?? globalThis.chrome
  const DEFAULT_SITE_URL = 'https://dayflowfocus.vercel.app'
  const params = new URLSearchParams(window.location.search)

  document.documentElement.style.colorScheme = 'dark'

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

    function isDayflowUrl(value, siteUrl) {
      try {
        const url = new URL(value)
        const target = new URL(siteUrl)
        if (url.origin === target.origin) return true
        return url.protocol === 'https:' && url.hostname === 'dayflowfocus.vercel.app'
      } catch {
        return false
      }
    }

    async function getCurrentTab() {
      if (!api.tabs) return null
      try {
        const tab = await api.tabs.getCurrent()
        if (tab) return tab
      } catch {
        // Fall back to querying the active tab.
      }
      try {
        const tabs = await api.tabs.query({ active: true, currentWindow: true })
        return tabs && tabs[0] ? tabs[0] : null
      } catch {
        return null
      }
    }

    async function returnToDayflow() {
      const siteUrl = session?.siteUrl || DEFAULT_SITE_URL
      if (!api.tabs) {
        window.location.href = siteUrl
        return
      }

      const currentTab = await getCurrentTab()
      let openTabs = []
      try {
        openTabs = await api.tabs.query({})
      } catch {
        openTabs = []
      }

      const existingTab = openTabs.find(
        (tab) =>
          tab &&
          tab.id !== currentTab?.id &&
          typeof tab.url === 'string' &&
          isDayflowUrl(tab.url, siteUrl),
      )

      if (!existingTab) {
        window.location.href = siteUrl
        return
      }

      try {
        await api.tabs.update(existingTab.id, { active: true })
        if (typeof existingTab.windowId === 'number' && api.windows?.update) {
          await api.windows.update(existingTab.windowId, { focused: true })
        }
        if (currentTab?.id !== undefined) {
          await api.tabs.remove(currentTab.id)
          return
        }
      } catch {
        // Fall through to navigating this tab if another tab could not be focused.
      }

      window.location.href = siteUrl
    }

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
        const data = await api.storage.local.get('dayflowSession')
        session = data ? data.dayflowSession : null
      } catch {
        session = null
      }

      returnLink.href = session?.siteUrl || DEFAULT_SITE_URL
      tick()
      window.setInterval(tick, 1000)
    }

    returnLink.addEventListener('click', (event) => {
      event.preventDefault()
      void returnToDayflow()
    })

    backButton.addEventListener('click', () => {
      if (window.history.length > 1) {
        window.history.back()
      } else {
        window.location.href = returnLink.href
      }
    })

    init()
  })
})()
