const KEY = 'typesmart_token'
const SUPABASE_API_URL = 'https://erhbuxfffklwqdbulnvj.supabase.co/functions/v1/api'
const isLocalHost = typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname)
export const useRealtimeMultiplayer = !import.meta.env.VITE_WS_URL && !(import.meta.env.DEV || isLocalHost)
const API_BASE = (import.meta.env.VITE_API_URL || (import.meta.env.DEV || isLocalHost ? '/api' : SUPABASE_API_URL)).replace(/\/+$/, '')

export const getToken = () => localStorage.getItem(KEY) || sessionStorage.getItem(KEY)
export function setToken(token, remember) {
  localStorage.removeItem(KEY); sessionStorage.removeItem(KEY)
  if (token) (remember ? localStorage : sessionStorage).setItem(KEY, token)
}

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status }
}

function messageFrom(body, status) {
  if (!body) return status ? `Server error (${status})` : 'Something went wrong'
  if (typeof body.detail === 'string') return body.detail
  if (Array.isArray(body.detail)) {
    return body.detail.map(d => (d.msg || '').replace(/^Value error, /, '')).filter(Boolean).join('. ')
  }
  return 'Something went wrong'
}

export async function api(path, { method = 'GET', body, params } = {}) {
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  const t = getToken()
  if (t) headers.Authorization = 'Bearer ' + t
  let res
  try {
    res = await fetch(API_BASE + path + qs, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    throw new ApiError('Cannot reach the Type-Smart server. Please try again shortly.', 0)
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && t) window.dispatchEvent(new Event('typesmart:logout'))
    throw new ApiError(messageFrom(data, res.status), res.status)
  }
  return data
}

export function wsUrl(path) {
  const base = import.meta.env.VITE_WS_URL
  if (base) return base.replace(/\/+$/, '') + path
  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  return `${proto}://${location.host}${path}`
}
