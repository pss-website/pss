// Photo frames for social media: people put their own photo behind a frame of the event.
// Everything happens in the browser; the photo is never sent to the server.
import { imageUrl } from '@/services/eventsApi'
import { W } from '../tickets/kit'
import { GRADUATION } from '../tickets/graduates'
import { PROVINCES } from '../tickets/provinces'
import { GRADES, gradeOf } from './grade'

/** Picture sizes for Facebook, Instagram and Telegram: [width, height]. */
export const FORMATS = { square: [W, 1080], portrait: [W, 1350], story: [W, 1920] }

/** Frames that come with the website. The server keeps the same ids (FRAME_STYLES in server/events.js). */
export const FRAMES = [
    { id: 'khmer', name: 'Khmer Empire' },
    { id: 'newyear', name: 'Khmer New Year' },
    { id: 'water', name: 'Water Festival' },
    { id: 'party', name: 'Celebration' },
    { id: 'modern', name: 'Modern' },
    { id: 'career', name: 'Career fair' },
    { id: 'workshop', name: 'Workshop' },
    { id: 'ceremony', group: 'graduation', name: 'Diploma' },
    ...GRADUATION.map(({ id, name }) => ({ id, group: 'graduation', name })),
    { id: 'code', group: 'tech', name: 'Code' },
    { id: 'network', group: 'tech', name: 'Network' },
    { id: 'ai', group: 'tech', name: 'Artificial intelligence' },
    { id: 'cyber', group: 'tech', name: 'Cyber security' },
    { id: 'sunset', group: 'nature', name: 'Sunset' },
    { id: 'mountain', group: 'nature', name: 'Mountain' },
    { id: 'sky', group: 'nature', name: 'Sky' },
    { id: 'summer', group: 'nature', name: 'Summer' },
    { id: 'winter', group: 'nature', name: 'Winter' },
    { id: 'sea', group: 'nature', name: 'Sea' },
    { id: 'rice', group: 'nature', name: 'Rice field' },
    { id: 'harvest', group: 'nature', name: 'Golden rice' },
    ...PROVINCES.map(({ id, name }) => ({ id, group: 'province', name })),
]
export const FRAME_GROUPS = [{ id: undefined, name: 'Events and celebrations' }, { id: 'graduation', name: 'Graduation' }, { id: 'tech', name: 'Technology' }, { id: 'nature', name: 'Nature and seasons' }, { id: 'province', name: 'Provinces' }]
export const isOwnFrame = (frame) => frame.startsWith('/api/')

/** Loads a picture made by an admin. */
const loadOwn = (src) => new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // or the finished photo could not be saved when the API has its own address
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = imageUrl(src)
})

/**
 * Draws a frame with a see-through middle. t: { phrase, title, date, place }
 * Returns { canvas, hole, grade }: hole is the part of the picture the photo must fill;
 * grade: the colours that make the photo match (see grade.js).
 */
export async function drawFrame(frame, format, t) {
    if (isOwnFrame(frame)) {
        const img = await loadOwn(frame)
        const canvas = document.createElement('canvas')
        canvas.width = W
        canvas.height = Math.round((W * img.height) / img.width) // an admin's frame keeps its own shape
        const ctx = canvas.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        return { canvas, hole: { x: 0, y: 0, w: W, h: canvas.height }, grade: gradeOf(img) }
    }
    const province = PROVINCES.find((p) => p.id === frame)
    if (province) {
        const { paintProvince } = await import('./province')
        const [, shade, light] = province.colors
        return { ...await paintProvince(frame, FORMATS[format][1], t), grade: { light, shade, power: 0.54, calm: 0.08 } }
    }
    if (GRADUATION.some((g) => g.id === frame)) {
        const { paintGraduation } = await import('./graduation')
        return { ...await paintGraduation(frame, FORMATS[format][1], t), grade: GRADES[frame] }
    }
    const { paint } = await import('./art')
    return { ...await paint(frame, FORMATS[format][1], t), grade: GRADES[frame] }
}

/** Position of a photo that fills the hole. view: { zoom: 1..4, x, y: -1..1 }. */
export function placePhoto(photo, hole, view) {
    const scale = Math.max(hole.w / photo.width, hole.h / photo.height) * view.zoom
    const w = photo.width * scale
    const h = photo.height * scale
    return { w, h, x: hole.x + (hole.w - w) / 2 + (view.x * (w - hole.w)) / 2, y: hole.y + (hole.h - h) / 2 + (view.y * (h - hole.h)) / 2 }
}
