// The drawings of the photo frames. They share their ornaments with the tickets.
import angkorUrl from '@/assets/images/tickets/angkor-wat.webp'
import apsaraLeft from '@/assets/images/tickets/apsara-left.webp'
import apsaraRight from '@/assets/images/tickets/apsara-right.webp'
import { W, TextBlock, at, circle, icon, logos, newCanvas, prepare, roundRect, setHeight, shadowed } from '../tickets/kit'
import { COLORS, flowerWall, goldFill, lotusBand, petal, templeBox } from '../tickets/ornaments'
import { THEMES, cover } from '../tickets/nature'
import palaceUrl from '@/assets/images/frames/palace.webp'
import nightUrl from '@/assets/images/frames/night.webp'
import goldUrl from '@/assets/images/frames/firework-gold.webp'
import orangeUrl from '@/assets/images/frames/firework-orange.webp'
import pinkUrl from '@/assets/images/frames/firework-pink.webp'
import flowersUrl from '@/assets/images/frames/frangipani-group.webp'
import flowerUrl from '@/assets/images/frames/frangipani.webp'
import buildingUrl from '@/assets/images/frames/building.webp'
import towerUrl from '@/assets/images/frames/tower.webp'
import deskUrl from '@/assets/images/frames/desk.webp'
import capUrl from '@/assets/images/frames/cap.webp'
import pinesUrl from '@/assets/images/frames/winter-trees.webp'
import forestUrl from '@/assets/images/frames/winter-forest.webp'
import snowUrl from '@/assets/images/frames/snow.webp'
import waveUrl from '@/assets/images/frames/sea-wave.webp'
import palmsLeftUrl from '@/assets/images/frames/palms-left.webp'
import palmsRightUrl from '@/assets/images/frames/palms-right.webp'
import glowUrl from '@/assets/images/frames/sunset-glow.webp'
import ridgesUrl from '@/assets/images/frames/mountains.webp'
import cloudsUrl from '@/assets/images/frames/clouds.webp'
import beachUrl from '@/assets/images/frames/beach.webp'
import sandUrl from '@/assets/images/frames/sand.webp'
import leavesUrl from '@/assets/images/frames/leaves.webp'
import riceFieldUrl from '@/assets/images/frames/rice-field.webp'
import riceEarsUrl from '@/assets/images/frames/rice-ears.webp'
import harvestFieldUrl from '@/assets/images/frames/harvest-field.webp'
import harvestEarsUrl from '@/assets/images/frames/harvest-ears.webp'

/** The pictures each frame needs. */
const PICTURES = {
    khmer: { angkor: angkorUrl, left: apsaraLeft, right: apsaraRight },
    newyear: { flowers: flowersUrl, flower: flowerUrl },
    water: { palace: palaceUrl, night: nightUrl, gold: goldUrl, orange: orangeUrl },
    party: { night: nightUrl, gold: goldUrl, orange: orangeUrl, pink: pinkUrl },
    modern: { building: buildingUrl },
    career: { tower: towerUrl },
    workshop: { desk: deskUrl },
    ceremony: { cap: capUrl },
    sunset: { palmsLeft: palmsLeftUrl, palmsRight: palmsRightUrl, glow: glowUrl },
    mountain: { ridges: ridgesUrl },
    sky: { clouds: cloudsUrl },
    summer: { beach: beachUrl, sand: sandUrl, leaves: leavesUrl },
    winter: { pines: pinesUrl, forest: forestUrl, snow: snowUrl },
    sea: { wave: waveUrl, bay: THEMES.sea.photo },
    rice: { field: riceFieldUrl, ears: riceEarsUrl },
    harvest: { field: harvestFieldUrl, ears: harvestEarsUrl },
}

const CX = W / 2

// ---------- shared parts ----------

/** Phrase in a pill, event title, then date and place: measured first, drawn later. */
function caption(ctx, a, t, { color, soft, pill, pillInk, font = a.body, width = 900, sizes = [60, 50, 42], lines = 2, stacked, greeting }) {
    const block = new TextBlock(ctx, width)
    if (greeting) {
        block.add(greeting[0], { size: 62, font: a.display, weight: 700, color: greeting[2], lines: 1, lineH: 1.5 })
            .add(greeting[1], { size: 30, font: a.body, weight: 700, color, lines: 1 })
    }
    block.add(t.title, { size: greeting ? [40, 34] : sizes, font, weight: 700, color, lines, before: greeting ? 8 : 0 })
    const facts = [t.date, t.place].filter(Boolean)
    ;(stacked ? facts : [facts.join('  ·  ')]).forEach((f, i) => block.add(f, { size: [28, 25], font: a.body, color: soft, lines: 2, before: i ? 0 : 4 }))
    const PILL = 54
    return {
        height: PILL + 14 + block.height,
        draw(y) {
            ctx.save()
            ctx.font = `700 27px ${a.body}`
            ctx.textAlign = 'center'
            const w = ctx.measureText(t.phrase).width + 60
            roundRect(ctx, CX - w / 2, y, w, PILL, PILL / 2)
            ctx.fillStyle = pill
            ctx.fill()
            ctx.fillStyle = pillInk
            ctx.fillText(t.phrase, CX, y + 37)
            ctx.restore()
            block.draw(CX, y + PILL + 14, { align: 'center' })
        },
    }
}

/** Height of the strip with both logos. The photo starts below it, so the logos never cover a face. */
const BAR = 116

/** A strip in the colours of the frame, and both logos on a plate that hangs from the top like a badge.
 *  back(ctx) paints the strip; line: colour of the edge of the badge. */
