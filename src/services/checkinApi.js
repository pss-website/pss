// API client for check-in at the door (see server/checkin.js).
// The admin uses their own session; volunteers sign in with the event's check-in PIN,
// which is kept in this browser until it expires (18 hours), a new PIN is made or they sign out.
// (localStorage, so the attendance sheet can open in a new tab.)
import { request } from './api'
import { adminToken } from './adminAuth'

export { ApiError } from './api'

const keyOf = (slug) => `pss_checkin_${slug}`
export const volunteerToken = (slug) => localStorage.getItem(keyOf(slug)) || ''
export const forgetVolunteer = (slug) => localStorage.removeItem(keyOf(slug))

/** The admin's session if there is one, otherwise the volunteer's. */
const tokenFor = (slug) => adminToken.value || volunteerToken(slug)
const path = (slug, rest = '') => `/checkin/${encodeURIComponent(slug)}${rest}`

export async function signInWithPin(slug, pin) {
  const { token } = await request(path(slug, '/login'), { method: 'POST', json: { pin } })
  localStorage.setItem(keyOf(slug), token)
}

// Tells other tabs of this browser (e.g. the attendance sheet) that someone was checked in, so they
// update at once. Other devices are picked up by the sheet's regular refresh.
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('pss-checkin') : null
const announce = (slug) => (res) => {
  try { channel?.postMessage({ slug }) } catch { /* closed */ }
  return res
}
/** Calls fn() whenever a check-in happens in another tab for this event. Returns a stop function. */
export function onCheckinChange(slug, fn) {
  if (!channel) return () => {}
  const handler = (e) => { if (e.data?.slug === slug) fn() }
  channel.addEventListener('message', handler)
  return () => channel.removeEventListener('message', handler)
}

export const checkin = {
  summary: (slug) => request(path(slug), { token: tokenFor(slug) }),
  code: (slug, code) => request(path(slug, '/code'), { token: tokenFor(slug), method: 'POST', json: { code } }).then(announce(slug)),
  find: (slug, q) => request(path(slug, `/find?q=${encodeURIComponent(q)}`), { token: tokenFor(slug) }),
  arrive: (slug, id, arrived = true) => request(path(slug, `/people/${id}`), { token: tokenFor(slug), method: 'POST', json: { arrived } }).then(announce(slug)),
  walkin: (slug, person) => request(path(slug, '/walkin'), { token: tokenFor(slug), method: 'POST', json: person }).then(announce(slug)),
  sheet: (slug) => request(path(slug, '/sheet'), { token: tokenFor(slug) }),
}

/** What a ticket's QR code holds: only the code, never personal details. */
export const qrText = (code) => `PSS-EVENT:${code}`
