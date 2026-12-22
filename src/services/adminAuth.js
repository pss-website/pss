// Admin sign-in state, shared by every admin page.
// The session token lives in sessionStorage: closing the browser tab signs the admin out,
// and the server ends sessions after 8 hours.
import { ref } from 'vue'
import { request } from './api'

const TOKEN_KEY = 'pss_admin_token'

/** Current session token ('' when signed out). */
export const adminToken = ref(sessionStorage.getItem(TOKEN_KEY) || '')

export async function signIn(username, password) {
  const data = await request('/admin/login', { method: 'POST', json: { username, password } })
  adminToken.value = data.token
  sessionStorage.setItem(TOKEN_KEY, data.token)
}

/** Forgets the session locally (and ends it on the server when `server` is true). */
export async function signOut({ server = true } = {}) {
  const token = adminToken.value
  adminToken.value = ''
  sessionStorage.removeItem(TOKEN_KEY)
  if (server && token) await request('/admin/logout', { method: 'POST', token }).catch(() => {})
}

/** Checks the stored session is still valid; signs out locally if not. */
export async function checkSession() {
  if (!adminToken.value) return false
  try {
    await request('/admin/session', { token: adminToken.value })
    return true
  } catch (err) {
    if (err.status === 401) await signOut({ server: false })
    throw err
  }
}