function header(ctx, a, line, { back, plate = '#ffffff', ink, rule } = {}) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, W, BAR)
    ctx.clip()
    back(ctx)
    const badge = (grow) => {
        const low = 98 + grow
        ctx.beginPath()
        ctx.moveTo(CX - 352 - grow, 0)
        ctx.bezierCurveTo(CX - 296 - grow, 0, CX - 316 - grow, low, CX - 250 - grow, low)
        ctx.lineTo(CX + 250 + grow, low)
        ctx.bezierCurveTo(CX + 316 + grow, low, CX + 296 + grow, 0, CX + 352 + grow, 0)
        ctx.closePath()
    }
    shadowed(ctx, 'rgba(0, 0, 0, 0.4)', 16, 3, () => {
        badge(7)
        ctx.fillStyle = line
        ctx.fill()
    })
    badge(0)
    ctx.fillStyle = plate
    ctx.fill()
    ctx.restore()
    at(ctx, CX, 11, () => {
        ctx.scale(0.66, 0.66)
        logos(ctx, a, 0, 0, { ink, rule })
    })
}
/** Strip backgrounds: a slice of a photo that turns into a colour at its foot, or slanted bands. */
const photoStrip = (photo, focus, color, strength = 1) => (ctx) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, W, BAR)
    if (!photo) return
    cover(ctx, photo, 0, 0, W, BAR, [0.5, focus])
    const g = ctx.createLinearGradient(0, 0, 0, BAR)
    g.addColorStop(0, 'rgba(0, 0, 0, 0)')
    g.addColorStop(1, color)
    ctx.save()
    ctx.globalAlpha = strength
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, BAR)
    ctx.restore()
}
const slant = ([from, middle, to]) => (ctx) => {
    const g = ctx.createLinearGradient(0, 0, W, 0)
    g.addColorStop(0, from)
    g.addColorStop(0.5, middle)
    g.addColorStop(1, to)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, BAR)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)'
    for (const x of [-30, 60, 84, W - 190, W - 96, W - 70]) {
        ctx.beginPath()
        ctx.moveTo(x + 60, 0)
        ctx.lineTo(x + (x % 60 ? 74 : 110), 0)
        ctx.lineTo(x + (x % 60 ? 14 : 50), BAR)
        ctx.lineTo(x, BAR)
        ctx.fill()
    }
}
/** Both logos in one row, without a plate: for light places. */
const logoRow = (ctx, a, cx, y, size, colors) => at(ctx, cx, y, () => {
    ctx.scale(size, size)
    logos(ctx, a, 0, 0, colors)
})

/** Both logos one above the other on a card of 268 x 218. */
function logoCard(ctx, a, x, y, { ink, rule }) {
    shadowed(ctx, 'rgba(0, 0, 0, 0.35)', 22, 8, () => {
        roundRect(ctx, x, y, 268, 218, 26)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)'
        ctx.fill()
    })
    ctx.save()
    if (a.pss) ctx.drawImage(a.pss, x + 18, y + 20, 78, 78)
    ctx.textAlign = 'left'
    ctx.fillStyle = ink
    ctx.font = `700 16px ${a.body}`
    ctx.fillText('Promoting Skills', x + 106, y + 55)
    ctx.fillText('for Success', x + 106, y + 78)
    ctx.fillStyle = rule
    ctx.fillRect(x + 22, y + 109, 224, 2)
    if (a.pn) {
        const h = 78
        const w = Math.min(224, h * (a.pn.width / a.pn.height))
        ctx.drawImage(a.pn, x + 22, y + 122, w, w * (a.pn.height / a.pn.width))
    }
    ctx.restore()
}

/** A picture across the frame whose first `soft` pixels come in slowly. */
function fadeIn(ctx, img, y, w, h, soft) {
    const part = newCanvas()
    part.height = Math.max(1, Math.round(h))
    const p = part.getContext('2d')
    p.drawImage(img, 0, 0, w, h)
    p.globalCompositeOperation = 'destination-in'
    const fade = p.createLinearGradient(0, 0, 0, soft)
    fade.addColorStop(0, 'rgba(0, 0, 0, 0)')
    fade.addColorStop(1, '#000')
    p.fillStyle = fade
    p.fillRect(0, 0, w, h)
    ctx.drawImage(part, 0, y)
}

/** A cut-out picture centred on (x, y), with a soft shadow. flip: -1 mirrors it. */
function sprite(ctx, img, x, y, width, angle = 0, flip = 1) {
    if (!img) return
    at(ctx, x, y, () => {
        ctx.scale(flip, 1)
        const h = width * (img.height / img.width)
        shadowed(ctx, 'rgba(20, 0, 10, 0.35)', 16, 5, () => ctx.drawImage(img, -width / 2, -h / 2, width, h))
    }, angle)
}

/** Text on the left, as on a professional event poster: phrase, title, then date and place with icons. */
function brief(ctx, a, t, { color, soft, accent, accentInk, font = a.body, width = 950, sizes = [70, 60, 50, 42], greeting }) {
    const title = new TextBlock(ctx, width)
    if (greeting) title.add(greeting[0], { size: 60, font: a.display, weight: 700, color: greeting[2], lines: 1, lineH: 1.45 }).add(greeting[1], { size: 28, font: a.body, weight: 700, color: greeting[2], lines: 1 })
    title.add(t.title, { size: sizes, font, weight: 700, color, lines: 3, before: greeting ? 2 : 0 })
    const CHIP = 44
    const facts = [['calendar', t.date], ['pin', t.place]].filter((f) => f[1]).map(([name, text]) => {
        const block = new TextBlock(ctx, width - CHIP - 16).add(text, { size: 28, font: a.body, color: soft, lines: 2, lineH: 1.45 })
        ctx.font = block.rows[0].font
        return { name, block, w: CHIP + 16 + Math.max(...block.rows.map((r) => ctx.measureText(r.line).width)), h: Math.max(CHIP, block.height) }
    })
    const row = facts.reduce((w, f) => w + f.w + 44, -44) <= width
    const factsH = row ? Math.max(0, ...facts.map((f) => f.h)) : facts.reduce((h, f) => h + f.h + 10, -10)
    const PILL = 52
    return {
        height: PILL + 14 + title.height + 14 + factsH,
        draw(x, y) {
            ctx.save()
            ctx.textAlign = 'left'
            ctx.font = `700 26px ${a.body}`
            roundRect(ctx, x, y, ctx.measureText(t.phrase).width + 56, PILL, PILL / 2)
            ctx.fillStyle = accent
            ctx.fill()
            ctx.fillStyle = accentInk
            ctx.fillText(t.phrase, x + 28, y + 35)
            ctx.restore()
            title.draw(x, y + PILL + 14)
            let fx = x
            let fy = y + PILL + 28 + title.height
            for (const f of facts) {
                circle(ctx, fx + CHIP / 2, fy + f.h / 2, CHIP / 2, accent)
                icon(ctx, f.name, fx + 11, fy + f.h / 2 - 11, 22, accentInk, 2.2)
                f.block.draw(fx + CHIP + 16, fy + (f.h - f.block.height) / 2)
                if (row) fx += f.w + 44
                else fy += f.h + 10
            }
        },
    }
}

/** Soft lights out of focus. */
function bokeh(ctx, x, y, w, h, n) {
    for (let i = 0; i < n; i++) {
        const cx = x + rnd(i, 11) * w
        const cy = y + rnd(i, 12) * h
        const r = 5 + rnd(i, 13) ** 2 * 40
        const alpha = 0.05 + rnd(i, 14) * 0.13
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
        g.addColorStop(0, `rgba(255, 214, 130, ${alpha})`)
        g.addColorStop(0.85, `rgba(255, 214, 130, ${alpha * 1.3})`)
        g.addColorStop(1, 'rgba(255, 214, 130, 0)')
        circle(ctx, cx, cy, r, g)
    }
}

