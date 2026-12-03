import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'

const backgroundSource = readFileSync(new URL('../background.js', import.meta.url), 'utf8')
const contentSource = readFileSync(new URL('../content-script.js', import.meta.url), 'utf8')
const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'))

function createBackgroundHarness({ fetchImpl } = {}) {
  const storage = {}
  let rules = []
  let alarm = null
  let messageHandler = null
  let alarmHandler = null
  const applied = []

  const chrome = {
    runtime: {
      getURL: (path) => `chrome-extension://test/${path}`,
      getManifest: () => ({ version: '0.1.0' }),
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
  }

  const context = vm.createContext({
    chrome,
    console,
    Date,
    encodeURIComponent,
    Set,
    fetch: fetchImpl,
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
    triggerAlarm: async (name) => alarmHandler({ name }),
    settle: () => new Promise((resolve) => setImmediate(resolve)),
  }
}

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

  await harness.triggerAlarm('dayflow-end')
  await harness.settle()
  assert.equal(harness.rules.length, 0)
})

test('manifest injects the floating timer on all sites', () => {
  const scripts = manifest.content_scripts.flatMap((entry) => entry.js)
  assert.ok(scripts.includes('content-script.js'))
  assert.ok(scripts.includes('pomodoro-widget.js'))

  const widgetEntry = manifest.content_scripts.find((entry) =>
    entry.js.includes('pomodoro-widget.js'),
  )
  assert.deepEqual(
    JSON.parse(JSON.stringify(widgetEntry.matches)),
    ['<all_urls>'],
  )
  assert.equal(widgetEntry.all_frames, false)
})

test('background proxies live pomodoro state and controls', async () => {
  const calls = []
  const harness = createBackgroundHarness({
    fetchImpl: async (url, init = {}) => {
      calls.push({ url, init })
      if (url.endsWith('/state')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            is_active: true,
            time_left: 1500,
            status: 'work',
            is_paused: false,
          }),
        }
      }
      if (url.endsWith('/control')) {
        return { ok: true, status: 204, json: async () => null }
      }
      throw new Error(`Unexpected URL: ${url}`)
    },
  })
  await harness.settle()

  const state = await harness.send({ type: 'GET_POMODORO_STATE' })
  assert.equal(state.ok, true)
  assert.equal(state.state.time_left, 1500)
  assert.equal(calls[0].url, 'http://127.0.0.1:8000/api/pomodoro/state')

  const control = await harness.send({ type: 'POMODORO_CONTROL', action: 'pause' })
  assert.equal(control.ok, true)
  assert.equal(calls[1].url, 'http://127.0.0.1:8000/api/pomodoro/control')
  assert.equal(calls[1].init.method, 'POST')
  assert.equal(JSON.parse(calls[1].init.body).action, 'pause')

  const invalid = await harness.send({ type: 'POMODORO_CONTROL', action: 'explode' })
  assert.equal(invalid.ok, false)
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
        callback({ ok: true, version: '0.1.0' })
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
