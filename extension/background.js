(() => {
  const api = globalThis.browser ?? globalThis.chrome
  const STORAGE_KEY = 'dayflowSession'
  const ALARM_NAME = 'dayflow-end'
  const DOMAIN_RE = /^(?!-)(?:[a-z0-9-]{1,63}\.)+[a-z]{2,}$/
  const DEFAULT_SITE_URL = 'https://dayflowfocus.vercel.app'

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

  function warningUrl(domain) {
    return `${api.runtime.getURL('blocked.html')}?domain=${encodeURIComponent(domain)}`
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
  async function blockOpenTabs(sites) {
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
          await api.tabs.update(tab.id, { url: warningUrl(domain) })
        } catch {
          // The tab may have been closed or navigated away.
        }
      }),
    )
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

  async function applyRules(sites) {
    const existing = await api.declarativeNetRequest.getDynamicRules()
    const addRules = sites.map((domain, index) => ({
      id: index + 1,
      priority: 1,
      action: {
        type: 'redirect',
        redirect: { url: warningUrl(domain) },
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

    await writeSession({ endTime, sites, siteUrl, startedAt: Date.now() })
    await applyRules(sites)
    await scheduleAlarm(endTime)
    await blockOpenTabs(sites)

    return { ok: true, endTime, sites }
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

    const sites = normalizeSites(session.sites)
    await applyRules(sites)
    await scheduleAlarm(session.endTime)
    await blockOpenTabs(sites)
  }

  async function handleMessage(message) {
    switch (message.type) {
      case 'PING':
        return { ok: true, version: api.runtime.getManifest().version }
      case 'START_FOCUS':
        return startFocus(message)
      case 'STOP_FOCUS':
        return stopFocus()
      default:
        return { ok: false, error: 'Неизвестная команда' }
    }
  }

  api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (
      !message ||
      !['PING', 'START_FOCUS', 'STOP_FOCUS'].includes(message.type)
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
