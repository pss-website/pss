// The graduation designs, for tickets and photo frames, and what both draw with.
// Flying caps: cut out of a photo in a neutral tone, so every design gives them its own colour.
import { W, at, circle, newCanvas, shadowed } from './kit'
import { rnd } from './lights'

/** colors: [deep, main, light]. The server keeps the same ids (GRADUATION in server/events.js). */
export const GRADUATION = [
    { id: 'gradsky', name: 'Caps in the sky', hint: 'Caps flying in a blue sky', colors: ['#0c2148', '#1c4fa0', '#ffd15c'] },
    { id: 'gradgold', name: 'Black and gold', hint: 'Evening ceremony, gala', colors: ['#0d0b09', '#2a2118', '#e6bd68'] },
    { id: 'gradlotus', name: 'Lotus honour', hint: 'Khmer style with lotus and marigold', colors: ['#2c0b36', '#5f1f6c', '#ecc877'] },
    { id: 'gradclass', name: 'Class book', hint: 'Red and cream, like a yearbook', colors: ['#3a0710', '#a5152b', '#f3b63f'] },
]
export const colorsOf = (id) => GRADUATION.find((g) => g.id === id).colors

const files = import.meta.glob('@/assets/images/graduation/*.webp', { eager: true, query: '?url', import: 'default' })
/** Addresses of the six flying caps, for prepare(). */
export const CAPS = Object.fromEntries(Object.entries(files).map(([f, url]) => [f.match(/cap-(\w)\.webp$/)[1], url]))

export const BLACK = '#454b60' // black cloth in daylight

const ready = new WeakMap() // coloured caps, so each is made once per picture
function colored(img, color) {
    if (!ready.has(img)) ready.set(img, {})
    return (ready.get(img)[color] ||= (() => {
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        const x = c.getContext('2d')
        x.drawImage(img, 0, 0)
        x.globalCompositeOperation = 'multiply'
        x.fillStyle = color
        x.fillRect(0, 0, c.width, c.height)
        x.globalCompositeOperation = 'destination-in'
        x.drawImage(img, 0, 0)
        return c
    })())
}

/** Flying caps. list: [[cap, x, y, size, angle, flip]]; size is the longest side. */
export function flyingCaps(ctx, a, color, list) {
    for (const [name, x, y, size, angle = 0, flip = 1] of list) {
        const img = a[name]
        if (!img) continue
        const s = size / Math.max(img.width, img.height)
        at(ctx, x, y, () => {
            ctx.scale(flip * s, s)
            shadowed(ctx, 'rgba(6, 10, 30, 0.4)', 14, 8, () => ctx.drawImage(colored(img, color), -img.width / 2, -img.height / 2))
        }, angle)
    }
}

/** What the picture says in large letters: "Graduation" and the year in the title or the date. */
export function headline(t) {
    const text = `${t.title} ${t.date || ''}`
    const khmer = /[\u1780-\u17ff]/.test(t.title)
    const year = text.match(/[2២][0០][0-9០-៩]{2}/)?.[0] || ''
    return { khmer, word: khmer ? 'បញ្ចប់ការសិក្សា' : 'GRADUATION', year }
}

/** Largest letters that fit `width`; returns their size and sets the font. */
export function fitFont(ctx, text, width, max, family, weight = 700) {
    ctx.font = `${weight} ${max}px ${family}`
    const size = Math.floor(Math.min(max, (max * width) / ctx.measureText(text).width))
    ctx.font = `${weight} ${size}px ${family}`
    return size
}

