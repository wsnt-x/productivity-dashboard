export const CLOCK_PROGRESS_STORAGE_KEY = 'dayflow.clock-progress.v1'
export const CLOCK_PROGRESS_EVENT = 'dayflow:clock-progress-change'

export function getStoredClockProgress(): boolean {
  try {
    return window.localStorage.getItem(CLOCK_PROGRESS_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function applyClockProgress(show: boolean): void {
  document.documentElement.dataset.progressBar = show ? 'on' : 'off'
  window.dispatchEvent(new CustomEvent(CLOCK_PROGRESS_EVENT, { detail: show }))
}

export function storeClockProgress(show: boolean): void {
  try {
    window.localStorage.setItem(CLOCK_PROGRESS_STORAGE_KEY, String(show))
  } catch {
    // Private browsing or blocked storage: the option still applies for this session.
  }
}
