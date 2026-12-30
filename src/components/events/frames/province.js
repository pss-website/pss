// Photo frames of the provinces, in the same three styles as the tickets: poster, postcard, window.
// The list is in ../tickets/provinces.js. Nothing covers the middle, where the face is.
import { W, circle, newCanvas, prepare, setHeight, shadowed } from '../tickets/kit'
import { seal, stamp } from '../tickets/emblems'
import { cover } from '../tickets/nature'
import { flowerWall, goldFill, lotusBand, templeBox } from '../tickets/ornaments'
import { credit, photoOf, placeName, rgba } from '../tickets/province'
import { PROVINCES } from '../tickets/provinces'
import { brief, logoCard, logoRow } from './art'

const CX = W / 2

/** The province's photo as wide as the frame, coming in slowly from `top`. The part of the photo
 *  at `at` (0 = its top, 1 = its bottom) is shown at the height y. */
function scene(ctx, img, top, y, H, at) {
    if (!img) return
    const h = W * (img.height / img.width)
    const part = newCanvas()
    part.height = Math.round(H - top)
    const p = part.getContext('2d')
    p.imageSmoothingQuality = 'high'
    p.drawImage(img, 0, Math.min(0, y - top - h * at), W, h)
    p.globalCompositeOperation = 'destination-in'
    const soft = p.createLinearGradient(0, 0, 0, 150)
    for (let i = 0; i <= 8; i++) soft.addColorStop(i / 8, `rgba(0, 0, 0, ${(i / 8) ** 2 * (3 - i / 4)})`)
    p.fillStyle = soft
    p.fillRect(0, 0, W, part.height)
    ctx.drawImage(part, 0, top)
}

function darken(ctx, y0, y1, H, color, to = 0.97) {
    const g = ctx.createLinearGradient(0, y0, 0, y1)
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, rgba(color, to * (i / 8) ** 2 * (3 - i / 4)))
    ctx.fillStyle = g
    ctx.fillRect(0, y0, W, H - y0)
}

