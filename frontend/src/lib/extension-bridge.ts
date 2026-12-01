import type { Theme } from '@/lib/theme'

const WEB_SOURCE = 'dayflow-web'
const EXTENSION_SOURCE = 'dayflow-extension'

type BridgeMessage = {
  source?: string
  type?: string
  requestId?: string
  ok?: boolean
  version?: string | null
  error?: string
}

function isBridgeMessage(event: MessageEvent, type: string): boolean {
  const data = event.data as BridgeMessage | null
  return (
    event.source === window &&
    typeof data === 'object' &&
    data !== null &&
    data.source === EXTENSION_SOURCE &&
    data.type === type
  )
}

function sendRequest(
  type: string,
  payload: Record<string, unknown>,
  expectedType: string,
  timeoutMs: number,
): Promise<BridgeMessage | null> {
  return new Promise((resolve) => {
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    let settled = false

    function finish(value: BridgeMessage | null) {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      window.removeEventListener('message', handleMessage)
      resolve(value)
    }

    function handleMessage(event: MessageEvent) {
      if (!isBridgeMessage(event, expectedType)) return
      if (event.data.requestId !== requestId) return
      finish(event.data as BridgeMessage)
    }

    const timer = window.setTimeout(() => finish(null), timeoutMs)
    window.addEventListener('message', handleMessage)
    window.postMessage(
      { source: WEB_SOURCE, type, requestId, ...payload },
      window.location.origin,
    )
  })
}

export async function pingExtension(timeoutMs = 1000): Promise<boolean> {
  const response = await sendRequest('PING', {}, 'PONG', timeoutMs)
  return response?.ok !== false && response !== null
}

export async function startFocusBlocking(input: {
  endTime: number
  sites: string[]
  siteUrl: string
  theme: Theme
}): Promise<boolean> {
  const response = await sendRequest('START_FOCUS', input, 'ACK', 1500)
  return response?.ok === true
}

export async function setExtensionTheme(theme: Theme): Promise<boolean> {
  const response = await sendRequest('SET_THEME', { theme }, 'ACK', 1500)
  return response?.ok === true
}

export async function stopFocusBlocking(): Promise<boolean> {
  const response = await sendRequest('STOP_FOCUS', {}, 'ACK', 1500)
  return response?.ok === true
}

export function isExtensionReadyEvent(event: MessageEvent): boolean {
  return isBridgeMessage(event, 'READY')
}
