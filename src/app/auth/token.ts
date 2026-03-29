const TOKEN_STORAGE_KEY = 'router-tabs:demo-token'

export function getAccessToken() {
  if (typeof window === 'undefined') {
    return ''
  }

  return window.localStorage.getItem(TOKEN_STORAGE_KEY) ?? ''
}

export function ensureMockAccessToken() {
  if (typeof window === 'undefined') {
    return
  }

  if (!window.localStorage.getItem(TOKEN_STORAGE_KEY)) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, 'demo-token')
  }
}

export function clearAccessToken() {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(TOKEN_STORAGE_KEY)
}
