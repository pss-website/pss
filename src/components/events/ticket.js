// The ticket people keep after registering: a QR code with their code, and a picture of the
// ticket to save on the phone (it works at the door without internet).
// The admin chooses a design for each event; the designs are in ./tickets.
import { GRADUATION } from './tickets/graduates'
import { PROVINCES } from './tickets/provinces'
export { qrImage } from './tickets/kit'

const nature = (theme) => () => import('./tickets/nature').then((m) => m.nature(theme))
const tech = (name) => () => import('./tickets/tech').then((m) => m[name])

/** The designs. The server keeps the same ids (TICKET_STYLES in server/events.js). */
export const TICKET_STYLES = [
    { id: 'khmer', name: 'Khmer Empire', hint: 'Culture, heritage, special guests', load: () => import('./tickets/khmer').then((m) => m.khmer) },
    { id: 'modern', name: 'Modern', hint: 'Conferences, talks, any event', load: () => import('./tickets/modern').then((m) => m.modern) },
    { id: 'career', name: 'Career fair', hint: 'Job fairs, meeting employers', load: () => import('./tickets/career').then((m) => m.career) },
    { id: 'workshop', name: 'Workshop', hint: 'Training, practical sessions', load: () => import('./tickets/workshop').then((m) => m.workshop) },
    { id: 'ceremony', group: 'graduation', name: 'Diploma', hint: 'Ivory, navy and gold; also for awards', load: () => import('./tickets/ceremony').then((m) => m.ceremony) },
    ...GRADUATION.map(({ id, name, hint }) => ({ id, group: 'graduation', name, hint, load: () => import('./tickets/graduation').then((m) => m.graduation(id)) })),
    { id: 'code', group: 'tech', name: 'Code', hint: 'Coding, web development, hackathons', load: tech('code') },
    { id: 'ios', group: 'tech', name: 'iPhone app', hint: 'iOS, mobile apps, app design', load: tech('ios') },
    { id: 'android', group: 'tech', name: 'Android app', hint: 'Android, mobile apps', load: tech('android') },
    { id: 'ai', group: 'tech', name: 'AI and robots', hint: 'Artificial intelligence, robotics', load: tech('ai') },
    { id: 'cyber', group: 'tech', name: 'Cyber security', hint: 'Online safety, networks, servers', load: tech('cyber') },
    { id: 'sunset', group: 'nature', name: 'Sunset', hint: 'Evening events, farewells', load: nature('sunset') },
    { id: 'mountain', group: 'nature', name: 'Mountain', hint: 'Trips, team building', load: nature('mountain') },
    { id: 'sky', group: 'nature', name: 'Sky', hint: 'Open days, new starts', load: nature('sky') },
    { id: 'summer', group: 'nature', name: 'Summer', hint: 'Beach days, holidays', load: nature('summer') },
    { id: 'winter', group: 'nature', name: 'Winter', hint: 'End of year, Christmas', load: nature('winter') },
    { id: 'sea', group: 'nature', name: 'Sea', hint: 'Sea trips, environment', load: nature('sea') },
    { id: 'rice', group: 'nature', name: 'Rice field', hint: 'Countryside, community visits', load: nature('rice') },
    { id: 'harvest', group: 'nature', name: 'Golden rice', hint: 'Harvest, thanksgiving, Khmer food', load: nature('harvest') },
    ...PROVINCES.map(({ id, name, hint }) => ({ id, group: 'province', name, hint, load: () => import('./tickets/province').then((m) => m.province(id)) })),
]
export const TICKET_GROUPS = [{ id: undefined, name: 'Event types' }, { id: 'graduation', name: 'Graduation' }, { id: 'tech', name: 'Technology' }, { id: 'nature', name: 'Nature and seasons' }, { id: 'province', name: 'Provinces' }]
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
    const file = await imageFile(await drawTicket(style, code, t), `PSS-ticket-${code}.jpg`)
    const touch = matchMedia('(pointer: coarse)').matches
    if (touch && navigator.canShare?.({ files: [file] })) {
        try {
            await navigator.share({ files: [file], title: t.title })
            return
        } catch (e) {
            if (e?.name === 'AbortError') return
        }
    }
    downloadFile(file)
}

export const imageFile = (canvas, name) => new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(new File([blob], name, { type: 'image/jpeg' })) : reject(new Error('no image'))), 'image/jpeg', 0.93)
})

export function downloadFile(file) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
