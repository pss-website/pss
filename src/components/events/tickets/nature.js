// Nature: a real landscape on top, and a panel below whose edge follows the theme
// (waves for the sea, ridges for the mountains, clouds for the sky, ...).
import sunsetUrl from '@/assets/images/tickets/sunset.webp'
import mountainUrl from '@/assets/images/tickets/mountain.webp'
import skyUrl from '@/assets/images/tickets/sky.webp'
import summerUrl from '@/assets/images/tickets/summer.webp'
import winterUrl from '@/assets/images/tickets/winter.webp'
import seaUrl from '@/assets/images/tickets/sea.webp'
import riceUrl from '@/assets/images/tickets/rice.webp'
import harvestUrl from '@/assets/images/tickets/harvest.webp'
import { STUB_H, W, TextBlock, at, circle, infoList, logos, newCanvas, prepare, roundRect, setHeight, shadowed, stub } from './kit'

const M = 36
const L = M
const R = W - M

// ---------- edges: each draws its layers around the line y ----------

/** Fills from a line of points down to `bottom`. */
function land(ctx, height, y, bottom, fill, step = 6) {
    ctx.beginPath()
    ctx.moveTo(0, bottom)
    for (let x = 0; x <= W + step; x += step) ctx.lineTo(x, y - height(x))
    ctx.lineTo(W + step, bottom)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
}
const wave = (size, length, shift) => (x) => size * Math.sin((x + shift) / length)

/** Straight lines between [x, height] points: mountain ridges. */
const ridge = (points) => (x) => {
    const i = Math.max(1, points.findIndex((p) => p[0] >= x))
    const [x0, h0] = points[i - 1]
    const [x1, h1] = points[i]
    return h0 + ((h1 - h0) * (x - x0)) / (x1 - x0) + 5 * Math.sin(x / 11) + 3 * Math.sin(x / 4.3)
}

function firTree(ctx, x, y, h, green, snow) {
    ctx.fillStyle = '#4a3b35'
    ctx.fillRect(x - h * 0.03, y - h * 0.12, h * 0.06, h * 0.14)
    for (let i = 0; i < 4; i++) {
        const top = y - h + i * h * 0.19
        const w = h * (0.15 + i * 0.075)
        for (const [fill, part] of [[green, 1], [snow, 0.5]]) {
            ctx.beginPath()
            ctx.moveTo(x, top)
            ctx.lineTo(x + w * part, top + h * 0.33 * part)
            ctx.quadraticCurveTo(x, top + h * 0.26 * part, x - w * part, top + h * 0.33 * part)
            ctx.closePath()
            ctx.fillStyle = fill
            ctx.fill()
        }
    }
}

/** An ear of rice bending under its grains. side: 1 or -1. */
function riceEar(ctx, x, y, h, side, stalk, grain) {
    const tip = [x + side * h * 0.52, y - h * 0.7]
    const bend = [x + side * h * 0.06, y - h * 1.12]
    ctx.strokeStyle = stalk
    ctx.lineWidth = Math.max(2.5, h * 0.022)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(...bend, ...tip)
    ctx.stroke()
    ctx.fillStyle = grain
    for (let i = 0; i < 13; i++) {
        const t = 0.44 + i * 0.045
        const px = (1 - t) ** 2 * x + 2 * t * (1 - t) * bend[0] + t * t * tip[0]
        const py = (1 - t) ** 2 * y + 2 * t * (1 - t) * bend[1] + t * t * tip[1]
        const angle = Math.atan2(2 * (1 - t) * (bend[1] - y) + 2 * t * (tip[1] - bend[1]), 2 * (1 - t) * (bend[0] - x) + 2 * t * (tip[0] - bend[0]))
        for (const s of [-1, 1]) {
            at(ctx, px, py, () => {
                ctx.beginPath()
                ctx.ellipse(h * 0.045, s * h * 0.028, h * 0.05, h * 0.02, s * 0.5, 0, Math.PI * 2)
            }, angle)
            ctx.fill()
        }
    }
}

function riceLeaf(ctx, x, y, h, lean, fill) {
    ctx.beginPath()
    ctx.moveTo(x - h * 0.035, y)
    ctx.quadraticCurveTo(x + lean * h * 0.05, y - h * 0.7, x + lean * h * 0.5, y - h)
    ctx.quadraticCurveTo(x + lean * h * 0.2, y - h * 0.6, x + h * 0.035, y)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
}

