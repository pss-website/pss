// The ticket people keep after registering: a QR code with their code, and a picture of the
// ticket to save on the phone (it works at the door without internet).
// The admin chooses a design for each event; the designs are in ./tickets.
export { qrImage } from './tickets/kit'

/** The designs. The server keeps the same ids (TICKET_STYLES in server/events.js). */
export const TICKET_STYLES = [
    { id: 'khmer', name: 'Khmer Empire', hint: 'Culture, heritage, special guests', load: () => import('./tickets/khmer').then((m) => m.khmer) },
    { id: 'modern', name: 'Modern', hint: 'Conferences, talks, any event', load: () => import('./tickets/modern').then((m) => m.modern) },
    { id: 'career', name: 'Career fair', hint: 'Job fairs, meeting employers', load: () => import('./tickets/career').then((m) => m.career) },
    { id: 'workshop', name: 'Workshop', hint: 'Training, practical sessions', load: () => import('./tickets/workshop').then((m) => m.workshop) },
    { id: 'ceremony', name: 'Ceremony', hint: 'Graduation, awards', load: () => import('./tickets/ceremony').then((m) => m.ceremony) },
]
export const DEFAULT_TICKET = 'khmer'

/**
 * Draws a ticket: 1080 wide, about as high as a phone screen (longer texts make it higher).
 * t: { label, title, date, place, name, codeLabel, hint, waitlist }
 */
export async function drawTicket(style, code, t) {
    const design = TICKET_STYLES.find((s) => s.id === style) || TICKET_STYLES.find((s) => s.id === DEFAULT_TICKET)
    const draw = await design.load()
    return draw(code, t)
}

/** Saves the ticket: the share sheet on phones (Save image), a download elsewhere. */
export async function saveTicket(style, code, t) {
    const canvas = await drawTicket(style, code, t)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.93))
    const file = new File([blob], `PSS-ticket-${code}.jpg`, { type: 'image/jpeg' })
    const touch = matchMedia('(pointer: coarse)').matches
    if (touch && navigator.canShare?.({ files: [file] })) {
        try {
            await navigator.share({ files: [file], title: t.title })
            return
        } catch (e) {
            if (e?.name === 'AbortError') return
        }
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
