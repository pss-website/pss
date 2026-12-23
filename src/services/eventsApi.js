// API client for events and registrations (see server/events.js).
import { request } from './api'
import { adminToken } from './adminAuth'

export { ApiError } from './api'
export { imageUrl } from './blogApi'

// ---------- public ----------
// A signed-in admin sees the preview: works while events are switched off, drafts open by link.

export function getEvents() {
  return adminToken.value
    ? request('/admin/events/preview', { token: adminToken.value }).catch(() => request('/events'))
    : request('/events')
}

export function getEvent(slug) {
  const path = `/events/${encodeURIComponent(slug)}`
  return adminToken.value
    ? request(`/admin/events/preview/${encodeURIComponent(slug)}`, { token: adminToken.value }).catch((e) => {
        if (e.status === 401) return request(path)
        throw e
      })
    : request(path)
}

/** Returns { status: 'registered' | 'waitlist', code }. */
export const register = (slug, data) => request(`/events/${encodeURIComponent(slug)}/register`, { method: 'POST', json: data })

// ---------- admin ----------

const token = () => adminToken.value

export const eventsAdmin = {
  list: () => request('/admin/events', { token: token() }),
  get: (id) => request(`/admin/events/item/${id}`, { token: token() }).then((d) => d.event),
  save: (ev) =>
    request(ev.id ? `/admin/events/item/${ev.id}` : '/admin/events/item', {
      token: token(),
      method: ev.id ? 'PUT' : 'POST',
      json: ev,
    }).then((d) => d.event),
  remove: (id) => request(`/admin/events/item/${id}`, { token: token(), method: 'DELETE' }),
  setEnabled: (enabled) => request('/admin/events/settings', { token: token(), method: 'PUT', json: { enabled } }),
  registrations: (id) => request(`/admin/events/item/${id}/registrations`, { token: token() }),
  updateRegistration: (id, changes) =>
    request(`/admin/events/registrations/${id}`, { token: token(), method: 'PATCH', json: changes }).then((d) => d.registration),
  /** The event's check-in PIN for volunteers (made on first use); renew: a new one. */
  checkinPin: (id, renew = false) => request(`/admin/events/item/${id}/checkin-pin`, { token: token(), method: 'POST', json: { new: renew } }),
  removeRegistration: (id) => request(`/admin/events/registrations/${id}`, { token: token(), method: 'DELETE' }),
  /** Uploads an image; returns { file, url }. */
  uploadImage: (file) => {
    const body = new FormData()
    body.append('file', file)
    return request('/admin/events/images', { token: token(), method: 'POST', body })
  },
}
