import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'

const backgroundSource = readFileSync(new URL('../background.js', import.meta.url), 'utf8')
const contentSource = readFileSync(new URL('../content-script.js', import.meta.url), 'utf8')
const manifest = JSON.parse(
  readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'),
)

function createBackgroundHarness() {
  const storage = {}
  let rules = []
  let alarm = null
  let messageHandler = null
  let alarmHandler = null
  const applied = []
  const updatedTabs = []
  const tabs = [
    { id: 1, url: 'https://www.youtube.com/watch?v=1' },
    { id: 2, url: 'https://example.com/' },
    { id: 3, url: 'https://m.youtube.com/feed' },
    { id: 4, url: 'chrome://extensions/' },
    { id: 5, url: 'http://localhost:5173/' },
  ]

  const chrome = {
    runtime: {
      getURL: (path) => `chrome-extension://test/${path}`,
      getManifest: () => ({ version: '0.3.0' }),
      onMessage: { addListener: (handler) => (messageHandler = handler) },
      onInstalled: { addListener: () => {} },
      onStartup: { addListener: () => {} },
    },
    storage: {
      local: {
        get: async (key) => (key in storage ? { [key]: storage[key] } : {}),
        set: async (value) => Object.assign(storage, value),
        remove: async (key) => delete storage[key],
      },
    },
    declarativeNetRequest: {
      getDynamicRules: async () => rules,
      updateDynamicRules: async ({ removeRuleIds, addRules }) => {
        rules = addRules
        applied.push({ removeRuleIds, addRules })
      },
    },
    alarms: {
      clear: async () => {
        alarm = null
        return true
      },
      create: async (_name, info) => {
        alarm = info
      },
      onAlarm: { addListener: (handler) => (alarmHandler = handler) },
    },
    tabs: {
      query: async () => tabs,
      update: async (id, props) => {
        updatedTabs.push({ id, ...props })
        return { id, ...props }
      },
    },
  }

  const context = vm.createContext({
    chrome,
    console,
    Date,
    URL,
    encodeURIComponent,
    Set,
  })
  vm.runInContext(backgroundSource, context)

  const send = (message) =>
    new Promise((resolve) => {
      const keepAlive = messageHandler(message, {}, resolve)
      assert.equal(keepAlive, true)
    })

  return {
    send,
    storage,
    applied,
    get rules() {
      return rules
    },
    get alarm() {
      return alarm
    },
    get updatedTabs() {
      return updatedTabs
    },
    triggerAlarm: async (name) => alarmHandler({ name }),
    settle: () => new Promise((resolve) => setImmediate(resolve)),
  }
}

test('manifest activates the extension on the deployed Dayflow domain', () => {
  const matches = manifest.content_scripts[0].matches

  assert.equal(manifest.version, '0.3.0')
  assert.ok(matches.includes('https://productivity-dashboard-n1tm.vercel.app/*'))
  assert.ok(matches.includes('http://localhost/*'))
})

test('background normalizes domains and applies redirect rules', async () => {
  const harness = createBackgroundHarness()
  await harness.settle()

  const endTime = Date.now() + 60_000
  const response = await harness.send({
    type: 'START_FOCUS',
    endTime,
    siteUrl: 'http://localhost:5173',
    theme: 'nord',
    sites: [
      'https://www.YouTube.com/watch?v=1',
      'youtube.com',
      '  reddit.com ',
      'not a domain',
      42,
    ],
  })

  assert.equal(response.ok, true)
  assert.deepEqual(JSON.parse(JSON.stringify(response.sites)), ['youtube.com', 'reddit.com'])
  assert.equal(response.theme, 'nord')
  assert.equal(harness.storage.dayflowSession.endTime, endTime)
  assert.equal(harness.storage.dayflowSession.siteUrl, 'http://localhost:5173')
  assert.equal(harness.storage.dayflowSession.theme, 'nord')
  assert.equal(harness.storage.dayflowTheme, 'nord')
  assert.deepEqual(
    JSON.parse(JSON.stringify(harness.rules.map((rule) => rule.condition.urlFilter))),
    ['||youtube.com^', '||reddit.com^'],
  )
  assert.match(
    harness.rules[0].action.redirect.url,
    /blocked\.html\?domain=youtube\.com&theme=nord$/,
  )
  assert.equal(harness.alarm.when, endTime)
})

test('background stores the theme and updates active redirect rules', async () => {
  const harness = createBackgroundHarness()
  await harness.settle()

  const saved = await harness.send({ type: 'SET_THEME', theme: 'nord' })
  assert.equal(saved.ok, true)
  assert.equal(saved.theme, 'nord')
  assert.equal(harness.storage.dayflowTheme, 'nord')

  await harness.send({
    type: 'START_FOCUS',
    endTime: Date.now() + 60_000,
    sites: ['youtube.com'],
  })
  assert.match(harness.rules[0].action.redirect.url, /theme=nord$/)

  const changed = await harness.send({ type: 'SET_THEME', theme: 'catppuccin' })
  assert.equal(changed.theme, 'catppuccin')
  assert.equal(harness.storage.dayflowSession.theme, 'catppuccin')
  assert.match(harness.rules[0].action.redirect.url, /theme=catppuccin$/)

  const flocus = await harness.send({ type: 'SET_THEME', theme: 'flocus' })
  assert.equal(flocus.theme, 'flocus')
  assert.equal(harness.storage.dayflowTheme, 'flocus')
  assert.match(harness.rules[0].action.redirect.url, /theme=flocus$/)

  const invalid = await harness.send({ type: 'SET_THEME', theme: 'unknown' })
  assert.equal(invalid.theme, 'dayflow')
  assert.equal(harness.storage.dayflowTheme, 'dayflow')
})

