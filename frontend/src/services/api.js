import { config } from '../config'

export class ApiError extends Error {
  constructor(message, { status = 0, details } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status // 0 = network error / server unreachable
    this.details = details
  }
}

/**
 * Small fetch wrapper: JSON in/out, timeout, and one error type.
 * The museum must keep working when the backend is down (§8.4.6), so callers
 * catch ApiError and show an explanatory message instead of crashing.
 */
export async function request(path, { method = 'GET', body, signal, timeoutMs = config.apiTimeoutMs } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  signal?.addEventListener('abort', () => controller.abort())

  let response
  try {
    response = await fetch(`${config.apiUrl}/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
  } catch (error) {
    throw new ApiError(error.name === 'AbortError' ? 'timeout' : 'network', { status: 0 })
  } finally {
    clearTimeout(timer)
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(data?.error?.message ?? `HTTP ${response.status}`, {
      status: response.status,
      details: data?.error?.details,
    })
  }
  return data
}

// A free server that was asleep can take up to about a minute to answer:
// visitor contributions wait that long instead of failing after 8 seconds.
const WAKING = { timeoutMs: config.apiWakeTimeoutMs }

export const api = {
  health: (options) => request('/health', options),
  // Future Lab (EF-11)
  inventions: (sort = 'recent', options) => request(`/inventions?sort=${sort === 'popular' ? 'popular' : 'recent'}`, { ...WAKING, ...options }),
  proposeInvention: (invention) => request('/inventions', { method: 'POST', body: invention, ...WAKING }),
  likeInvention: (id) => request(`/inventions/${id}/like`, { method: 'POST' }),
  reportInvention: (id) => request(`/inventions/${id}/report`, { method: 'POST' }),
  // Hall of Legacy (EF-12)
  messages: (options) => request('/messages', { ...WAKING, ...options }),
  leaveMessage: (message) => request('/messages', { method: 'POST', body: message, ...WAKING }),
  reportMessage: (id) => request(`/messages/${id}/report`, { method: 'POST' }),
}

/** Kind of problem when a visitor contribution is refused: 'words' | 'tooMany' | 'invalid' | 'offline'. */
export function contributionError(error) {
  if (error?.status === 422) return 'words'
  if (error?.status === 429) return 'tooMany'
  if (error?.status === 400) return 'invalid'
  return 'offline'
}

/**
 * Wakes the API as soon as the visitor arrives (during the intro), so the
 * Future Lab and the Hall of Legacy answer at once later on. Fire and forget.
 */
export function wakeApi() {
  request('/health', WAKING).catch(() => undefined)
}