export const EDGES = {
    // The light of the sun on calm water
    sunset(ctx, y, bottom, panel, rays = 8) {
        land(ctx, () => 0, y, bottom, panel)
        for (let i = 0; i < rays; i++) {
            const w = 420 - i * 44 + (i % 2) * 46
            roundRect(ctx, W / 2 - w / 2 + (i % 2 ? 24 : -16), y - 26 + i * 15, w, 6, 3)
            ctx.fillStyle = `rgba(255, 196, 128, ${0.85 - i * 0.1})`
            ctx.fill()
        }
    },
    mountain(ctx, y, bottom, panel) {
        land(ctx, ridge([[0, 60], [150, 128], [290, 66], [470, 150], [640, 70], [820, 138], [960, 84], [1090, 120]]), y, bottom, 'rgba(126, 168, 140, 0.75)')
        land(ctx, ridge([[0, 90], [120, 40], [330, 96], [520, 36], [720, 100], [900, 34], [1090, 84]]), y, bottom, '#3f7a58')
        land(ctx, ridge([[0, 10], [210, 46], [400, 6], [600, 50], [790, 8], [980, 44], [1090, 16]]), y, bottom, panel)
    },
    sky(ctx, y, bottom, panel) {
        const puffs = (dy, fill, list) => {
            ctx.fillStyle = fill
            for (const [x, r] of list) circle(ctx, x, y + dy, r, fill)
            ctx.fillRect(0, y + dy, W, bottom - y)
        }
        puffs(-18, 'rgba(255, 255, 255, 0.55)', [[0, 70], [70, 74], [190, 96], [340, 64], [520, 92], [690, 70], [850, 104], [1010, 78], [1080, 70]])
        puffs(14, panel, [[0, 60], [40, 66], [150, 60], [270, 84], [410, 58], [590, 78], [760, 88], [920, 62], [1040, 82], [1085, 66]])
    },
    // Foam running over the sand
    summer(ctx, y, bottom, panel) {
        const line = (x) => 26 * Math.sin(x / 150) + 12 * Math.sin(x / 47)
        land(ctx, (x) => line(x) + 58, y, bottom, 'rgba(255, 255, 255, 0.45)')
        land(ctx, (x) => line(x + 40) + 32, y, bottom, '#ffffff')
        land(ctx, (x) => line(x + 40), y, bottom, 'rgba(214, 178, 122, 0.8)')
        land(ctx, (x) => line(x + 40) - 12, y, bottom, panel)
    },
    winter(ctx, y, bottom, panel) {
        land(ctx, (x) => 58 + 34 * Math.sin(x / 190 + 1), y, bottom, '#c9ddf0')
        for (const [x, h] of [[84, 150], [160, 112], [228, 84], [842, 100], [912, 144], [1000, 190]]) firTree(ctx, x, y - 6, h, '#2f5a6e', '#ffffff')
        land(ctx, (x) => 14 + 22 * Math.sin(x / 150 + 3), y, bottom, panel)
    },
    sea(ctx, y, bottom, panel) {
        land(ctx, (x) => 62 + wave(20, 62, 0)(x), y, bottom, 'rgba(142, 225, 232, 0.8)')
        land(ctx, (x) => 34 + wave(20, 70, 160)(x), y, bottom, '#2ea7bd')
        land(ctx, (x) => 6 + wave(18, 66, 330)(x), y, bottom, '#ffffff')
        land(ctx, (x) => -2 + wave(18, 66, 330)(x), y, bottom, panel)
    },
    // Young rice along the dykes of the field
    rice(ctx, y, bottom, panel) {
        const field = (x) => 26 + 16 * Math.sin(x / 210)
        for (let x = -7, i = 0; x < W + 20; x += 17, i++) riceLeaf(ctx, x, y - field(x) + 12, 74 + ((i * 37) % 46), ((i * 7) % 5) / 2.5 - 0.8, i % 3 ? '#6dae33' : '#9ccf4d')
        land(ctx, field, y, bottom, '#c7e36d')
        land(ctx, (x) => 14 + 16 * Math.sin(x / 210), y, bottom, '#5c9a2e')
        land(ctx, (x) => -8 + 14 * Math.sin(x / 190 + 1), y, bottom, panel)
    },
    // Ripe ears of rice
    harvest(ctx, y, bottom, panel) {
        for (let x = 10, i = 0; x < W + 20; x += 26, i++) riceLeaf(ctx, x, y + 6, 84 + ((i * 31) % 40), ((i * 7) % 5) / 2.5 - 0.8, i % 2 ? '#a8772a' : '#c8963a')
        const ears = [[60, 150], [140, 120], [232, 146], [322, 112], [420, 134], [660, 134], [758, 112], [848, 146], [940, 120], [1020, 150]]
        for (const [x, h] of ears) riceEar(ctx, x, y + 8, h, x < W / 2 ? 1 : -1, '#9a6b1e', '#f3c451')
        land(ctx, (x) => 6 + 8 * Math.sin(x / 120), y, bottom, panel)
    },
}

