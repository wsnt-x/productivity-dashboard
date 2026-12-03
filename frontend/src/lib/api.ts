import type { BlockerActivation, BlockerSource, BlockerState, BlockedSite } from '@/lib/blocker'
import type { PomodoroSession, PomodoroSettings } from '@/lib/pomodoro'
import type { Task, TaskDraft, TaskStatus } from '@/lib/tasks'
const API_BASE = import.meta.env.VITE_API_URL ?? '/api'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function reportApiError(message: string): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('dayflow:api-error', { detail: message }))
}

async function request<T>(
  path: string,
  init?: RequestInit,
  reportErrors = true,
): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    })
  } catch {
    const message = 'Нет связи с backend. Проверьте, что API запущен.'
    if (reportErrors) reportApiError(message)
    throw new ApiError(0, message)
  }

  if (!response.ok) {
    let detail = response.statusText
    try {
      const body = (await response.json()) as { detail?: unknown }
      if (typeof body.detail === 'string') {
        detail = body.detail
      } else if (Array.isArray(body.detail)) {
        detail = body.detail
          .map((item) => (typeof item === 'object' && item !== null && 'msg' in item ? String(item.msg) : String(item)))
          .join('; ')
      }
    } catch {
      // Non-JSON error body; keep the status text.
    }
    if (reportErrors) reportApiError(detail)
    throw new ApiError(response.status, detail)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export type Health = { status: string }

export function fetchHealth(): Promise<Health> {
  return request<Health>('/health')
}

/* Tasks */

export function fetchTasks(): Promise<Task[]> {
  return request<Task[]>('/tasks')
}

export function createTask(draft: TaskDraft): Promise<Task> {
  return request<Task>('/tasks', { method: 'POST', body: JSON.stringify(draft) })
}

export type TaskPatch = Partial<TaskDraft> & { status?: TaskStatus }

export function updateTask(id: string, patch: TaskPatch): Promise<Task> {
  return request<Task>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
}

export function deleteTask(id: string): Promise<void> {
  return request<void>(`/tasks/${id}`, { method: 'DELETE' })
}

/* Pomodoro */

type ApiPomodoroSettings = {
  workDuration: number
  shortBreakDuration: number
  longBreakDuration: number
  sessionsBeforeLongBreak: number
}

type ApiPomodoroSession = {
  id: string
  taskId: string | null
  sessionType: PomodoroSession['sessionType']
  startedAt: string
  endedAt: string
  duration: number
  plannedDuration: number
  status: PomodoroSession['status']
}

function toSettings(api: ApiPomodoroSettings): PomodoroSettings {
  return {
    workMinutes: api.workDuration,
    shortBreakMinutes: api.shortBreakDuration,
    longBreakMinutes: api.longBreakDuration,
    sessionsBeforeLongBreak: api.sessionsBeforeLongBreak,
  }
}

function fromApiSession(api: ApiPomodoroSession): PomodoroSession {
  return {
    id: api.id,
    taskId: api.taskId,
    sessionType: api.sessionType,
    startedAt: api.startedAt,
    endedAt: api.endedAt,
    durationSeconds: api.duration,
    plannedSeconds: api.plannedDuration,
    status: api.status,
  }
}

function toApiSession(session: PomodoroSession): ApiPomodoroSession {
  return {
    id: session.id,
    taskId: session.taskId,
    sessionType: session.sessionType,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    duration: session.durationSeconds,
    plannedDuration: session.plannedSeconds,
    status: session.status,
  }
}

export async function fetchPomodoroSettings(): Promise<PomodoroSettings> {
  return toSettings(await request<ApiPomodoroSettings>('/pomodoro/settings'))
}

export async function savePomodoroSettings(
  settings: PomodoroSettings,
): Promise<PomodoroSettings> {
  const saved = await request<ApiPomodoroSettings>('/pomodoro/settings', {
    method: 'PATCH',
    body: JSON.stringify({
      workDuration: settings.workMinutes,
      shortBreakDuration: settings.shortBreakMinutes,
      longBreakDuration: settings.longBreakMinutes,
      sessionsBeforeLongBreak: settings.sessionsBeforeLongBreak,
    }),
  })
  return toSettings(saved)
}

export async function fetchPomodoroSessions(): Promise<PomodoroSession[]> {
  const sessions = await request<ApiPomodoroSession[]>('/pomodoro/sessions')
  return sessions.map(fromApiSession)
}

export async function savePomodoroSession(session: PomodoroSession): Promise<PomodoroSession> {
  return fromApiSession(
    await request<ApiPomodoroSession>('/pomodoro/sessions', {
      method: 'POST',
      body: JSON.stringify(toApiSession(session)),
    }),
  )
}

export type PomodoroLiveStatus = 'idle' | 'work' | 'break'
export type PomodoroControlCommand = 'pause' | 'resume' | 'stop'

type ApiPomodoroLiveState = {
  is_active: boolean
  time_left: number
  status: PomodoroLiveStatus
  is_paused: boolean
}

export function syncPomodoroLiveState(state: {
  isActive: boolean
  status: PomodoroLiveStatus
  endsAt: string | null
  remainingSeconds: number
}): Promise<ApiPomodoroLiveState> {
  return request<ApiPomodoroLiveState>(
    '/pomodoro/state',
    {
      method: 'PUT',
      body: JSON.stringify(state),
    },
    false,
  )
}

export async function fetchPomodoroControl(): Promise<PomodoroControlCommand | null> {
  const response = await request<{ command: PomodoroControlCommand | null }>(
    '/pomodoro/control',
    undefined,
    false,
  )
  return response.command
}

export type StatisticsReset = { deletedSessions: number }

export function resetStatistics(): Promise<StatisticsReset> {
  return request<StatisticsReset>('/statistics/reset', { method: 'POST' })
}


/* Distraction blocker */

export function fetchBlockedSites(): Promise<BlockedSite[]> {
  return request<BlockedSite[]>('/blocker/sites')
}

export function createBlockedSite(domain: string): Promise<BlockedSite> {
  return request<BlockedSite>('/blocker/sites', {
    method: 'POST',
    body: JSON.stringify({ domain }),
  })
}

export function updateBlockedSite(id: string, isActive: boolean): Promise<BlockedSite> {
  return request<BlockedSite>(`/blocker/sites/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  })
}

export function deleteBlockedSite(id: string): Promise<void> {
  return request<void>(`/blocker/sites/${id}`, { method: 'DELETE' })
}

export function fetchBlockerState(): Promise<BlockerState> {
  return request<BlockerState>('/blocker/state')
}

export function activateBlocker(activation: BlockerActivation): Promise<BlockerState> {
  return request<BlockerState>('/blocker/activate', {
    method: 'POST',
    body: JSON.stringify(activation),
  })
}

export function deactivateBlocker(source?: BlockerSource): Promise<BlockerState> {
  return request<BlockerState>('/blocker/deactivate', {
    method: 'POST',
    body: JSON.stringify(source ? { source } : {}),
  })
}

export function updateBlockerSettings(blockOnFocus: boolean): Promise<BlockerState> {
  return request<BlockerState>('/blocker/settings', {
    method: 'PATCH',
    body: JSON.stringify({ blockOnFocus }),
  })
}
