// Provinces: a photo of the province in a travel poster, a postcard or a temple window,
// with its name in Khmer and in Latin letters, its own colours and what it is known for.
import { STUB_H, W, TextBlock, circle, infoList, logos, newCanvas, prepare, roundRect, setHeight, shadowed, stub } from './kit'
import { seal, stamp } from './emblems'
import { cover } from './nature'
import { flowerWall, goldFill, lotusBand, templeBox } from './ornaments'
import { PROVINCES } from './provinces'

const photos = import.meta.glob('@/assets/images/provinces/*.webp', { eager: true, query: '?url', import: 'default' })
export const photoOf = (id) => Object.entries(photos).find(([file]) => file.endsWith(`/${id}.webp`))?.[1]

const CX = W / 2
const lineH = (t) => (/[\u1780-\u17ff]/.test(t.title) ? 1.5 : 1.12)
const rowsOf = (t) => [
    { icon: 'user', text: t.name, weight: 700, size: [44, 36] },
    { icon: 'calendar', text: t.date },
    { icon: 'pin', text: t.place },
]
export const rgba = (hex, alpha) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${alpha})`

function fade(ctx, y0, y1, color, from, to) {
    const g = ctx.createLinearGradient(0, y0, 0, y1)
    for (let i = 0; i <= 8; i++) {
        const t = i / 8
        g.addColorStop(t, rgba(color, from + (to - from) * t * t * (3 - 2 * t)))
    }
    ctx.fillStyle = g
    ctx.fillRect(0, y0, W, y1 - y0)
}

/** Writes with the same space between all Latin letters, centred on x or from x. */
function spaced(ctx, text, x, y, gap, align = 'center') {
    const widths = [...text].map((c) => ctx.measureText(c).width + gap)
    let at = align === 'center' ? x - (widths.reduce((a, b) => a + b, 0) - gap) / 2 : x
    ctx.save()
    ctx.textAlign = 'left'
    ;[...text].forEach((c, i) => { ctx.fillText(c, at, y); at += widths[i] })
    ctx.restore()
}

/** The name of the province: Khmer, then Latin letters below. size: height of the Khmer letters. */
export function placeName(ctx, a, p, x, y, { color, soft = color, align = 'center', size = 104 }) {
    ctx.save()
    ctx.textAlign = align
    ctx.fillStyle = color
    ctx.font = `700 ${size}px "Ticket Moul", ${a.body}`
    ctx.fillText(p.kh, x, y + size * 1.02, 860)
    ctx.fillStyle = soft
    ctx.font = `700 ${Math.round(size * 0.4)}px "Ticket Cinzel", ${a.body}`
    spaced(ctx, p.name.toUpperCase(), x, y + size * 1.88, 8, align)
    ctx.restore()
}

export function pill(ctx, a, t, x, y, { fill, ink, middle }) {
    const label = t.label.toUpperCase()
    ctx.font = `700 27px ${a.body}`
    const w = ctx.measureText(label).width + 56
    const left = middle ? x - w / 2 : x
    roundRect(ctx, left, y, w, 58, 29)
    ctx.fillStyle = t.waitlist ? '#ff8a3c' : fill
    ctx.fill()
    ctx.fillStyle = t.waitlist ? '#3d1600' : ink
    ctx.fillText(label, left + 28, y + 39)
}

export function tearLine(ctx, y, x0, x1, color, page) {
    ctx.save()
    ctx.strokeStyle = color
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.setLineDash([4, 16])
    ctx.beginPath()
    ctx.moveTo(x0 + 56, y)
    ctx.lineTo(x1 - 56, y)
    ctx.stroke()
    ctx.beginPath()
    ctx.rect(x0, y - 40, x1 - x0, 80)
    ctx.clip()
    for (const x of [x0, x1]) circle(ctx, x, y, 30, page)
    ctx.restore()
}

/** The photographer's name, where the licence of the photo asks for it. */
export function credit(ctx, a, p, x, y, color, align = 'right', width = 700) {
    if (!p.credit) return
    ctx.save()
    ctx.textAlign = align
    ctx.font = `500 17px ${a.body}`
    ctx.fillStyle = color
    ctx.fillText(`Photo: ${p.credit}`, x, y, width)
    ctx.restore()
}

const LAYOUTS = {
    // The photo from edge to edge, the name in the sky, the seal of the province where it meets the panel
    poster(ctx, a, p, code, t) {
        const M = 36
        const [deep, main, light] = p.colors
        const EDGE = 780
        const title = new TextBlock(ctx, 860).add(t.title, { size: [80, 68, 58, 50], weight: 700, font: a.body, color: '#ffffff', lines: 5, lineH: lineH(t) })
        const info = infoList(ctx, rowsOf(t), { width: 860, font: a.body, color: '#ffffff', iconColor: deep, iconBg: light, radius: 34 })
        const titleY = EDGE + 124
        const infoY = titleY + title.height + 36
        const tear = infoY + info.height + 54
        const card = tear + 46
        const foot = card + STUB_H + 76 + 36
        const H = foot + 160 + M
        setHeight(ctx, H)
        const page = '#e9edf0'
        ctx.fillStyle = page
        ctx.fillRect(0, 0, W, H)
        const outline = () => roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 56)
        shadowed(ctx, rgba(deep, 0.4), 34, 12, () => { outline(); ctx.fillStyle = deep; ctx.fill() })
        ctx.save()
        outline()
        ctx.clip()
        if (a.photo) cover(ctx, a.photo, M, M, W - 2 * M, EDGE + 60 - M, p.focus || [0.5, 0.5])
        fade(ctx, M, M + 440, deep, 0.85, 0)
        fade(ctx, EDGE - 180, EDGE + 60, deep, 0, 0.55)
        // The panel begins with a long wave in three colours
        const hill = (dy, fill) => {
            ctx.beginPath()
            ctx.moveTo(0, H)
            ctx.lineTo(0, EDGE + dy + 34)
            ctx.bezierCurveTo(300, EDGE + dy - 74, 620, EDGE + dy + 96, W, EDGE + dy - 34)
            ctx.lineTo(W, H)
            ctx.closePath()
            ctx.fillStyle = fill
            ctx.fill()
        }
        const panel = ctx.createLinearGradient(0, EDGE, 0, H)
        panel.addColorStop(0, main)
        panel.addColorStop(1, deep)
        hill(-26, rgba(light, 0.55))
        hill(-12, light)
        hill(2, panel)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(M, foot, W - 2 * M, 200)
        ctx.fillStyle = light
        ctx.fillRect(M, foot, W - 2 * M, 7)
        ctx.restore()
        shadowed(ctx, rgba(deep, 0.75), 24, 4, () => placeName(ctx, a, p, CX, 92, { color: '#ffffff', size: 116 }))
        credit(ctx, a, p, 104, EDGE - 64, 'rgba(255, 255, 255, 0.85)', 'left')
        shadowed(ctx, rgba(deep, 0.5), 22, 8, () => circle(ctx, W - 196, EDGE - 12, 104, '#ffffff'))
        seal(ctx, p.emblem, W - 196, EDGE - 12, 104, { fill: '#ffffff', ink: main, ring: light })
        pill(ctx, a, t, 104, EDGE + 58, { fill: light, ink: deep })
        title.draw(104, titleY)
        info.draw(104, infoY)
        tearLine(ctx, tear, M, W - M, rgba(light, 0.75), page)
        roundRect(ctx, 100, card, W - 200, STUB_H + 76, 44)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        stub(ctx, a, code, t, card + 40, { ink: deep, soft: '#5a6675', accent: main })
        logos(ctx, a, CX, foot + 28, { ink: deep })
    },

    // A card sent from the province: striped edge, photo with a white border, stamp and postmark
    postcard(ctx, a, p, code, t) {
        const M = 34
        const [deep, main, light] = p.colors
        const paper = '#fffaf0'
        const title = new TextBlock(ctx, 840).add(t.title, { size: [78, 66, 56, 48], weight: 700, font: a.body, color: deep, lines: 5, lineH: lineH(t) })
        const info = infoList(ctx, rowsOf(t), { width: 840, font: a.body, color: deep, iconColor: '#ffffff', iconBg: main, radius: 16 })
        const nameY = 812
        const pillY = nameY + 238
        const titleY = pillY + 76
        const infoY = titleY + title.height + 34
        const tear = infoY + info.height + 54
        const card = tear + 40
        const foot = card + STUB_H + 50
        const H = foot + 132 + 50 + M
        setHeight(ctx, H)
        ctx.fillStyle = deep
        ctx.fillRect(0, 0, W, H)
        // Airmail stripes
        ctx.save()
        roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 34)
        ctx.fillStyle = paper
        ctx.fill()
        ctx.clip()
        for (let i = -4, x = -H; x < W + 40; i++, x += 54) {
            ctx.beginPath()
            ctx.moveTo(x, H)
            ctx.lineTo(x + 32, H)
            ctx.lineTo(x + 32 + H, 0)
            ctx.lineTo(x + H, 0)
            ctx.closePath()
            ctx.fillStyle = i % 2 ? main : light
            ctx.fill()
        }
        ctx.restore()
        roundRect(ctx, M + 22, M + 22, W - 2 * M - 44, H - 2 * M - 44, 20)
        ctx.fillStyle = paper
        ctx.fill()
        logos(ctx, a, CX, 82, { ink: deep })
        // The photo
        ctx.save()
        ctx.translate(CX, 500)
        ctx.rotate(-0.018)
        shadowed(ctx, rgba(deep, 0.42), 28, 12, () => { ctx.fillStyle = '#ffffff'; ctx.fillRect(-442, -276, 884, 552) })
        if (a.photo) cover(ctx, a.photo, -420, -254, 840, 508, p.focus || [0.5, 0.5])
        credit(ctx, a, p, 404, 240, 'rgba(255, 255, 255, 0.9)')
        ctx.restore()
        ctx.save()
        ctx.translate(W - 184, 352)
        ctx.rotate(0.07)
        shadowed(ctx, rgba(deep, 0.35), 14, 5, () => { ctx.fillStyle = '#ffffff'; ctx.fillRect(-90, -110, 180, 220) })
        stamp(ctx, p.emblem, { w: 196, h: 236, fill: main, ink: '#ffffff', font: a.body })
        ctx.restore()
        // Postmark
        ctx.save()
        ctx.translate(W - 350, 330)
        ctx.rotate(-0.2)
        ctx.strokeStyle = ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
        ctx.shadowColor = rgba(deep, 0.9)
        ctx.shadowBlur = 10
        ctx.lineWidth = 4
        for (const r of [70, 48]) { circle(ctx, 0, 0, r); ctx.stroke() }
        ctx.textAlign = 'center'
        ctx.font = `700 29px ${a.body}`
        ctx.fillText('PSS', 0, 11)
        for (let i = 0; i < 4; i++) {
            ctx.beginPath()
            ctx.moveTo(-74, -30 + i * 20)
            for (let k = 0; k < 3; k++) ctx.bezierCurveTo(-94 - k * 40, -42 + i * 20, -102 - k * 40, -18 + i * 20, -114 - k * 40, -30 + i * 20)
            ctx.stroke()
        }
        ctx.restore()
        placeName(ctx, a, p, 120, nameY, { color: main, soft: deep, align: 'left', size: 100 })
        ctx.fillStyle = light
        ctx.fillRect(120, nameY + 212, 840, 4)
        pill(ctx, a, t, 120, pillY, { fill: deep, ink: '#ffffff' })
        title.draw(120, titleY)
        info.draw(120, infoY)
        ctx.save()
        ctx.strokeStyle = rgba(main, 0.6)
        ctx.lineWidth = 4
        ctx.setLineDash([18, 14])
        ctx.beginPath()
        ctx.moveTo(100, tear)
        ctx.lineTo(W - 100, tear)
        ctx.stroke()
        ctx.restore()
        roundRect(ctx, 100, card - 6, W - 200, STUB_H + 40, 20)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        stub(ctx, a, code, t, card + 14, { ink: deep, soft: '#6a6458', accent: main })
        // The foot: the seal's colours in a band
        ctx.fillStyle = main
        roundRect(ctx, 100, foot + 24, W - 200, 104, 52)
        ctx.fill()
        for (const x of [170, W - 170]) seal(ctx, p.emblem, x, foot + 76, 44, { fill: main, ink: '#ffffff', ring: main })
        ctx.save()
        ctx.fillStyle = '#ffffff'
        ctx.font = `700 34px "Ticket Cinzel", ${a.body}`
        spaced(ctx, p.name.toUpperCase(), CX, foot + 88, 7)
        ctx.restore()
    },

    // The photo behind a carved arch, gold on a deep colour
    window(ctx, a, p, code, t) {
        const M = 36
        const [deep, main, light] = p.colors
        const night = p.night || '#0d0f14'
        const title = new TextBlock(ctx, 820).add(t.title, { size: [74, 62, 54, 48], weight: 700, font: a.display, color: '#fdf6e3', lines: 5, lineH: lineH(t) })
        const info = infoList(ctx, rowsOf(t), { width: 820, font: a.body, color: '#fdf6e3', iconColor: deep, iconBg: '#ecc877', radius: 34 })
        const FOOT = 850 // the sill of the window
        const pillY = FOOT + 288
        const titleY = pillY + 80
        const infoY = titleY + title.height + 38
        const tear = infoY + info.height + 56
        const card = tear + 58
        const H = card + STUB_H + 70 + 176 + M
        setHeight(ctx, H)
        ctx.fillStyle = night
        ctx.fillRect(0, 0, W, H)
        const gold = goldFill(ctx, M, M, W - M, H - M)
        const outer = (inset, step) => templeBox(ctx, M + inset, M + inset, W - 2 * (M + inset), H - 2 * (M + inset), step)
        ctx.save()
        outer(0, 26)
        ctx.clip()
        const back = ctx.createLinearGradient(0, 0, 0, H)
        back.addColorStop(0, main)
        back.addColorStop(1, deep)
        ctx.fillStyle = back
        ctx.fillRect(0, 0, W, H)
        flowerWall(ctx, M, M, W - 2 * M, H - 2 * M, 72, 'rgba(236, 200, 119, 0.13)')
        ctx.restore()
        for (const [inset, step, width] of [[4, 26, 7], [18, 24, 2]]) {
            outer(inset, step)
            ctx.strokeStyle = gold
            ctx.lineWidth = width
            ctx.stroke()
        }
        const arch = (grow) => {
            const hw = 416 + grow
            const top = 92 - grow * 1.3
            const foot = FOOT + grow
            ctx.beginPath()
            ctx.moveTo(CX - hw, foot)
            ctx.lineTo(CX - hw, top + 330)
            ctx.bezierCurveTo(CX - hw, top + 150, CX - 150, top + 150, CX, top)
            ctx.bezierCurveTo(CX + 150, top + 150, CX + hw, top + 150, CX + hw, top + 330)
            ctx.lineTo(CX + hw, foot)
            ctx.closePath()
        }
        ctx.save()
        arch(0)
        ctx.clip()
        if (a.photo) cover(ctx, a.photo, CX - 418, 90, 836, FOOT - 88, p.focus || [0.5, 0.5])
        fade(ctx, FOOT - 200, FOOT, deep, 0, 0.6)
        credit(ctx, a, p, CX + 392, FOOT - 22, 'rgba(255, 255, 255, 0.85)', 'right', 290)
        ctx.restore()
        ctx.strokeStyle = gold
        for (const [grow, width] of [[5, 10], [22, 3]]) {
            arch(grow)
            ctx.lineWidth = width
            ctx.stroke()
        }
        lotusBand(ctx, 90, FOOT + 46, W - 180, 34, gold)
        shadowed(ctx, 'rgba(0, 0, 0, 0.5)', 18, 5, () => circle(ctx, CX, FOOT + 8, 78, deep))
        seal(ctx, p.emblem, CX, FOOT + 8, 78, { fill: deep, ink: light, ring: '#ecc877' })
        placeName(ctx, a, p, CX, FOOT + 98, { color: goldFill(ctx, CX - 340, 0, CX + 340, 0), soft: '#fdf6e3', size: 84 })
        pill(ctx, a, t, CX, pillY, { fill: '#ecc877', ink: deep, middle: true })
        title.draw(CX, titleY, { align: 'center' })
        info.draw(130, infoY)
        for (const x of [M, W - M]) circle(ctx, x, tear, 32, night)
        for (let x = M + 58; x <= W - M - 58; x += 18.05) circle(ctx, x, tear, 3.5, gold)
        templeBox(ctx, 116, card - 14, W - 232, STUB_H + 58, 12)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.strokeStyle = gold
        ctx.lineWidth = 6
        ctx.stroke()
        stub(ctx, a, code, t, card + 14, { ink: deep, soft: '#665f55', accent: main })
        templeBox(ctx, 116, card + STUB_H + 70, W - 232, 140, 12)
        ctx.fillStyle = '#fdf6e3'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.stroke()
        logos(ctx, a, CX, card + STUB_H + 84, { ink: deep, rule: '#d9ab55' })
    },
}

/** province(id) gives the drawing function of one province. */
export const province = (id) => async (code, t) => {
    const p = PROVINCES.find((x) => x.id === id)
    const a = await prepare(code, t, { ink: p.colors[0], pictures: { photo: photoOf(id) } })
    const ctx = newCanvas().getContext('2d')
    LAYOUTS[p.layout](ctx, a, p, code, t)
    return ctx.canvas
}
