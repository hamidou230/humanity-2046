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
export async function request(path, { method = 'GET', body, signal } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), config.apiTimeoutMs)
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

export const api = {
  health: (options) => request('/health', options),
}
