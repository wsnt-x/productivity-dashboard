(() => {
  const api = globalThis.browser ?? globalThis.chrome
  const WEB_SOURCE = 'dayflow-web'
  const EXTENSION_SOURCE = 'dayflow-extension'
  const ALLOWED = new Set(['PING', 'START_FOCUS', 'STOP_FOCUS', 'SET_THEME'])

  function sendToBackground(message) {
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
          resolve(response ?? { ok: false, error: 'empty response' })
        })
      } catch (error) {
        resolve({ ok: false, error: String(error) })
      }
    })
  }

  function postToPage(payload) {
    window.postMessage({ source: EXTENSION_SOURCE, ...payload }, window.location.origin)
  }

  window.addEventListener(
    'message',
    async (event) => {
      if (event.source !== window) return

      const data = event.data
      if (!data || data.source !== WEB_SOURCE || !ALLOWED.has(data.type)) return

      if (data.type === 'PING') {
        const response = await sendToBackground({ type: 'PING' })
        postToPage({
          type: 'PONG',
          requestId: data.requestId,
          ok: response?.ok !== false,
          version: response?.version ?? null,
        })
        return
      }

      const response = await sendToBackground({
        type: data.type,
        endTime: data.endTime,
        sites: data.sites,
        siteUrl: data.siteUrl,
        theme: data.theme,
      })
      postToPage({
        type: 'ACK',
        requestId: data.requestId,
        ok: response?.ok !== false,
        error: response?.error,
      })
    },
    false,
  )

  postToPage({ type: 'READY' })
})()