/** A branch of laurel along a circle. from, to: angles from the bottom of the circle, in radians. */
export function branch(ctx, cx, cy, r, side, fill, { from = 0.2, to = 2.5, leaf = 50 } = {}) {
    ctx.save()
    ctx.strokeStyle = ctx.fillStyle = fill
    ctx.lineWidth = leaf * 0.08
    ctx.lineCap = 'round'
    const point = (v) => Math.PI / 2 - side * v
    ctx.beginPath()
    ctx.arc(cx, cy, r, point(from), point(to), side > 0)
    ctx.stroke()
    const n = Math.round(((to - from) * r) / (leaf * 0.78))
    for (let i = 0; i <= n; i++) {
        const angle = point(from + ((to - from) * i) / n)
        const size = leaf * (1.05 - (0.4 * i) / n)
        for (const out of i === n ? [0] : [-1, 1]) {
            at(ctx, cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, () => {
                ctx.beginPath()
                ctx.moveTo(0, 0)
                ctx.bezierCurveTo(size * 0.34, -size * 0.3, size * 0.24, -size * 0.75, 0, -size)
                ctx.bezierCurveTo(-size * 0.24, -size * 0.75, -size * 0.34, -size * 0.3, 0, 0)
            }, angle + (side > 0 ? 0 : Math.PI) + out * 0.6 * side)
            ctx.fill()
        }
    }
    ctx.restore()
}

/** Paper confetti. keep(x, y): false where none may fall. */
export function confetti(ctx, y0, y1, n, colors, keep = () => true) {
    for (let i = 0; i < n; i++) {
        const x = rnd(i, 41) * W
        const y = y0 + rnd(i, 42) * (y1 - y0)
        if (!keep(x, y)) continue
        at(ctx, x, y, () => {
            ctx.fillStyle = colors[i % colors.length]
            ctx.globalAlpha = 0.65 + rnd(i, 44) * 0.35
            const s = 7 + rnd(i, 43) * 12
            if (i % 5) ctx.fillRect(-s / 2, -s * 0.28, s, s * 0.56)
            else circle(ctx, 0, 0, s * 0.36, ctx.fillStyle)
        }, rnd(i, 45) * 6)
    }
    ctx.globalAlpha = 1
}

/** A photo across the picture that fades at its top (soft0) and bottom (soft1). alpha: its strength. */
export function softPhoto(ctx, draw, y, h, soft0, soft1, alpha = 1) {
    const part = newCanvas()
    part.height = Math.round(h)
    const p = part.getContext('2d')
    p.imageSmoothingQuality = 'high'
    draw(p)
    p.globalCompositeOperation = 'destination-in'
    const g = p.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, soft0 ? 'rgba(0, 0, 0, 0)' : '#000')
    if (soft0) g.addColorStop(soft0 / h, '#000')
    if (soft1) g.addColorStop(1 - soft1 / h, '#000')
    g.addColorStop(1, soft1 ? 'rgba(0, 0, 0, 0)' : '#000')
    p.fillStyle = g
    p.fillRect(0, 0, W, h)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.drawImage(part, 0, y)
    ctx.restore()
}

/** Two satin bands along a wave, like the stole of a gown. y: height at the left; drop: change to the right. */
export function stole(ctx, y, drop, colors, H, fill) {
    const wave = (dy) => {
        ctx.beginPath()
        ctx.moveTo(0, H)
        ctx.lineTo(0, y + dy)
        ctx.bezierCurveTo(W * 0.3, y + dy - 90, W * 0.62, y + dy + drop + 90, W, y + dy + drop - 10)
        ctx.lineTo(W, H)
        ctx.closePath()
    }
    const satin = (color) => {
        const g = ctx.createLinearGradient(0, 0, W, 0)
        ;[0, 0.18, 0.4, 0.62, 0.85, 1].forEach((v, i) => g.addColorStop(v, color[i % color.length]))
        return g
    }
    shadowed(ctx, 'rgba(4, 10, 30, 0.45)', 26, -6, () => { wave(-46); ctx.fillStyle = satin(colors[0]); ctx.fill() })
    wave(-18)
    ctx.fillStyle = satin(colors[1])
    ctx.fill()
    wave(0)
    ctx.fillStyle = fill
    ctx.fill()
}
