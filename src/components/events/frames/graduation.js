// Photo frames for graduations, matching the tickets in ../tickets/graduation.js.
// The middle stays free for the face: caps, laurels and garlands keep to the sides.
import { W, newCanvas, prepare, roundRect, setHeight, shadowed } from '../tickets/kit'
import { BLACK, branch, colorsOf, confetti, fitFont, flyingCaps, headline, softPhoto, stole } from '../tickets/graduates'
import { PICTURES, garlands, sprite } from '../tickets/graduation'
import { cover } from '../tickets/nature'
import { flowerWall, goldFill, lotusBand, templeBox } from '../tickets/ornaments'
import { rgba } from '../tickets/province'
import { brief, caption, logoCard, logoRow } from './art'

const CX = W / 2
const full = (h) => [h.word, h.year].filter(Boolean).join(' ')

const DESIGNS = {
    // Caps in the air around the person, a gown's stole below
    gradsky(ctx, a, t, H, [deep, main, light]) {
        const text = brief(ctx, a, t, { color: '#ffffff', soft: '#e4eefc', accent: light, accentInk: deep, width: 640, sizes: [54, 48, 42, 36], pillAt: H < 1200 && [W - 60, 96] })
        const words = H - text.height - 50
        const name = words - 112
        const top = name - 54
        const base = ctx.createLinearGradient(0, top, 0, H)
        base.addColorStop(0, main)
        base.addColorStop(1, deep)
        stole(ctx, top, -4, [[light, '#e8a92c', '#ffe39a'], ['#ffffff', '#dce8f8', '#ffffff']], H, base)
        const h = headline(t)
        ctx.textAlign = 'left'
        fitFont(ctx, full(h), H < 1200 ? 690 : 900, h.khmer ? 66 : 76, a.display)
        ctx.fillStyle = light
        shadowed(ctx, rgba(deep, 0.6), 12, 3, () => ctx.fillText(full(h), 60, name + 78))
        text.draw(60, words)
        logoCard(ctx, a, W - 54 - 268, H - 48 - 218, { ink: deep, rule: light })
        const low = top - 60
        flyingCaps(ctx, a, BLACK, [
            ['a', 130, 120, 190, -0.2], ['c', 930, 108, 210, 0.22], ['d', 80, 300, 110, 0.5, -1], ['h', 955, 290, 150, -0.35],
            ['g', 120, low - 90, 200, -0.3], ['b', 1000, low - 40, 130, 0.35],
            ...(H > 1200 ? [['d', 910, 470, 100, -0.4], ['c', 150, 480, 110, -0.3]] : []),
        ])
        confetti(ctx, 0, low, H > 1200 ? 120 : 80, [light, '#ffffff', '#6fb1f2'], (x) => x < 250 || x > W - 250)
        return [0, top + 70]
    },

    // A laurel around the person, warm lights and the cap below
    gradgold(ctx, a, t, H, [deep, , light]) {
        const text = caption(ctx, a, t, { color: '#fdf3da', soft: '#eadfc6', pill: light, pillInk: deep, font: a.display, width: 900, sizes: [52, 46, 40, 36] })
        const plate = H - 44 - 88
        const words = plate - text.height - 16
        const name = words - 98
        const top = name - 22
        const gold = goldFill(ctx, 0, 0, W, H)
        const dark = ctx.createLinearGradient(0, top - 190, 0, top + 60)
        for (let i = 0; i <= 8; i++) dark.addColorStop(i / 8, rgba(deep, 0.98 * (i / 8) ** 2 * (3 - i / 4)))
        ctx.fillStyle = dark
        ctx.fillRect(0, top - 190, W, H - top + 190)
        if (a.lights) softPhoto(ctx, (p) => cover(p, a.lights, 0, 0, W, 520, [0.5, 0.7]), top - 150, 520, 200, 260, 0.6)
        const calm = ctx.createLinearGradient(0, top - 40, 0, top + 60)
        calm.addColorStop(0, rgba(deep, 0))
        calm.addColorStop(1, rgba(deep, 0.66))
        ctx.fillStyle = calm
        ctx.fillRect(0, top - 40, W, H - top + 40)
        const r = Math.min(505, Math.max(452, (top + 40) / 2 + 60))
        const cy = top + 30 - r
        const mid = r === 505 ? Math.max(cy, r) : cy
        for (const s of [-1, 1]) shadowed(ctx, rgba(deep, 0.55), 14, 4, () => branch(ctx, CX, mid, r - 26, s, goldFill(ctx, 0, mid - r, W, mid + r), { from: 0.5, to: H < 1200 ? 2.15 : 2.3, leaf: 84 }))
        const h = headline(t)
        ctx.textAlign = 'center'
        ctx.fillStyle = goldFill(ctx, CX - 380, 0, CX + 380, 0)
        fitFont(ctx, full(h), 760, h.khmer ? 68 : 80, a.display)
        shadowed(ctx, deep, 20, 0, () => ctx.fillText(full(h), CX, name + 74))
        text.draw(words)
        roundRect(ctx, CX - 290, plate, 580, 88, 44)
        ctx.fillStyle = '#fdf6e3'
        ctx.fill()
        logoRow(ctx, a, CX, plate + 9, 0.63, { ink: deep, rule: '#d9ab55' })
        sprite(ctx, a.cap, 150, top - 44, 240, -0.16)
        ctx.strokeStyle = gold
        for (const [d, w] of [[12, 5], [23, 1.6]]) { roundRect(ctx, d, d, W - 2 * d, H - 2 * d, 14); ctx.lineWidth = w; ctx.stroke() }
        return [0, top + 60]
    },

    // Garlands, lotus flowers and a golden edge
    gradlotus(ctx, a, t, H, [deep, main, light]) {
        const text = caption(ctx, a, t, { color: '#ffffff', soft: '#fdf0d2', pill: light, pillInk: deep, font: a.display, width: 880, sizes: [52, 46, 40, 36] })
        const plate = H - 40 - 92
        const words = plate - text.height - 14
        const name = words - 96
        const sill = name - 16
        const gold = goldFill(ctx, 0, 0, W, H)
        const wall = ctx.createLinearGradient(0, sill, 0, H)
        wall.addColorStop(0, main)
        wall.addColorStop(1, deep)
        // The panel rises a little in the middle, like a stage
        const stage = (d) => {
            ctx.beginPath()
            ctx.moveTo(0, H)
            ctx.lineTo(0, sill - d)
            ctx.lineTo(W, sill - d)
            ctx.lineTo(W, H)
            ctx.closePath()
        }
        shadowed(ctx, 'rgba(20, 0, 30, 0.5)', 30, -8, () => { stage(0); ctx.fillStyle = wall; ctx.fill() })
        flowerWall(ctx, 0, sill, W, H - sill, 72, 'rgba(236, 200, 119, 0.15)')
        lotusBand(ctx, 0, sill, W, 34, gold)
        // Edge with stepped corners; outside it the wall shows
        ctx.save()
        templeBox(ctx, 26, 26, W - 52, H - 52, 22)
        ctx.rect(0, 0, W, H)
        ctx.clip('evenodd')
        ctx.fillStyle = main
        ctx.fillRect(0, 0, W, H)
        ctx.restore()
        ctx.strokeStyle = gold
        for (const [d, s, w] of [[26, 22, 7], [39, 20, 2]]) { templeBox(ctx, d, d, W - 2 * d, H - 2 * d, s); ctx.lineWidth = w; ctx.stroke() }
        garlands(ctx, a, 34, H < 1200 ? 7 : 11, 74)
        sprite(ctx, a.lotus, 146, sill - 52, 220, -0.1)
        sprite(ctx, a.lotus, W - 164, sill - 62, 250, 0.08, -1)
        sprite(ctx, a.cap, W - 170, sill - 168, 220, -0.1)
        const h = headline(t)
        ctx.textAlign = 'center'
        ctx.fillStyle = goldFill(ctx, CX - 380, 0, CX + 380, 0)
        fitFont(ctx, full(h), 780, h.khmer ? 66 : 78, a.display)
        ctx.fillText(full(h), CX, name + 76)
        text.draw(words)
        templeBox(ctx, CX - 295, plate - 6, 590, 90, 9)
        ctx.fillStyle = '#fdf6e3'
        ctx.fill()
        ctx.strokeStyle = gold
        ctx.lineWidth = 4
        ctx.stroke()
        logoRow(ctx, a, CX, plate + 4, 0.63, { ink: deep, rule: '#d9ab55' })
        return [0, sill + 4]
    },

    // A yearbook cover: red spine with tall letters, slanted cream page
    gradclass(ctx, a, t, H, [deep, main, light]) {
        const SPINE = 124
        const X = SPINE + 46
        const text = brief(ctx, a, t, { color: deep, soft: '#5c3338', accent: main, accentInk: '#ffffff', width: 580, sizes: [56, 50, 44, 38] })
        const words = H - text.height - 48
        const top = words - 70 // where the page begins at the spine
        const slant = 130
        const edge = (d) => {
            ctx.beginPath()
            ctx.moveTo(0, H)
            ctx.lineTo(0, top - d)
            ctx.lineTo(W, top - slant - d)
            ctx.lineTo(W, H)
            ctx.closePath()
        }
        shadowed(ctx, rgba(deep, 0.45), 26, -6, () => { edge(38); ctx.fillStyle = main; ctx.fill() })
        edge(14)
        ctx.fillStyle = light
        ctx.fill()
        const paper = ctx.createLinearGradient(0, top, W, H)
        paper.addColorStop(0, '#fffaf0')
        paper.addColorStop(1, '#fbecd0')
        edge(0)
        ctx.fillStyle = paper
        ctx.fill()
        const h = headline(t)
        const spine = ctx.createLinearGradient(0, 0, 0, H)
        spine.addColorStop(0, main)
        spine.addColorStop(1, deep)
        shadowed(ctx, rgba(deep, 0.5), 22, 0, () => { ctx.fillStyle = spine; ctx.fillRect(0, 0, SPINE, H) })
        ctx.fillStyle = light
        ctx.fillRect(SPINE - 9, 0, 4, H)
        ctx.save()
        ctx.translate(SPINE / 2 - 3, H - 48)
        ctx.rotate(-Math.PI / 2)
        ctx.textAlign = 'left'
        const size = fitFont(ctx, full(h), H - 96, h.khmer ? 48 : 92, a.display)
        ctx.fillStyle = '#fff3da'
        ctx.fillText(full(h), 0, size * 0.35)
        ctx.restore()
        text.draw(X, words)
        logoCard(ctx, a, W - 40 - 268, H - 40 - 218, { ink: deep, rule: light })
        confetti(ctx, 0, top - 120, H > 1200 ? 90 : 60, [light, main, '#ffffff', '#f08a5d'], (x) => x > W - 240)
        flyingCaps(ctx, a, '#d4152f', [
            ['a', 940, 130, 200, 0.2], ['d', 1000, 330, 120, 0.3], ['g', 950, top - slant - 60, 230, -0.2], ['b', 850, 62, 90, 0.6],
            ...(H > 1200 ? [['h', 960, 490, 150, -0.25]] : []),
        ])
        return [0, top + 4]
    },
}

/** Draws a graduation frame. Returns { canvas, hole }, like paint in art.js. */
export async function paintGraduation(id, H, t) {
    const a = await prepare('', { ...t, more: headline(t).word }, { pictures: PICTURES[id] })
    const ctx = newCanvas().getContext('2d')
    setHeight(ctx, H)
    const [top, bottom] = DESIGNS[id](ctx, a, t, H, colorsOf(id))
    return { canvas: ctx.canvas, hole: { x: 0, y: top, w: W, h: Math.min(H, Math.round(bottom)) - top } }
}
