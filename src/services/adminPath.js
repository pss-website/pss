// The admin pages' address (e.g. /office-pss) is kept on the server, not in the website's code.
// The router asks the server about an address that matches no page (see src/router/index.js).
import { ref } from 'vue'
import { request } from './api'

/** '/office-pss' once known in this tab (after visiting the admin), otherwise ''. */
export const adminBase = ref('')

const PATTERN = /^[a-z0-9][a-z0-9_-]{2,63}$/i
const answers = new Map() // address -> true/false, so each is asked once per visit

/** Is `segment` (first part of an address) the admin address? false when offline. */
export async function isAdminPage(segment) {
  const key = String(segment).toLowerCase()
  if (!PATTERN.test(key)) return false
  if (!answers.has(key)) {
    const answer = request('/page-check', { method: 'POST', json: { path: key } })
      .then((data) => !!data.admin)
      .catch(() => {
        answers.delete(key) // ask again next time (e.g. when back online)
        return false
      })
    answers.set(key, answer)
  }
  return answers.get(key)
}

/** After the admin changed the address: forget the old answers. */
export function forgetAdminAnswers() {
  answers.clear()
}
