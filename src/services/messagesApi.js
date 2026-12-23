// Contact page messages (see server/messages.js).
import { ref } from 'vue'
import { request } from './api'
import { adminToken } from './adminAuth'

export { ApiError } from './api'

/** Subjects, in the order of the form's options (contact.form.subject_option_1..4). */
export const SUBJECTS = ['general', 'volunteer', 'partnership', 'donation']

/** Public: send the Contact form. `hp_extra` is the hidden field only bots fill in. */
export const sendMessage = (message) => request('/messages', { method: 'POST', json: message })

/** Number of new messages, shown as a badge in the admin menu. */
export const unreadMessages = ref(0)

const token = () => adminToken.value

export const messagesAdmin = {
    list: () => request('/admin/messages', { token: token() }),
    unread: () => request('/admin/messages/unread', { token: token() }),
    setStatus: (id, status) => request(`/admin/messages/${id}`, { token: token(), method: 'PATCH', json: { status } }),
    remove: (id) => request(`/admin/messages/${id}`, { token: token(), method: 'DELETE' }),
}

export async function refreshUnread() {
    if (!token()) return
    try {
        unreadMessages.value = (await messagesAdmin.unread()).unread
    } catch {
        /* signed out or offline: keep the last number */
    }
}