const LAYOUTS = {
    // The landscape comes up in front of the person; name and event on its foot
    poster(ctx, a, p, t, H) {
        const [deep, main, light] = p.colors
        const text = brief(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.92)', accent: light, accentInk: deep, width: 640, sizes: [56, 50, 44, 38] })
        const words = H - text.height - 54
        const name = words - 152
        const top = name - 190
        scene(ctx, a.photo, top, name - 40, H, p.scene ?? 0.5)
        darken(ctx, name - 90, words + 60, H, deep)
        shadowed(ctx, rgba(deep, 0.8), 18, 3, () => placeName(ctx, a, p, 62, name - 6, { color: '#ffffff', align: 'left', size: 72 }))
        text.draw(62, words)
        logoCard(ctx, a, W - 54 - 268, H - 54 - 218, { ink: deep, rule: light })
        const sy = H - 54 - 218 - 84
        shadowed(ctx, rgba(deep, 0.6), 18, 6, () => circle(ctx, W - 188, sy, 66, '#ffffff'))
        seal(ctx, p.emblem, W - 188, sy, 66, { fill: '#ffffff', ink: main, ring: light })
        credit(ctx, a, p, W - 54, H - 20, 'rgba(255, 255, 255, 0.7)')
        // A line of the province's colour along the edge
        ctx.strokeStyle = light
        ctx.lineWidth = 12
        ctx.strokeRect(6, 6, W - 12, H - 12)
        return [0, top + 110]
    },

    // The person is the picture of the postcard; a small photo of the province is pinned to it
    postcard(ctx, a, p, t, H) {
        const [deep, main, light] = p.colors
        const paper = '#fffaf0'
        const text = brief(ctx, a, t, { color: deep, soft: rgba(deep, 0.85), accent: main, accentInk: '#ffffff', width: 590, sizes: [52, 46, 40, 36], pillAt: H < 1200 && [W - 74, 118] })
        const EDGE = 40
        const foot = H - EDGE - 20 - 76
        const words = foot - text.height - 24
        const top = words - 160
        ctx.fillStyle = paper
        ctx.fillRect(0, top, W, H - top)
        // Striped edge
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 0, W, H)
        ctx.rect(24, 24, W - 48, H - 48)
        ctx.clip('evenodd')
        ctx.fillStyle = paper
        ctx.fillRect(0, 0, W, H)
        for (let i = 0, x = -H; x < W + 40; i++, x += 54) {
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
        ctx.strokeStyle = paper
        ctx.lineWidth = 16
        ctx.strokeRect(32, 32, W - 64, H - 64)
        ctx.fillStyle = light
        ctx.fillRect(EDGE, top, W - 2 * EDGE, 7)
        placeName(ctx, a, p, 74, top + 14, { color: main, soft: deep, align: 'left', size: 64 })
        text.draw(74, words)
        logoRow(ctx, a, 74 + 246, foot, 0.65, { ink: deep })
        // The photo of the province
        ctx.save()
        ctx.translate(W - 236, H - 268)
        ctx.rotate(0.045)
        shadowed(ctx, rgba(deep, 0.45), 24, 9, () => { ctx.fillStyle = '#ffffff'; ctx.fillRect(-172, -158, 344, 316) })
        if (a.photo) cover(ctx, a.photo, -156, -142, 312, 236, p.small || [0.5, 0.5])
        ctx.fillStyle = main
        ctx.textAlign = 'center'
        ctx.font = `700 25px "Ticket Cinzel", ${a.body}`
        ctx.fillText(p.name.toUpperCase(), 0, 126, 300)
        ctx.restore()
        credit(ctx, a, p, W - 60, H - 52, rgba(deep, 0.7), 'right', 330)
        // Stamp and postmark
        ctx.save()
        ctx.translate(W - 152, 176)
        ctx.rotate(0.07)
        shadowed(ctx, rgba(deep, 0.45), 16, 6, () => { ctx.fillStyle = '#ffffff'; ctx.fillRect(-78, -96, 156, 192) })
        stamp(ctx, p.emblem, { w: 170, h: 207, fill: main, ink: '#ffffff', font: a.body })
        ctx.restore()
        ctx.save()
        ctx.translate(W - 206, 312)
        ctx.rotate(-0.16)
        ctx.strokeStyle = ctx.fillStyle = '#ffffff'
        ctx.shadowColor = rgba(deep, 0.95)
        ctx.shadowBlur = 8
        ctx.lineWidth = 3.5
        for (const r of [56, 38]) { circle(ctx, 0, 0, r); ctx.stroke() }
        ctx.textAlign = 'center'
        ctx.font = `700 23px ${a.body}`
        ctx.fillText('PSS', 0, 8)
        for (let i = 0; i < 3; i++) {
            ctx.beginPath()
            ctx.moveTo(60, -18 + i * 18)
            ctx.bezierCurveTo(78, -30 + i * 18, 88, -6 + i * 18, 104, -18 + i * 18)
            ctx.bezierCurveTo(118, -30 + i * 18, 126, -6 + i * 18, 140, -18 + i * 18)
            ctx.stroke()
        }
        ctx.restore()
        return [0, top + 4]
    },

    // The person stands under a carved arch; the landmark is in a small golden arch of its own
    window(ctx, a, p, t, H) {
        const [deep, main, light] = p.colors
        const X = 392 // where the words start, beside the small arch
        const text = brief(ctx, a, t, { color: '#ffffff', soft: '#fdf0d2', accent: '#ecc877', accentInk: deep, font: a.display, width: W - X - 50, sizes: [52, 46, 40, 36], pillAt: H < 1200 && [W - 54, 118] })
        const plate = H - 46 - 92
        const words = plate - text.height - 22
        const name = words - 150
        const line = name - 34 // the sill
        const side = Math.min(470, line) // where the arch becomes straight
        const gold = goldFill(ctx, 0, 0, W, H)
        const wall = (y0, y1) => {
            const g = ctx.createLinearGradient(0, y0, 0, y1)
            g.addColorStop(0, main)
            g.addColorStop(1, deep)
            return g
        }
        ctx.fillStyle = wall(line, H)
        ctx.fillRect(0, line, W, H - line)
        flowerWall(ctx, 0, line, W, H - line, 72, 'rgba(236, 200, 119, 0.13)')
        // The corners of the arch; its point is above the frame, so the head has all the room
        for (const s of [-1, 1]) {
            const arch = (grow) => {
                ctx.moveTo(CX + s * (CX - 34 + grow), side)
                ctx.bezierCurveTo(CX + s * (CX - 34 + grow), 250, CX + s * (CX - 100 + grow), 130, CX + s * (250 + grow), 26 - grow * 0.6)
                ctx.lineTo(CX + s * (180 + grow), -14 - grow * 0.6)
            }
            ctx.save()
            ctx.beginPath()
            arch(0)
            ctx.lineTo(CX + s * CX, -14)
            ctx.lineTo(CX + s * CX, side)
            ctx.closePath()
            ctx.fillStyle = wall(0, 620)
            ctx.fill()
            ctx.clip()
            flowerWall(ctx, s < 0 ? 0 : CX, 0, CX, side, 72, 'rgba(236, 200, 119, 0.3)')
            ctx.restore()
            ctx.fillStyle = wall(0, 620)
            ctx.fillRect(s < 0 ? 0 : W - 34, side - 2, 34, line - side + 6)
            ctx.strokeStyle = gold
            for (const [grow, width] of [[0, 9], [17, 3]]) {
                ctx.beginPath()
                arch(grow)
                ctx.lineWidth = width
                ctx.stroke()
                ctx.beginPath()
                ctx.moveTo(CX + s * (CX - 34 + grow), side - 2)
                ctx.lineTo(CX + s * (CX - 34 + grow), line)
                ctx.stroke()
            }
            shadowed(ctx, 'rgba(0, 0, 0, 0.4)', 14, 4, () => circle(ctx, CX + s * (CX - 86), 84, 52, deep))
            seal(ctx, p.emblem, CX + s * (CX - 86), 84, 52, { fill: deep, ink: light, ring: '#ecc877' })
        }
        lotusBand(ctx, 0, line - 2, W, 30, gold)
        placeName(ctx, a, p, X, name - 12, { color: goldFill(ctx, X, 0, X + 420, 0), soft: '#fdf6e3', align: 'left', size: 66 })
        text.draw(X, words)
        templeBox(ctx, X, plate, 560, 92, 9)
        ctx.fillStyle = '#fdf6e3'
        ctx.fill()
        ctx.strokeStyle = gold
        ctx.lineWidth = 4
        ctx.stroke()
        logoRow(ctx, a, X + 280, plate + 11, 0.64, { ink: deep, rule: '#d9ab55' })
        // The landmark, its arch standing in front of the sill
        const niche = (grow) => {
            const [l, r, y0, y1] = [50 - grow, 350 + grow, line - 64 - grow, H - 46 + grow]
            ctx.beginPath()
            ctx.moveTo(l, y1)
            ctx.lineTo(l, y0 + 190)
            ctx.bezierCurveTo(l, y0 + 90, l + 50, y0 + 60, 200, y0)
            ctx.bezierCurveTo(r - 50, y0 + 60, r, y0 + 90, r, y0 + 190)
            ctx.lineTo(r, y1)
            ctx.closePath()
        }
        niche(16)
        shadowed(ctx, 'rgba(0, 0, 0, 0.5)', 26, 8, () => { ctx.fillStyle = deep; ctx.fill() })
        ctx.strokeStyle = gold
        ctx.lineWidth = 4
        ctx.stroke()
        ctx.save()
        niche(0)
        ctx.clip()
        if (a.photo) cover(ctx, a.photo, 50, line - 64, 300, H - 46 - line + 64, p.small || [0.5, 0.5])
        ctx.restore()
        niche(0)
        ctx.strokeStyle = gold
        ctx.lineWidth = 8
        ctx.stroke()
        credit(ctx, a, p, W - 22, H - 14, 'rgba(255, 255, 255, 0.65)', 'right', 300)
        return [0, line + 4]
    },
}

/** Draws the frame of a province. Returns { canvas, hole }, like paint in art.js. */
export async function paintProvince(id, H, t) {
    const p = PROVINCES.find((x) => x.id === id)
    const a = await prepare('', { ...t, province: p.kh }, { pictures: { photo: photoOf(id) } })
    const ctx = newCanvas().getContext('2d')
    setHeight(ctx, H)
    const [top, bottom] = LAYOUTS[p.layout](ctx, a, p, t, H)
    return { canvas: ctx.canvas, hole: { x: 0, y: top, w: W, h: Math.min(H, Math.round(bottom)) - top } }
}
