export const CLOCK_SIZE_STORAGE_KEY = 'dayflow.clock-size.v1'
export const CLOCK_SIZE_EVENT = 'dayflow:clock-size-change'

export const CLOCK_SIZE_MIN = 70
export const CLOCK_SIZE_MAX = 130
export const CLOCK_SIZE_STEP = 5
export const CLOCK_SIZE_DEFAULT = 100

export function normalizeClockSize(value: unknown): number {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : NaN

  if (!Number.isFinite(parsed)) return CLOCK_SIZE_DEFAULT

  const clamped = Math.min(CLOCK_SIZE_MAX, Math.max(CLOCK_SIZE_MIN, parsed))
  return Math.round(clamped / CLOCK_SIZE_STEP) * CLOCK_SIZE_STEP
}

export function getStoredClockSize(): number {
  try {
    return normalizeClockSize(window.localStorage.getItem(CLOCK_SIZE_STORAGE_KEY))
  } catch {
    return CLOCK_SIZE_DEFAULT
  }
}

export function applyClockSize(size: number): void {
  const normalized = normalizeClockSize(size)
  document.documentElement.dataset.clockSize = String(normalized)
  window.dispatchEvent(new CustomEvent(CLOCK_SIZE_EVENT, { detail: normalized }))
}

export function storeClockSize(size: number): void {
  try {
    window.localStorage.setItem(CLOCK_SIZE_STORAGE_KEY, String(normalizeClockSize(size)))
  } catch {
    // Private browsing or blocked storage: the size still applies for this session.
  }
}
