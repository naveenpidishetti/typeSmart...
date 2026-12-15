const KEY = 'typesmart_token'
export const getToken = () => localStorage.getItem(KEY) || sessionStorage.getItem(KEY)
export function setToken(token, remember) {
  localStorage.removeItem(KEY); sessionStorage.removeItem(KEY)
  if (token) (remember ? localStorage : sessionStorage).setItem(KEY, token)
}

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status }
}

function messageFrom(body) {
  if (!body) return 'Something went wrong'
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
    res = await fetch('/api' + path + qs, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    throw new ApiError('Cannot reach the TypeSmart server. Is the backend running?', 0)
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && t) window.dispatchEvent(new Event('typesmart:logout'))
    throw new ApiError(messageFrom(data), res.status)
  }
  return data
}

export function wsUrl(path) {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  return `${proto}://${location.host}${path}`
}
