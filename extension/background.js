(() => {
  const api = globalThis.browser ?? globalThis.chrome
  const STORAGE_KEY = 'dayflowSession'
  const THEME_KEY = 'dayflowTheme'
  const ALARM_NAME = 'dayflow-end'
  const DOMAIN_RE = /^(?!-)(?:[a-z0-9-]{1,63}\.)+[a-z]{2,}$/
  const DEFAULT_SITE_URL = 'http://localhost:5173'
  const POMODORO_API = 'http://127.0.0.1:8000/api/pomodoro'
  const THEMES = new Set(['dayflow', 'nord', 'catppuccin', 'everforest'])
  const DEFAULT_THEME = 'dayflow'

  function normalizeDomain(value) {
    if (typeof value !== 'string') return null

    let domain = value.trim().toLowerCase()
    if (domain.includes('://')) domain = domain.split('://', 2)[1]
    domain = domain.split('/')[0].split('?')[0].split('#')[0]
    domain = domain.split('@').pop()
    if (domain.includes(':')) domain = domain.split(':')[0]
    if (domain.startsWith('www.')) domain = domain.slice(4)
    domain = domain.replace(/\.+$/, '')

    if (!domain || domain.length > 253 || !DOMAIN_RE.test(domain)) return null
    return domain
  }

  function normalizeSites(values) {
    if (!Array.isArray(values)) return []

    const unique = new Set()
    for (const value of values) {
      const domain = normalizeDomain(value)
      if (domain) unique.add(domain)
    }
    return Array.from(unique)
  }

  function normalizeEndTime(value) {
    const timestamp =
      typeof value === 'number' ? value : typeof value === 'string' ? Date.parse(value) : NaN
    return Number.isFinite(timestamp) ? timestamp : null
  }

  function normalizeTheme(value) {
    return typeof value === 'string' && THEMES.has(value) ? value : DEFAULT_THEME
  }

  function warningUrl(domain, theme) {
    return `${api.runtime.getURL('blocked.html')}?domain=${encodeURIComponent(domain)}&theme=${encodeURIComponent(normalizeTheme(theme))}`
  }

  async function readTheme() {
    const data = await api.storage.local.get(THEME_KEY)
    return normalizeTheme(data ? data[THEME_KEY] : null)
  }

  async function writeTheme(theme) {
    await api.storage.local.set({ [THEME_KEY]: normalizeTheme(theme) })
  }

  async function readSession() {
    const data = await api.storage.local.get(STORAGE_KEY)
    return data ? data[STORAGE_KEY] : null
  }

  async function writeSession(session) {
    await api.storage.local.set({ [STORAGE_KEY]: session })
  }

  async function clearSession() {
    await api.storage.local.remove(STORAGE_KEY)
  }

  async function applyRules(sites, theme = DEFAULT_THEME) {
    const existing = await api.declarativeNetRequest.getDynamicRules()
    const addRules = sites.map((domain, index) => ({
      id: index + 1,
      priority: 1,
      action: {
        type: 'redirect',
        redirect: { url: warningUrl(domain, theme) },
      },
      condition: {
        urlFilter: `||${domain}^`,
        resourceTypes: ['main_frame'],
      },
    }))

    await api.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: existing.map((rule) => rule.id),
      addRules,
    })
  }

  async function scheduleAlarm(endTime) {
    await api.alarms.clear(ALARM_NAME)
    if (endTime > Date.now()) {
      await api.alarms.create(ALARM_NAME, { when: endTime })
    }
  }

  async function startFocus(message) {
    const endTime = normalizeEndTime(message.endTime)
    if (endTime === null || endTime <= Date.now()) {
      await stopFocus()
      return { ok: false, error: 'Некорректное время окончания сессии' }
    }

    const sites = normalizeSites(message.sites)
    const siteUrl =
      typeof message.siteUrl === 'string' && /^https?:\/\//.test(message.siteUrl)
        ? message.siteUrl
        : DEFAULT_SITE_URL
    const theme = message.theme !== undefined ? normalizeTheme(message.theme) : await readTheme()

    if (message.theme !== undefined) await writeTheme(theme)
    await writeSession({ endTime, sites, siteUrl, theme, startedAt: Date.now() })
    await applyRules(sites, theme)
    await scheduleAlarm(endTime)

    return { ok: true, endTime, sites, theme }
  }

  async function setTheme(value) {
    const theme = normalizeTheme(value)
    await writeTheme(theme)

    const session = await readSession()
    if (session && session.endTime && session.endTime > Date.now()) {
      await writeSession({ ...session, theme })
      await applyRules(normalizeSites(session.sites), theme)
    }

    return { ok: true, theme }
  }

  async function stopFocus() {
    await applyRules([])
    await api.alarms.clear(ALARM_NAME)
    await clearSession()
    return { ok: true }
  }

  async function restore() {
    const session = await readSession()
    if (!session || !session.endTime || session.endTime <= Date.now()) {
      await applyRules([])
      await api.alarms.clear(ALARM_NAME)
      return
    }

    const theme = session.theme !== undefined ? normalizeTheme(session.theme) : await readTheme()
    await applyRules(normalizeSites(session.sites), theme)
    await scheduleAlarm(session.endTime)
  }

  async function requestPomodoro(path, init) {
    const response = await fetch(`${POMODORO_API}${path}`, {
      ...init,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    })

    if (!response.ok) throw new Error(`Pomodoro API ${response.status}`)
    if (response.status === 204) return null
    return response.json()
  }

  async function getPomodoroState() {
    try {
      return { ok: true, state: await requestPomodoro('/state') }
    } catch (error) {
      return { ok: false, error: String(error) }
    }
  }

  async function controlPomodoro(action) {
    if (!['pause', 'resume', 'stop'].includes(action)) {
      return { ok: false, error: 'Некорректная команда таймера' }
    }

    try {
      await requestPomodoro('/control', {
        method: 'POST',
        body: JSON.stringify({ action }),
      })
      return { ok: true }
    } catch (error) {
      return { ok: false, error: String(error) }
    }
  }

  async function handleMessage(message) {
    switch (message.type) {
      case 'PING':
        return { ok: true, version: api.runtime.getManifest().version, theme: await readTheme() }
      case 'START_FOCUS':
        return startFocus(message)
      case 'STOP_FOCUS':
        return stopFocus()
      case 'SET_THEME':
        return setTheme(message.theme)
      case 'GET_POMODORO_STATE':
        return getPomodoroState()
      case 'POMODORO_CONTROL':
        return controlPomodoro(message.action)
      default:
        return { ok: false, error: 'Неизвестная команда' }
    }
  }

  api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (
      !message ||
      ![
        'PING',
        'START_FOCUS',
        'STOP_FOCUS',
        'SET_THEME',
        'GET_POMODORO_STATE',
        'POMODORO_CONTROL',
      ].includes(message.type)
    ) {
      return false
    }

    handleMessage(message)
      .then((response) => sendResponse(response))
      .catch((error) => sendResponse({ ok: false, error: String(error) }))
    return true
  })

  api.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME) {
      applyRules([]).catch(() => {})
    }
  })

  api.runtime.onInstalled.addListener(() => {
    restore().catch(() => {})
  })

  api.runtime.onStartup.addListener(() => {
    restore().catch(() => {})
  })

  restore().catch(() => {})
})()