function snow(ctx, bottom) {
    for (let i = 0; i < 90; i++) {
        const x = L + ((i * 397) % (R - L))
        const y = 250 + ((i * 613) % (bottom - 250))
        circle(ctx, x, y, 2 + (i % 4) * 1.5, `rgba(255, 255, 255, ${0.45 + (i % 5) * 0.1})`)
    }
}

// ---------- themes ----------
// photo; focus: which part of the photo stays when it is cut (0 = left or top, 1 = right or bottom);
// panel: colours from top to bottom; dark: light text on the panel; accent on the panel; ink of the QR code.

export const THEMES = {
    sunset: { photo: sunsetUrl, focus: [0.3, 1], panel: ['#6b2350', '#2c1238'], dark: true, accent: '#ffb27a', label: '#ff9a5c', ink: '#33133d', shade: '58, 14, 48' },
    mountain: { photo: mountainUrl, focus: [0.5, 0.5], panel: ['#1d4a38', '#0f2b22'], dark: true, accent: '#a9dba0', label: '#cdeaa8', ink: '#10301f', shade: '9, 38, 30' },
    sky: { photo: skyUrl, focus: [0.4, 0.5], panel: ['#ffffff', '#d9efff'], accent: '#1c7ed0', label: '#ffffff', ink: '#0e3c68', shade: '8, 58, 110' },
    summer: { photo: summerUrl, focus: [0.5, 0], panel: ['#fff3dc', '#ffe3b3'], accent: '#e2572f', label: '#ffd54a', ink: '#5b2c12', shade: '6, 66, 74' },
    winter: { photo: winterUrl, focus: [0.5, 0.4], panel: ['#ffffff', '#dceaf7'], accent: '#3c78ad', label: '#e6f3ff', ink: '#16324f', shade: '18, 40, 70', over: snow },
    sea: { photo: seaUrl, focus: [0.6, 0.5], panel: ['#0c6680', '#063247'], dark: true, accent: '#7fe3e8', label: '#a8f0ee', ink: '#07364a', shade: '3, 40, 70' },
    rice: { photo: riceUrl, focus: [0.5, 0.6], panel: ['#fbfdf0', '#e4f1c4'], accent: '#4c8a1f', label: '#e4f58a', ink: '#234a12', shade: '18, 56, 20' },
    harvest: { photo: harvestUrl, focus: [0.5, 1], panel: ['#fff8e6', '#f7e0a8'], accent: '#a5680c', label: '#ffd766', ink: '#4f2f0a', shade: '70, 40, 6' },
}

/** Draws a photo so that it fills the box; focus chooses which part stays. */
export function cover(ctx, img, x, y, w, h, [fx, fy]) {
    const scale = Math.max(w / img.width, h / img.height)
    const sw = w / scale
    const sh = h / scale
    ctx.drawImage(img, (img.width - sw) * fx, (img.height - sh) * fy, sw, sh, x, y, w, h)
}

