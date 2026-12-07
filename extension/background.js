(() => {
  const api = globalThis.browser ?? globalThis.chrome
  const STORAGE_KEY = 'dayflowSession'
  const THEME_KEY = 'dayflowTheme'
  const ALARM_NAME = 'dayflow-end'
  const DOMAIN_RE = /^(?!-)(?:[a-z0-9-]{1,63}\.)+[a-z]{2,}$/
  const DEFAULT_SITE_URL = 'https://productivity-dashboard-n1tm.vercel.app'
  const THEMES = new Set(['dayflow', 'nord', 'catppuccin', 'everforest', 'flocus'])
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

  function matchesDomain(hostname, domain) {
    return hostname === domain || hostname.endsWith(`.${domain}`)
  }

  function tabHostname(value) {
    try {
      const url = new URL(value)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
      return url.hostname.toLowerCase().replace(/^www\./, '')
    } catch {
      return null
    }
  }

  /**
   * DNR rules only affect new navigations, so a distracting tab that is
   * already open would stay usable until it reloads. Navigate matching tabs
   * to the block page as soon as a blocking session starts.
   */
  async function blockOpenTabs(sites, theme) {
    if (sites.length === 0 || !api.tabs?.query || !api.tabs?.update) return

    let tabs = []
    try {
      tabs = await api.tabs.query({})
    } catch {
      return
    }

    await Promise.allSettled(
      tabs.map(async (tab) => {
        if (!tab.id || !tab.url) return
        const hostname = tabHostname(tab.url)
        if (!hostname) return

        const domain = sites.find((site) => matchesDomain(hostname, site))
        if (!domain) return

        try {
          await api.tabs.update(tab.id, { url: warningUrl(domain, theme) })
        } catch {
          // The tab may have been closed or navigated away.
        }
      }),
    )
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
    await blockOpenTabs(sites, theme)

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
    const sites = normalizeSites(session.sites)
    await applyRules(sites, theme)
    await scheduleAlarm(session.endTime)
    await blockOpenTabs(sites, theme)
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
      default:
        return { ok: false, error: 'Неизвестная команда' }
    }
  }

  api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (
      !message ||
      !['PING', 'START_FOCUS', 'STOP_FOCUS', 'SET_THEME'].includes(message.type)
    ) {
      return false
    }

    handleMessage(message)
      .then((response) => sendResponse(response))
      .catch((error) => sendResponse({ ok: false, error: String(error) }))
    return true
  })

  api.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !== ALARM_NAME) return

    // The next Pomodoro phase may have already extended the session at the
    // same instant this alarm fired (for example, focus → break). Keep the
    // newer rules instead of clearing them.
    const session = await readSession()
    if (session && session.endTime && session.endTime > Date.now()) return

    await applyRules([])
  })

  api.runtime.onInstalled.addListener(() => {
    restore().catch(() => {})
  })

  api.runtime.onStartup.addListener(() => {
    restore().catch(() => {})
  })

  restore().catch(() => {})
})()
