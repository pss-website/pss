// Shared client for the backend API (see server/).
// In development Vite proxies /api to the backend. For production builds set
// VITE_API_URL to the deployed backend, e.g. https://api.example.org/api
export const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, status, errors = {}, data = {}) {
    super(message)
    this.status = status
    this.errors = errors
    this.data = data // the whole error response
  }
}

export async function request(path, { token, json, body, method = 'GET', raw = false } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (json !== undefined) headers['Content-Type'] = 'application/json'

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: json !== undefined ? JSON.stringify(json) : body,
  })

  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status, data.errors, data)
  }
  if (raw) return res
  if (res.status === 204) return null
  return res.json()
}