test('background stops blocking and clears the alarm', async () => {
  const harness = createBackgroundHarness()
  await harness.settle()

  await harness.send({
    type: 'START_FOCUS',
    endTime: Date.now() + 60_000,
    sites: ['youtube.com'],
  })
  assert.equal(harness.rules.length, 1)

  const response = await harness.send({ type: 'STOP_FOCUS' })
  assert.equal(response.ok, true)
  assert.equal(harness.rules.length, 0)
  assert.equal(harness.alarm, null)
  assert.equal(harness.storage.dayflowSession, undefined)
})

test('background rejects expired sessions and clears rules on alarm', async () => {
  const harness = createBackgroundHarness()
  await harness.settle()

  const invalid = await harness.send({
    type: 'START_FOCUS',
    endTime: Date.now() - 1000,
    sites: ['youtube.com'],
  })
  assert.equal(invalid.ok, false)
  assert.equal(harness.rules.length, 0)

  await harness.send({
    type: 'START_FOCUS',
    endTime: Date.now() + 60_000,
    sites: ['youtube.com'],
  })
  assert.equal(harness.rules.length, 1)

  // Simulate the session reaching its end time.
  harness.storage.dayflowSession.endTime = Date.now() - 1000

  await harness.triggerAlarm('dayflow-end')
  await harness.settle()
  assert.equal(harness.rules.length, 0)
})

test('background keeps blocking when a new phase extends the session', async () => {
  const harness = createBackgroundHarness()
  await harness.settle()

  await harness.send({
    type: 'START_FOCUS',
    endTime: Date.now() + 60_000,
    sites: ['youtube.com'],
  })
  assert.equal(harness.rules.length, 1)

  // A break starts at the same moment the previous interval ends.
  const breakEnd = Date.now() + 5 * 60_000
  await harness.send({
    type: 'START_FOCUS',
    endTime: breakEnd,
    sites: ['youtube.com'],
  })
  assert.equal(harness.storage.dayflowSession.endTime, breakEnd)

  await harness.triggerAlarm('dayflow-end')
  await harness.settle()
  assert.equal(harness.rules.length, 1)

  harness.storage.dayflowSession.endTime = Date.now() - 1000
  await harness.triggerAlarm('dayflow-end')
  await harness.settle()
  assert.equal(harness.rules.length, 0)
})

test('background blocks distracting tabs that are already open', async () => {
  const harness = createBackgroundHarness()
  await harness.settle()

  await harness.send({
    type: 'START_FOCUS',
    endTime: Date.now() + 60_000,
    sites: ['youtube.com'],
    theme: 'nord',
  })

  assert.deepEqual(
    harness.updatedTabs.map((tab) => tab.id),
    [1, 3],
  )
  for (const tab of harness.updatedTabs) {
    assert.equal(
      tab.url,
      'chrome-extension://test/blocked.html?domain=youtube.com&theme=nord',
    )
  }
})

test('content script bridges postMessage to the background script', async () => {
  const posted = []
  const listeners = []
  let backgroundMessage = null

  const windowMock = {
    location: { origin: 'http://localhost:5173' },
    addEventListener: (_type, handler) => listeners.push(handler),
    postMessage: (payload) => posted.push(payload),
  }

  const chrome = {
    runtime: {
      lastError: undefined,
      sendMessage: (message, callback) => {
        backgroundMessage = message
        callback({ ok: true, version: '0.3.0' })
      },
    },
  }

  const context = vm.createContext({
    chrome,
    window: windowMock,
    location: windowMock.location,
    console,
  })
  vm.runInContext(contentSource, context)

  assert.equal(posted.at(-1).type, 'READY')

  const listener = listeners[0]
  await listener({
    source: windowMock,
    data: { source: 'dayflow-web', type: 'PING', requestId: 'ping-1' },
  })
  await new Promise((resolve) => setImmediate(resolve))

  const pong = posted.find((message) => message.type === 'PONG')
  assert.equal(pong.requestId, 'ping-1')
  assert.equal(pong.ok, true)

  await listener({
    source: windowMock,
    data: {
      source: 'dayflow-web',
      type: 'START_FOCUS',
      requestId: 'start-1',
      endTime: 123,
      sites: ['youtube.com'],
      siteUrl: 'http://localhost:5173',
      theme: 'everforest',
    },
  })
  await new Promise((resolve) => setImmediate(resolve))

  const ack = posted.find((message) => message.type === 'ACK')
  assert.equal(ack.requestId, 'start-1')
  assert.equal(ack.ok, true)
  assert.equal(backgroundMessage.type, 'START_FOCUS')
  assert.deepEqual(backgroundMessage.sites, ['youtube.com'])
  assert.equal(backgroundMessage.theme, 'everforest')

  await listener({
    source: windowMock,
    data: {
      source: 'dayflow-web',
      type: 'SET_THEME',
      requestId: 'theme-1',
      theme: 'nord',
    },
  })
  await new Promise((resolve) => setImmediate(resolve))

  assert.equal(backgroundMessage.type, 'SET_THEME')
  assert.equal(backgroundMessage.theme, 'nord')
})
