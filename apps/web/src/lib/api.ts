const baseUrl = import.meta.env.VITE_API_URL || ''

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

type Envelope<T> = { data: T }

export function readCsrfToken() {
  return window.localStorage.getItem('clearlane.csrf') || ''
}

export function writeCsrfToken(token?: string) {
  if (!token) {
    window.localStorage.removeItem('clearlane.csrf')
    return
  }
  window.localStorage.setItem('clearlane.csrf', token)
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = `${baseUrl}${path.startsWith('/v1') ? path : `/v1${path}`}`
  const headers = new Headers(init.headers)
  headers.set('Content-Type', 'application/json')
  if (init.method && init.method !== 'GET') {
    const csrf = readCsrfToken()
    if (csrf) {
      headers.set('X-CSRF-Token', csrf)
    }
  }

  const response = await fetch(url, {
    ...init,
    headers,
    credentials: 'include',
  })

  if (!response.ok) {
    let message = 'Request failed'
    try {
      const data = await response.json()
      message = data.detail || data.error?.message || message
    } catch {
      message = response.statusText || message
    }
    throw new ApiError(message, response.status)
  }

  const payload = (await response.json()) as Envelope<T>
  return payload.data
}

export const formatMoneyRange = (min: number, max: number) => `$${min}-${max}/hr`

export const formatDate = (value?: string | null) => {
  if (!value) return 'Not yet'
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}