async function draw(theme, code, t) {
    const th = THEMES[theme]
    const a = await prepare(code, t, { ink: th.ink, pictures: { photo: th.photo } })
    const ctx = newCanvas().getContext('2d')
    const title = new TextBlock(ctx, 850).add(t.title, { size: [92, 76, 64, 54], weight: 700, font: a.body, color: '#ffffff', lines: 5, lineH: /[\u1780-\u17ff]/.test(t.title) ? 1.5 : 1.12 })
    const text = th.dark ? '#ffffff' : th.ink
    const info = infoList(ctx, [
        { icon: 'user', text: t.name, weight: 700, size: [44, 36] },
        { icon: 'calendar', text: t.date },
        { icon: 'pin', text: t.place },
    ], { width: R - L - 128, font: a.body, color: text, iconColor: th.dark ? th.ink : '#ffffff', iconBg: th.accent, radius: 34 })
    const lift = { winter: 150, harvest: 140, mountain: 90, rice: 80 }[theme] || 40 // room for trees, ridges and ears
    const edge = Math.max(850, 470 + title.height + lift) // where the landscape meets the panel
    const infoY = edge + 58
    const tear = infoY + Math.max(info.height, 160) + 54
    const cardY = tear + 46
    const H = cardY + STUB_H + 76 + 44 + M
    setHeight(ctx, H)

    ctx.fillStyle = th.dark ? '#e9edf2' : '#dfe6ee'
    ctx.fillRect(0, 0, W, H)
    const shape = () => roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 56)
    shadowed(ctx, `rgba(${th.shade}, 0.4)`, 34, 12, () => {
        shape()
        ctx.fillStyle = th.panel[1]
        ctx.fill()
    })
    ctx.save()
    shape()
    ctx.clip()
    if (a.photo) cover(ctx, a.photo, L, M, R - L, edge - M + 30, th.focus)
    const top = edge - 110 - title.height
    const shade = ctx.createLinearGradient(0, top - 240, 0, edge)
    shade.addColorStop(0, `rgba(${th.shade}, 0)`)
    shade.addColorStop(0.5, `rgba(${th.shade}, 0.55)`)
    shade.addColorStop(1, `rgba(${th.shade}, 0.72)`)
    ctx.fillStyle = shade
    ctx.fillRect(L, top - 240, R - L, edge - top + 270)
    th.over?.(ctx, edge)
    const panel = ctx.createLinearGradient(0, edge, 0, H)
    panel.addColorStop(0, th.panel[0])
    panel.addColorStop(1, th.panel[1])
    EDGES[theme](ctx, edge, H, panel)
    ctx.restore()

    // Logos on a white plate
    shadowed(ctx, `rgba(${th.shade}, 0.35)`, 24, 8, () => {
        roundRect(ctx, 116, 80, W - 232, 148, 74)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)'
        ctx.fill()
    })
    logos(ctx, a, W / 2, 98, { ink: '#0f172a' })

    // Label and title on the landscape
    ctx.font = `700 27px ${a.body}`
    const label = t.label.toUpperCase()
    const labelW = ctx.measureText(label).width + 56
    const labelY = edge - 128 - lift - title.height
    roundRect(ctx, 100, labelY, labelW, 58, 29)
    ctx.fillStyle = t.waitlist ? '#ff8a3c' : th.label
    ctx.fill()
    ctx.fillStyle = t.waitlist ? '#3d1600' : th.ink
    ctx.fillText(label, 128, labelY + 39)
    shadowed(ctx, `rgba(${th.shade}, 0.85)`, 18, 3, () => title.draw(100, labelY + 74))

    info.draw(100, infoY)

    // Tear line
    ctx.strokeStyle = th.accent
    ctx.globalAlpha = 0.6
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.setLineDash([4, 16])
    ctx.beginPath()
    ctx.moveTo(L + 60, tear)
    ctx.lineTo(R - 60, tear)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.globalAlpha = 1
    for (const x of [L - 2, R + 2]) circle(ctx, x, tear, 32, th.dark ? '#e9edf2' : '#dfe6ee')

    // QR code on white
    shadowed(ctx, `rgba(${th.shade}, 0.22)`, 24, 8, () => {
        roundRect(ctx, 100, cardY, W - 200, STUB_H + 76, 44)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
    })
    stub(ctx, a, code, t, cardY + 40, { ink: th.ink, soft: '#5a6675', accent: th.dark ? th.ink : th.accent })
    return ctx.canvas
}

/** nature(theme) gives the drawing function of one theme. */
export const nature = (theme) => (code, t) => draw(theme, code, t)
