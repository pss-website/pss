// Admin sign-in state, shared by every admin page.
// The session token lives in sessionStorage: closing the browser tab signs the admin out,
// and the server ends sessions after 8 hours.
import { ref } from 'vue'
import { request } from './api'

const TOKEN_KEY = 'pss_admin_token'

/** Current session token ('' when signed out). */
export const adminToken = ref(sessionStorage.getItem(TOKEN_KEY) || '')

/**
 * Signs in. With two-step sign-in on, the first call (no code) resolves to { twoStepRequired: true }
 * and nothing is stored; call again with the code from the authenticator app.
 */
export async function signIn(username, password, code) {
  const data = await request('/admin/login', { method: 'POST', json: { username, password, ...(code ? { code } : {}) } })
  if (data.twoStepRequired) return { twoStepRequired: true }
  adminToken.value = data.token
  sessionStorage.setItem(TOKEN_KEY, data.token)
  return { twoStepRequired: false }
}

/** Forgets the session locally (and ends it on the server when `server` is true). */
export async function signOut({ server = true } = {}) {
  const token = adminToken.value
  adminToken.value = ''
  sessionStorage.removeItem(TOKEN_KEY)
  if (server && token) await request('/admin/logout', { method: 'POST', token }).catch(() => {})
}

/**
 * Changes the admin password. The server checks the current password, and signs out every other
 * browser; this one stays signed in. Resolves to { signedOutOthers }.
 */
export function changePassword(currentPassword, newPassword) {
  return request('/admin/password', { method: 'POST', token: adminToken.value, json: { currentPassword, newPassword } })
}

// Two-step sign-in (codes from an authenticator app)
const auth = (path, json) => request(path, { method: 'POST', token: adminToken.value, json })
export const twoStepStatus = () => request('/admin/two-step', { token: adminToken.value })
/** Resolves to { secret, uri, qr }: show the QR code, then confirm with enableTwoStep(code). */
export const startTwoStep = (currentPassword) => auth('/admin/two-step/setup', { currentPassword })
export const enableTwoStep = (code) => auth('/admin/two-step/enable', { code })
export const disableTwoStep = (currentPassword, code) => auth('/admin/two-step/disable', { currentPassword, code })

// Address of the admin pages (e.g. office-pss for /office-pss)
export const getAdminPath = () => request('/admin/admin-path', { token: adminToken.value })
/** Resolves to { path, signedOutOthers }. */
export const changeAdminPath = (currentPassword, path) => auth('/admin/admin-path', { currentPassword, path })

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