/** Snow falling at the sides: a few large flakes close to us, out of focus, and many small ones. */
function snowfall(ctx, top) {
    for (let i = 0; i < 170; i++) {
        const x = i % 2 ? rnd(i, 21) ** 1.4 * 270 : W - rnd(i, 21) ** 1.4 * 270
        const y = BAR + rnd(i, 22) * (top - BAR + 60)
        const r = i % 14 ? 2.5 + rnd(i, 23) * 5 : 11 + rnd(i, 23) * 12
        const alpha = r > 10 ? 0.5 : 0.95
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`)
        g.addColorStop(r > 10 ? 0.6 : 0.45, `rgba(255, 255, 255, ${alpha * 0.8})`)
        g.addColorStop(1, 'rgba(255, 255, 255, 0)')
        circle(ctx, x, y, r, g)
    }
}

/** Pieces of gold foil in the air, at the sides only. */
function foil(ctx, H, top) {
    for (let i = 0; i < 90; i++) {
        const y = BAR + 20 + rnd(i, 2) * (H - BAR - 40)
        const x = i % 2 ? rnd(i, 1) ** 1.7 * 230 : W - rnd(i, 1) ** 1.7 * 230
        if (y > top + 40 && x > 56 && x < W - 56) continue
        const s = 5 + rnd(i, 4) * 9
        at(ctx, x, y, () => {
            ctx.transform(1, 0, rnd(i, 5) - 0.5, 0.4 + rnd(i, 6) * 0.6, 0, 0)
            const g = ctx.createLinearGradient(-s, -s, s, s)
            g.addColorStop(0, '#fff3c9')
            g.addColorStop(0.5, i % 5 ? '#f0b93f' : '#ff7eb3')
            g.addColorStop(1, i % 5 ? '#b9791f' : '#c92a6b')
            ctx.fillStyle = g
            ctx.fillRect(-s, -s * 0.6, s * 2, s * 1.2)
        }, rnd(i, 3) * 6)
    }
}

/** Fine corners around the photo, like the view of a camera. */
function corners(ctx, x, y, w, h, color) {
    shadowed(ctx, 'rgba(0, 0, 0, 0.45)', 8, 1, () => {
        ctx.strokeStyle = color
        ctx.lineWidth = 5
        ctx.lineCap = 'round'
        ctx.beginPath()
        for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1]]) {
            ctx.moveTo(cx, cy + sy * 58)
            ctx.lineTo(cx, cy)
            ctx.lineTo(cx + sx * 58, cy)
        }
        ctx.stroke()
    })
}

/** A long racing boat and its rowers, dark against the light. */
function racingBoat(ctx, x, y, w, gold) {
    const deck = (s) => y - 14 - 58 * Math.abs(s * 2 - 1) ** 5
    ctx.fillStyle = '#071737'
    ctx.strokeStyle = '#071737'
    ctx.lineCap = 'round'
    for (let i = 0; i < 13; i++) {
        const s = 0.15 + i * 0.058
        const px = x + w * s
        const py = deck(s)
        ctx.lineWidth = 3.5
        ctx.beginPath()
        ctx.moveTo(px + 6, py - 18)
        ctx.lineTo(px - 17, py + 32)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(px - 9, py + 4)
        ctx.quadraticCurveTo(px - 6, py - 22, px + 6, py - 25)
        ctx.quadraticCurveTo(px + 13, py - 12, px + 8, py + 4)
        ctx.fill()
        circle(ctx, px + 9, py - 32, 7.5, '#071737')
    }
    ctx.beginPath()
    ctx.moveTo(x, y - 86)
    for (let i = 1; i <= 40; i++) ctx.lineTo(x + (w * i) / 41, deck(i / 41))
    ctx.lineTo(x + w, y - 86)
    ctx.quadraticCurveTo(x + w * 0.93, y + 12, x + w * 0.8, y + 14)
    ctx.lineTo(x + w * 0.2, y + 14)
    ctx.quadraticCurveTo(x + w * 0.07, y + 12, x, y - 86)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = gold
    ctx.lineWidth = 3
    ctx.stroke()
}

/** A border: everything between the edge of the picture and `inner`, a path in the other direction. */
function border(ctx, H, fill, inner) {
    ctx.save()
    const whole = new Path2D()
    whole.rect(0, 0, W, H)
    whole.addPath(inner)
    ctx.fillStyle = fill
    ctx.fill(whole, 'evenodd')
    ctx.restore()
}
const softRect = (x, y, w, h, r) => {
    const p = new Path2D()
    p.roundRect(x, y, w, h, r)
    return p
}

const pseudo = (i, n) => (Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1 // the same "random" picture every time
const rnd = (i, n) => Math.abs(pseudo(i, n))

// ---------- the frames: each draws on a clear canvas and returns the line where the photo ends ----------

const PAINT = {
    khmer(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: COLORS.goldLight, soft: 'rgba(253, 246, 227, 0.88)', pill: COLORS.gold, pillInk: COLORS.ink, font: a.display, width: 610, sizes: [56, 48, 40, 34], lines: 3, stacked: true })
        const panelH = Math.max(text.height, 236) + 92
        const top = H - panelH
        const gold = goldFill(ctx, 0, 0, W, H)
        const wine = ctx.createLinearGradient(0, 0, 0, H)
        wine.addColorStop(0, '#5c1220')
        wine.addColorStop(0.5, '#470d19')
        wine.addColorStop(1, COLORS.wineDark)

        // The photo is seen through a temple doorway: an arch of three curves on each side, with a pointed top
        const side = 66
        const spring = 372 // where the arch stands on its pillars
        const half = [
            [[side, spring], [side - 4, 262], [150, 238]],
            [[150, 238], [168, 170], [318, 172]],
            [[318, 172], [470, 172], [CX, BAR + 36]],
        ]
        const mirror = ([x, y]) => [W - x, y]
        const curves = [...half, ...half.map(([p, c, q]) => [mirror(q), mirror(c), mirror(p)]).reverse()]
        const door = new Path2D()
        door.moveTo(side, spring)
        for (const [, c, q] of curves) door.quadraticCurveTo(...c, ...q)
        door.lineTo(W - side, top)
        door.lineTo(side, top)
        door.closePath()
        const edge = new Path2D() // the same without the floor, where the lotus band stands
        edge.moveTo(side, top)
        edge.lineTo(side, spring)
        for (const [, c, q] of curves) edge.quadraticCurveTo(...c, ...q)
        edge.lineTo(W - side, top)
        ctx.save()
        const wall = new Path2D()
        wall.rect(0, 0, W, H)
        wall.addPath(door)
        ctx.clip(wall, 'evenodd')
        ctx.fillStyle = wine
        ctx.fillRect(0, 0, W, H)
        flowerWall(ctx, 0, BAR, W, H - BAR, 64, 'rgba(217, 171, 85, 0.2)')

        // Flames of carved leaves standing on the arch
        for (const [size, fill] of [[1, gold], [0.56, '#7a1a2c']]) {
            for (const [i, [p, c, q]] of curves.entries()) {
                const n = [5, 6, 8, 8, 6, 5][i]
                for (let k = 0; k < n; k++) {
                    const s = (k + 0.5) / n
                    const point = (j) => (1 - s) ** 2 * p[j] + 2 * s * (1 - s) * c[j] + s * s * q[j]
                    const slope = (j) => 2 * (1 - s) * (c[j] - p[j]) + 2 * s * (q[j] - c[j])
                    const angle = Math.atan2(slope(1), slope(0))
                    const lean = i < 3 ? 0.25 : -0.25 // they all point towards the top
                    const tall = [58, 64, 40, 40, 64, 58][i]
                    at(ctx, point(0), point(1), () => petal(ctx, 34 * size, tall * size), angle + lean)
                    ctx.fillStyle = fill
                    ctx.fill()
                }
            }
        }

        // Pillars, with rings of petals
        for (const x of [0, W - side]) {
            const stone = ctx.createLinearGradient(x, 0, x + side, 0)
            stone.addColorStop(0, '#3a0a14')
            stone.addColorStop(0.5, '#7a1a2c')
            stone.addColorStop(1, '#3a0a14')
            ctx.fillStyle = stone
            ctx.fillRect(x, spring, side, top - spring)
            ctx.fillStyle = gold
            for (const dx of [12, side - 15]) ctx.fillRect(x + dx, spring, 3, top - spring)
            const step = (top - spring - 60) / Math.max(1, Math.round((top - spring - 60) / 62))
            for (let y = spring + 60; y < top - 20; y += step) {
                for (let k = 0; k < 4; k++) {
                    at(ctx, x + side / 2, y, () => petal(ctx, 13, 21), (k * Math.PI) / 2)
                    ctx.fill()
                }
                circle(ctx, x + side / 2, y + step / 2, 3.5, gold)
            }
            for (const [y, h] of [[spring - 8, 8], [spring + 6, 18], [spring + 30, 5], [top - 26, 6], [top - 14, 14]]) ctx.fillRect(x, y, side, h)
        }
        ctx.restore()

        // Gold edge around the doorway
        ctx.save()
        ctx.lineJoin = 'round'
        for (const [width, color] of [[16, COLORS.wineDark], [10, gold], [2.5, '#7a1a2c']]) {
            ctx.strokeStyle = color
            ctx.lineWidth = width
            ctx.stroke(edge)
        }
        ctx.restore()

        // Title panel, with Angkor Wat faintly behind the words
        const low = ctx.createLinearGradient(0, top, 0, H)
        low.addColorStop(0, '#6b1424')
        low.addColorStop(1, COLORS.wineDark)
        ctx.fillStyle = low
        ctx.fillRect(0, top, W, H - top)
        if (a.angkor) {
            const h = panelH - 30
            const w = h * (a.angkor.width / a.angkor.height)
            ctx.save()
            ctx.globalAlpha = 0.16
            ctx.drawImage(a.angkor, CX - w * 0.506, H - h, w, h)
            ctx.restore()
        }
        lotusBand(ctx, 0, top, W, 32, gold)

        // Two Apsaras carved in the walls of Angkor Wat
        const nh = 214
        const foot = top + (panelH + nh) / 2 + 12
        for (const [s, img] of [[-1, a.left], [1, a.right]]) {
            const nx = CX + s * 420
            const niche = (grow) => at(ctx, nx, foot + grow, () => {
                const hw = 68 + grow
                const h = nh + grow * 2
                ctx.beginPath()
                ctx.moveTo(-hw, 0)
                ctx.lineTo(-hw, -h * 0.6)
                ctx.bezierCurveTo(-hw, -h * 0.82, -hw * 0.3, -h * 0.86, 0, -h)
                ctx.bezierCurveTo(hw * 0.3, -h * 0.86, hw, -h * 0.82, hw, -h * 0.6)
                ctx.lineTo(hw, 0)
                ctx.closePath()
            })
            if (!img) continue
            ctx.save()
            niche(0)
            ctx.clip()
            const iw = nh * 1.02 * (img.width / img.height)
            ctx.drawImage(img, nx - iw / 2, foot - nh * 1.02, iw, nh * 1.02)
            ctx.restore()
            ctx.strokeStyle = gold
            for (const [grow, width] of [[0, 6], [10, 2]]) {
                niche(grow)
                ctx.lineWidth = width
                ctx.stroke()
            }
        }
        ctx.strokeStyle = gold
        ctx.lineWidth = 6
        ctx.strokeRect(3, 3, W - 6, H - 6)
        text.draw(top + 24 + (panelH - 24 - text.height) / 2)
        header(ctx, a, gold, { back: (c) => { c.fillStyle = wine; c.fillRect(0, 0, W, BAR); flowerWall(c, 0, 0, W, BAR, 56, 'rgba(217, 171, 85, 0.32)'); c.fillStyle = gold; c.fillRect(0, BAR - 5, W, 5) }, plate: COLORS.ivory, ink: COLORS.ink, rule: COLORS.gold })
        return top + 4
    },

    newyear(ctx, a, t, H) {
        const text = caption(ctx, a, t, {
            color: '#fff4d6', soft: 'rgba(255, 244, 214, 0.86)', pill: '#f6c453', pillInk: '#5a0a1e', width: 640, stacked: true, greeting: ['សួស្តីឆ្នាំថ្មី', 'Happy Khmer New Year', '#ffd980'],
        })
        const top = H - text.height - 84
        const gold = goldFill(ctx, 0, top - 60, W, H)
        const red = ctx.createLinearGradient(0, top, 0, H)
        red.addColorStop(0, '#a3123a')
        red.addColorStop(1, '#5a0a1e')
        const curve = (dy) => {
            ctx.beginPath()
            ctx.moveTo(0, top + 60 + dy)
            ctx.quadraticCurveTo(CX, top - 60 + dy, W, top + 60 + dy)
        }
        const panel = (dy, fill) => {
            curve(dy)
            ctx.lineTo(W, H)
            ctx.lineTo(0, H)
            ctx.closePath()
            ctx.fillStyle = fill
            ctx.fill()
        }
        shadowed(ctx, 'rgba(60, 0, 20, 0.45)', 30, -4, () => panel(-16, gold))
        panel(-6, '#7c0d2c')
        panel(2, gold)
        panel(8, red)
        ctx.save()
        curve(8)
        ctx.lineTo(W, H)
        ctx.lineTo(0, H)
        ctx.clip()
        flowerWall(ctx, 0, top - 60, W, H - top + 60, 76, 'rgba(255, 217, 128, 0.13)')
        ctx.restore()
        // Real frangipani in the lower corners and beside the strip
        for (const s of [-1, 1]) {
            const x = CX + s * CX
            sprite(ctx, a.flower, x - s * 206, H - 44, 190, s * 0.5, s)
            sprite(ctx, a.flowers, x - s * 86, top + 118, 226, s * -0.35, s)
            sprite(ctx, a.flowers, x - s * 92, H - 74, 262, s * 0.4, s)
        }
        header(ctx, a, '#f6c453', { back: (c) => { c.fillStyle = red; c.fillRect(0, 0, W, H); flowerWall(c, 0, 0, W, BAR, 56, 'rgba(255, 217, 128, 0.3)') }, plate: '#fffaf0', ink: '#5a0a1e', rule: '#e0b04c' })
        for (const s of [-1, 1]) {
            sprite(ctx, a.flowers, CX + s * (CX - 62), 74, 170, s * 2.4, s)
            sprite(ctx, a.flower, CX + s * (CX - 168), 50, 118, s * 2.9, s)
        }
        text.draw(top + 34)
        return top + 56
    },

    water(ctx, a, t, H) {
        const text = brief(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.86)', accent: '#ffc94d', accentInk: '#0a1a40', sizes: [54, 46, 38], greeting: ['បុណ្យអុំទូក', 'Water Festival', '#ffd978'] })
        const top = H - text.height - 92
        // Fireworks over the river
        sprite(ctx, a.gold, 122, 262, 330)
        sprite(ctx, a.orange, W - 118, 292, 290, 0.3)
        // The Royal Palace, where the festival takes place
        const pw = 440
        const ph = a.palace ? pw * (a.palace.height / a.palace.width) : 0
        const px = W - pw - 14
        if (a.palace) shadowed(ctx, 'rgba(255, 190, 80, 0.55)', 34, 0, () => ctx.drawImage(a.palace, px, top - ph + 6, pw, ph))
        const river = ctx.createLinearGradient(0, top, 0, H)
        river.addColorStop(0, '#16508f')
        river.addColorStop(0.5, '#0c2a5e')
        river.addColorStop(1, '#071737')
        ctx.fillStyle = river
        ctx.fillRect(0, top, W, H - top)
        // Its lights on the water
        if (a.palace) {
            ctx.save()
            for (let y = 0; y < 230; y += 3) {
                ctx.globalAlpha = 0.5 * (1 - y / 230)
                const from = a.palace.height * (1 - (y + 3) / 250)
                ctx.drawImage(a.palace, 0, Math.max(0, from), a.palace.width, a.palace.height * 0.012, px + 7 * Math.sin(y / 5) * (0.4 + y / 120), top + y, pw, 3)
            }
            ctx.restore()
        }
        for (let i = 0; i < 90; i++) {
            const y = top + 8 + rnd(i, 7) ** 1.6 * (H - top - 20)
            ctx.fillStyle = `rgba(${i % 3 ? '150, 205, 255' : '255, 214, 130'}, ${0.1 + rnd(i, 8) * 0.18})`
            ctx.fillRect(rnd(i, 9) * W - 40, y, 30 + rnd(i, 10) * 130, 2.5)
        }
        const gold = goldFill(ctx, 0, 0, W, 0)
        ctx.fillStyle = gold
        ctx.fillRect(0, top - 2, W, 5)
        racingBoat(ctx, 34, top + 4, 560, gold)
        header(ctx, a, '#ffc94d', { back: photoStrip(a.night, 0.93, '#0a1a40'), ink: '#0a1a40' })
        text.draw(62, top + 46)
        return top + 4
    },

    party(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.88)', pill: '#ffd36b', pillInk: '#3b0a57', sizes: [68, 58, 48] })
        const top = H - text.height - 104
        const gold = goldFill(ctx, 0, top - 60, W, H)
        sprite(ctx, a.pink, 128, 290, 360)
        sprite(ctx, a.gold, W - 122, 276, 350, 0.4)
        sprite(ctx, a.orange, 60, 470, 190, 0.8)
        sprite(ctx, a.pink, W - 52, 474, 180, 1)
        // A real night of fireworks, under a golden curve
        const curve = (dy) => {
            ctx.beginPath()
            ctx.moveTo(0, top + 74 + dy)
            ctx.bezierCurveTo(W * 0.3, top - 66 + dy, W * 0.62, top + 86 + dy, W, top - 34 + dy)
            ctx.lineTo(W, H)
            ctx.lineTo(0, H)
            ctx.closePath()
        }
        curve(-22)
        ctx.fillStyle = 'rgba(224, 54, 124, 0.75)'
        ctx.fill()
        curve(-7)
        ctx.fillStyle = gold
        ctx.fill()
        ctx.save()
        curve(0)
        ctx.clip()
        if (a.night) cover(ctx, a.night, 0, top - 70, W, H - top + 70, [0.5, 0.86])
        const veil = ctx.createLinearGradient(0, top, 0, H)
        veil.addColorStop(0, 'rgba(66, 10, 96, 0.45)')
        veil.addColorStop(0.35, 'rgba(48, 8, 80, 0.82)')
        veil.addColorStop(1, 'rgba(24, 4, 50, 0.95)')
        ctx.fillStyle = veil
        ctx.fillRect(0, top - 70, W, H - top + 70)
        ctx.restore()
        foil(ctx, H, top)
        header(ctx, a, '#ffd36b', { back: photoStrip(a.night, 0.3, '#2b0a52'), ink: '#2b0a52' })
        text.draw(top + 62)
        return top + 72
    },

    modern(ctx, a, t, H) {
        const text = brief(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.88)', accent: '#ffb547', accentInk: '#0b1b3f' })
        const top = H - text.height - 96
        const slab = (l, r, fill) => {
            ctx.beginPath()
            ctx.moveTo(0, l)
            ctx.lineTo(W, r)
            ctx.lineTo(W, H)
            ctx.lineTo(0, H)
            ctx.closePath()
            ctx.fillStyle = fill
            ctx.fill()
        }
        slab(top + 60, top - 120, 'rgba(0, 200, 240, 0.55)')
        slab(top + 36, top - 58, '#00aeef')
        slab(top + 22, top - 24, '#ffb547')
        ctx.save()
        slab(top + 30, top - 10, '#0b1b3f')
        ctx.clip()
        if (a.building) {
            ctx.globalAlpha = 0.5
            cover(ctx, a.building, 0, top - 20, W, H - top + 20, [0, 0.5])
            ctx.globalAlpha = 1
        }
        const blue = ctx.createLinearGradient(0, H, W, top)
        blue.addColorStop(0, '#0b1b3f')
        blue.addColorStop(0.55, '#0a55b0')
        blue.addColorStop(1, '#00a6e6')
        ctx.globalCompositeOperation = 'multiply'
        ctx.fillStyle = blue
        ctx.fillRect(0, top - 20, W, H - top + 20)
        ctx.globalCompositeOperation = 'source-over'
        const calm = ctx.createLinearGradient(0, 0, W, 0) // the words need a quiet background
        calm.addColorStop(0, 'rgba(11, 27, 63, 0.86)')
        calm.addColorStop(0.7, 'rgba(11, 50, 110, 0.62)')
        calm.addColorStop(1, 'rgba(0, 110, 200, 0.2)')
        ctx.fillStyle = calm
        ctx.fillRect(0, top - 20, W, H - top + 20)
        ctx.restore()
        corners(ctx, 34, BAR + 34, W - 68, top - BAR - 130, '#ffffff')
        header(ctx, a, '#ffb547', { back: slant(['#0b1b3f', '#0a55b0', '#00aeef']), ink: '#0b1b3f' })
        text.draw(62, top + 54)
        return top + 34
    },

    career(ctx, a, t, H) {
        const text = brief(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.86)', accent: '#f58220', accentInk: '#ffffff' })
        const top = H - text.height - 92
        // A glass tower behind the panel
        const tw = 440
        if (a.tower) shadowed(ctx, 'rgba(5, 18, 45, 0.5)', 26, 0, () => ctx.drawImage(a.tower, W - tw, top + 44 - tw * (a.tower.height / a.tower.width), tw, tw * (a.tower.height / a.tower.width)))
        const poly = (points, fill) => {
            ctx.beginPath()
            points.forEach(([x, y]) => ctx.lineTo(x, y))
            ctx.closePath()
            ctx.fillStyle = fill
            ctx.fill()
        }
        const navy = ctx.createLinearGradient(0, top, W, H)
        navy.addColorStop(0, '#0d2350')
        navy.addColorStop(1, '#081632')
        poly([[0, top - 44], [430, top - 44], [506, top + 32], [W, top + 32], [W, H], [0, H]], '#f58220')
        poly([[0, top - 30], [424, top - 30], [500, top + 46], [W, top + 46], [W, H], [0, H]], navy)
        // Steps going up, like a career
        ctx.save()
        ctx.globalAlpha = 0.16
        for (let i = 0; i < 6; i++) poly([[W - 60 - i * 74, H], [W - 60 - i * 74, H - 226 + i * 38], [W - 2 - i * 74, H - 252 + i * 38], [W - 2 - i * 74, H]], '#5aa2ff')
        ctx.restore()
        ctx.fillStyle = '#f58220'
        for (let i = 0; i < 3; i++) poly([[470 + i * 34, top - 44], [490 + i * 34, top - 44], [552 + i * 34, top + 18], [532 + i * 34, top + 18]], i ? `rgba(245, 130, 32, ${0.8 - i * 0.25})` : '#f58220')
        header(ctx, a, '#f58220', { back: slant(['#081632', '#0d2350', '#1c4a9c']), ink: '#0d2350' })
        text.draw(62, top + 20)
        return top + 48
    },

    workshop(ctx, a, t, H) {
        const text = brief(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.88)', accent: '#2fd0b5', accentInk: '#06302f', width: 760 })
        const top = H - text.height - 100
        const shape = (dy, x) => {
            ctx.beginPath()
            ctx.moveTo(0, top + dy)
            ctx.lineTo(W - 190 + x, top + dy)
            ctx.arcTo(W + x, top + dy, W + x, top + dy + 190, 150)
            ctx.lineTo(W + x, H)
            ctx.lineTo(0, H)
            ctx.closePath()
        }
        shape(-26, 60)
        ctx.fillStyle = 'rgba(255, 213, 74, 0.92)'
        ctx.fill()
        shape(-12, 24)
        ctx.fillStyle = '#2fd0b5'
        ctx.fill()
        // A real desk with a notebook, dark on the side of the words
        ctx.save()
        shape(0, 0)
        ctx.clip()
        ctx.fillStyle = '#06302f'
        ctx.fillRect(0, top, W, H - top)
        if (a.desk) cover(ctx, a.desk, 150, top, W - 150, H - top, [0.5, 0.62])
        const veil = ctx.createLinearGradient(0, 0, W, 0)
        veil.addColorStop(0, '#06302f')
        veil.addColorStop(0.16, '#06302f')
        veil.addColorStop(0.62, 'rgba(6, 48, 47, 0.86)')
        veil.addColorStop(1, 'rgba(6, 48, 47, 0.3)')
        ctx.fillStyle = veil
        ctx.fillRect(0, top, W, H - top)
        ctx.restore()
        header(ctx, a, '#2fd0b5', { back: slant(['#06302f', '#0a5a55', '#12897c']), ink: '#06302f' })
        text.draw(62, top + 48)
        return top + 40
    },

    ceremony(ctx, a, t, H) {
        const text = brief(ctx, a, t, { color: '#fff6df', soft: 'rgba(255, 246, 223, 0.86)', accent: '#e3b659', accentInk: '#0c1838', font: a.display, sizes: [64, 54, 46, 38] })
        const top = H - text.height - 110
        const gold = goldFill(ctx, 0, top, W, H)
        const curve = (dy) => {
            ctx.beginPath()
            ctx.moveTo(0, top + 6 + dy)
            ctx.bezierCurveTo(W * 0.34, top - 62 + dy, W * 0.6, top + 106 + dy, W, top + 26 + dy)
            ctx.lineTo(W, H)
            ctx.lineTo(0, H)
            ctx.closePath()
        }
        const navy = ctx.createLinearGradient(0, top, W, H)
        navy.addColorStop(0, '#16285a')
        navy.addColorStop(1, '#0a1330')
        curve(-24)
        ctx.fillStyle = 'rgba(227, 182, 89, 0.45)'
        ctx.fill()
        curve(-12)
        ctx.fillStyle = gold
        ctx.fill()
        ctx.save()
        curve(0)
        ctx.fillStyle = navy
        ctx.fill()
        ctx.clip()
        bokeh(ctx, 0, top, W, H - top, 46)
        ctx.restore()
        sprite(ctx, a.cap, W - 196, top + 6, 330, 0.1)
        header(ctx, a, '#e3b659', { back: (c) => { slant(['#0a1330', '#16285a', '#0a1330'])(c); bokeh(c, 0, 0, W, BAR, 26) }, plate: '#fffdf7', ink: '#12224a', rule: '#e3b659' })
        text.draw(62, top + 62)
        return top + 50
    },

    // Real palms against the light of the evening; the logos on a tab that rises from the bottom
    sunset(ctx, a, t, H) {
        const TAB = 104
        const text = caption(ctx, a, t, { color: '#fff3e2', soft: 'rgba(255, 233, 214, 0.92)', pill: '#ffb067', pillInk: '#3a0f33', sizes: [66, 56, 46] })
        const words = H - TAB - text.height - 30
        const sea = words - 236
        if (a.glow) fadeIn(ctx, a.glow, sea, W, 470, 190)
        const dusk = ctx.createLinearGradient(0, sea + 200, 0, H)
        dusk.addColorStop(0, 'rgba(58, 14, 48, 0)')
        dusk.addColorStop(0.3, 'rgba(58, 14, 48, 0.86)')
        dusk.addColorStop(0.5, '#3a0e30')
        dusk.addColorStop(1, '#1d0720')
        ctx.fillStyle = dusk
        ctx.fillRect(0, sea + 200, W, H)
        const foot = words + 26
        const k = Math.min(1, (foot - 60) / 690)
        if (a.palmsLeft) ctx.drawImage(a.palmsLeft, 300 - 560 * k, foot - 690 * k, 560 * k, 690 * k)
        if (a.palmsRight) ctx.drawImage(a.palmsRight, W - 296 * k, foot - 600 * k, 386 * k, 600 * k)
        const ground = ctx.createLinearGradient(0, words - 120, 0, words + 60)
        ground.addColorStop(0, 'rgba(38, 9, 36, 0)')
        ground.addColorStop(1, 'rgba(38, 9, 36, 0.92)')
        ctx.fillStyle = ground
        ctx.fillRect(0, words - 120, W, H - words + 120)
        text.draw(words)
        // The tab
        for (const [grow, fill] of [[6, '#ffb067'], [0, '#fffaf4']]) {
            const up = H - TAB + 6 - grow
            ctx.beginPath()
            ctx.moveTo(CX - 352 - grow, H)
            ctx.bezierCurveTo(CX - 296 - grow, H, CX - 316 - grow, up, CX - 250 - grow, up)
            ctx.lineTo(CX + 250 + grow, up)
            ctx.bezierCurveTo(CX + 316 + grow, up, CX + 296 + grow, H, CX + 352 + grow, H)
            ctx.fillStyle = fill
            ctx.fill()
        }
        logoRow(ctx, a, CX, H - TAB + 18, 0.66, { ink: '#3a0f33', rule: '#f0b98c' })
        return [0, sea + 150]
    },

    // Real green ridges; title on the left, the logos in a card on the right
    mountain(ctx, a, t, H) {
        const text = brief(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.9)', accent: '#c9ea8f', accentInk: '#12301f', width: 640, sizes: [62, 54, 46, 40] })
        const block = Math.max(text.height, 218)
        const words = H - block - 62
        const top = words - 250
        const mist = ctx.createLinearGradient(0, top - 70, 0, top + 130) // morning mist behind the ridges
        mist.addColorStop(0, 'rgba(226, 238, 240, 0)')
        mist.addColorStop(1, 'rgba(226, 238, 240, 0.9)')
        ctx.fillStyle = mist
        ctx.fillRect(0, top - 70, W, 200)
        const h = a.ridges ? 1200 * (a.ridges.height / a.ridges.width) : 0
        if (a.ridges) ctx.drawImage(a.ridges, -60, top, 1200, h)
        const deep = ctx.createLinearGradient(0, words - 110, 0, H)
        deep.addColorStop(0, 'rgba(9, 38, 26, 0)')
        deep.addColorStop(0.36, 'rgba(9, 38, 26, 0.76)')
        deep.addColorStop(1, 'rgba(6, 26, 18, 0.97)')
        ctx.fillStyle = deep
        ctx.fillRect(0, words - 110, W, H - words + 110)
        if (top + h < H) { // tall pictures: the slope goes on in the dark
            const rest = ctx.createLinearGradient(0, top + h - 160, 0, top + h)
            rest.addColorStop(0, 'rgba(7, 30, 21, 0)')
            rest.addColorStop(1, '#071e15')
            ctx.fillStyle = rest
            ctx.fillRect(0, top + h - 160, W, H)
        }
        text.draw(62, words + (block - text.height) / 2)
        logoCard(ctx, a, W - 62 - 268, words + (block - 218) / 2, { ink: '#12301f', rule: '#c7d9b4' })
        return [0, top + 110]
    },

    // Real clouds coming up over the photo; the logos stand on the cloud itself
    sky(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#0b3763', soft: '#2a5a87', pill: '#0f6fc0', pillInk: '#ffffff', sizes: [66, 56, 46] })
        const words = H - text.height - 142
        const top = words - 250
        const h = a.clouds ? 1180 * (a.clouds.height / a.clouds.width) : 0
        if (a.clouds) ctx.drawImage(a.clouds, -50, top, 1180, h)
        const veil = ctx.createLinearGradient(0, words - 170, 0, H)
        veil.addColorStop(0, 'rgba(255, 255, 255, 0)')
        veil.addColorStop(0.32, 'rgba(255, 255, 255, 0.84)')
        veil.addColorStop(0.62, 'rgba(255, 255, 255, 0.97)')
        veil.addColorStop(1, '#ffffff')
        ctx.fillStyle = veil
        ctx.fillRect(0, words - 170, W, H - words + 170)
        text.draw(words)
        const line = ctx.createLinearGradient(CX - 330, 0, CX + 330, 0)
        line.addColorStop(0, 'rgba(15, 111, 192, 0)')
        line.addColorStop(0.5, 'rgba(15, 111, 192, 0.55)')
        line.addColorStop(1, 'rgba(15, 111, 192, 0)')
        ctx.fillStyle = line
        ctx.fillRect(CX - 330, H - 122, 660, 2.5)
        logoRow(ctx, a, CX, H - 104, 0.68, { ink: '#0b3763', rule: '#a9cdea' })
        return [0, top + 110]
    },

    // Clear water, foam and sand from above, under tropical leaves; the logos on the sand
    summer(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#4a2410', soft: '#6b3f22', pill: '#ef5b34', pillInk: '#ffffff', sizes: [66, 56, 46] })
        const words = H - text.height - 134
        const h = a.beach ? W * 0.8 * (a.beach.height / a.beach.width) : 0 // a little flat, as seen from the shore
        const top = words - h * 0.5 // the foam ends just above the words
        if (a.sand) fadeIn(ctx, a.sand, top + h * 0.5, W, H - top - h * 0.5, 60)
        if (a.beach) ctx.drawImage(a.beach, 0, top, W, h)
        const sun = ctx.createLinearGradient(0, words - 30, 0, H)
        sun.addColorStop(0, 'rgba(255, 238, 208, 0)')
        sun.addColorStop(0.25, 'rgba(255, 238, 208, 0.66)')
        sun.addColorStop(1, 'rgba(255, 243, 222, 0.86)')
        ctx.fillStyle = sun
        ctx.fillRect(0, words - 30, W, H - words + 30)
        sprite(ctx, a.leaves, W - 84, 52, 430, Math.PI * 0.98)
        sprite(ctx, a.leaves, 60, 34, 330, Math.PI * 1.02, -1)
        text.draw(words)
        logoRow(ctx, a, CX, H - 100, 0.68, { ink: '#4a2410', rule: '#c99a6c' })
        return [0, top + h * 0.26]
    },

    // Snowy pines on both sides, and fresh snow under the words
    winter(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#12304f', soft: '#2f5378', pill: '#1f5f99', pillInk: '#ffffff' })
        const top = H - text.height - 96
        const tall = Math.min(400, (top - BAR) * 0.48)
        if (a.pines) ctx.drawImage(a.pines, -62, top + 22 - tall, W + 170, tall) // wider than the frame: the middle stays free
        const drift = (dy) => {
            ctx.beginPath()
            ctx.moveTo(0, top - 6 + dy)
            ctx.bezierCurveTo(W * 0.22, top - 40 + dy, W * 0.38, top + 44 + dy, W * 0.6, top + 22 + dy)
            ctx.bezierCurveTo(W * 0.78, top + 4 + dy, W * 0.88, top - 30 + dy, W, top - 14 + dy)
            ctx.lineTo(W, H)
            ctx.lineTo(0, H)
            ctx.closePath()
        }
        shadowed(ctx, 'rgba(20, 45, 80, 0.55)', 26, -6, () => { drift(0); ctx.fillStyle = '#ffffff'; ctx.fill() })
        ctx.save()
        drift(3)
        ctx.clip()
        if (a.snow) cover(ctx, a.snow, 0, top - 40, W, H - top + 40, [0.5, 0])
        const light = ctx.createLinearGradient(0, top - 20, 0, H)
        light.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
        light.addColorStop(0.3, 'rgba(255, 255, 255, 0.5)')
        light.addColorStop(1, 'rgba(226, 239, 252, 0.35)')
        ctx.fillStyle = light
        ctx.fillRect(0, top - 40, W, H - top + 40)
        ctx.restore()
        snowfall(ctx, top)
        header(ctx, a, '#7fb6e6', { back: photoStrip(a.forest, 0.75, '#1b3a5c', 0.7), ink: '#12304f' })
        text.draw(top + 58)
        return top + 30
    },

    // A real wave, seen from above, washing up over the photo
    sea(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.92)', pill: '#ffffff', pillInk: '#07506a' })
        const words = H - text.height - 48
        const top = words - 196
        const deep = ctx.createLinearGradient(0, words, 0, H)
        deep.addColorStop(0, '#0e7f98')
        deep.addColorStop(1, '#053a52')
        ctx.fillStyle = deep
        ctx.fillRect(0, a.wave ? words + 20 : top + 120, W, H)
        if (a.wave) {
            const h = W * (a.wave.height / a.wave.width)
            const under = newCanvas() // the colour below the wave, only where there is water
            under.height = H
            const u = under.getContext('2d')
            u.drawImage(a.wave, 0, top, W, h)
            u.globalCompositeOperation = 'destination-over'
            u.fillStyle = '#0e7f98'
            u.fillRect(0, top + 170, W, H)
            shadowed(ctx, 'rgba(3, 50, 70, 0.5)', 22, -4, () => ctx.drawImage(under, 0, 0))
        }
        const calm = ctx.createLinearGradient(0, words - 60, 0, H)
        calm.addColorStop(0, 'rgba(5, 62, 84, 0)')
        calm.addColorStop(0.32, 'rgba(5, 62, 84, 0.7)')
        calm.addColorStop(1, 'rgba(4, 42, 62, 0.92)')
        ctx.fillStyle = calm
        ctx.fillRect(0, words - 60, W, H - words + 60)
        header(ctx, a, '#6fe0ea', { back: photoStrip(a.bay, 0.62, '#064a66', 0.6), ink: '#07364a' })
        text.draw(words)
        return top + 130
    },

    // Green rice before the harvest: field and palms behind, ears of rice in front
    rice: (ctx, a, t, H) => realField(ctx, a, t, H, { horizon: 0.4954, near: 190, shade: '10, 44, 18', accent: '#d6ec7a', ink: '#17380f', strip: 0.42 }),
    // Golden fields in the morning mist, with a farmer and a water buffalo
    harvest: (ctx, a, t, H) => realField(ctx, a, t, H, { horizon: 213 / 593, near: 210, shade: '54, 27, 4', accent: '#ffd15c', ink: '#4f2f0a', strip: 0.3 }),
}

/** A real field across the picture. horizon: its height in the photo; near: pixels of field above the words. */
function realField(ctx, a, t, H, { horizon, near, shade, accent, ink, strip }) {
    const text = caption(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.92)', pill: accent, pillInk: ink })
    const words = H - text.height - 50
    const line = words - near
    if (a.field) {
        const h = W * (a.field.height / a.field.width)
        ctx.drawImage(a.field, 0, line - h * horizon, W, h)
    } else {
        ctx.fillStyle = `rgb(${shade})`
        ctx.fillRect(0, line, W, H - line)
    }
    if (a.ears) { // the ears close to us come out of the field without an edge
        const front = newCanvas()
        front.height = H - words + 90
        const f = front.getContext('2d')
        cover(f, a.ears, 0, 0, W, front.height, [0.5, 0.45])
        f.globalCompositeOperation = 'destination-in'
        const fade = f.createLinearGradient(0, 0, 0, 130)
        fade.addColorStop(0, 'rgba(0, 0, 0, 0)')
        fade.addColorStop(1, '#000')
        f.fillStyle = fade
        f.fillRect(0, 0, W, front.height)
        ctx.drawImage(front, 0, words - 90)
    }
    const dusk = ctx.createLinearGradient(0, words - 70, 0, H)
    dusk.addColorStop(0, `rgba(${shade}, 0)`)
    dusk.addColorStop(0.3, `rgba(${shade}, 0.68)`)
    dusk.addColorStop(1, `rgba(${shade}, 0.9)`)
    ctx.fillStyle = dusk
    ctx.fillRect(0, words - 70, W, H - words + 70)
    header(ctx, a, accent, { back: photoStrip(a.ears, strip, `rgb(${shade})`, 0.75), ink })
    text.draw(words)
    return line + 4
}

/** Draws one frame. Returns { canvas, hole }. */
export async function paint(id, H, t) {
    const a = await prepare('', { ...t, greeting: 'សួស្តីឆ្នាំថ្មី បុណ្យអុំទូក' }, { pictures: PICTURES[id] || {} })
    const ctx = newCanvas().getContext('2d')
    setHeight(ctx, H)
    const area = (PAINT[id] || PAINT.modern)(ctx, a, t, H)
    // Where the photo goes: below the strip with the logos, or [top, bottom] when a frame has no strip
    const [top, bottom] = Array.isArray(area) ? area : [BAR - 4, area]
    return { canvas: ctx.canvas, hole: { x: 0, y: top, w: W, h: Math.min(H, Math.round(bottom)) - top } }
}
