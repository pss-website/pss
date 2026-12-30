// The drawings of the photo frames. They share their ornaments with the tickets.
import { W, TextBlock, at, circle, icon, logos, newCanvas, prepare, roundRect, setHeight, shadowed } from '../tickets/kit'
import { flowerWall, goldFill } from '../tickets/ornaments'
import { THEMES, cover } from '../tickets/nature'
import palaceUrl from '@/assets/images/frames/palace.webp'
import goldUrl from '@/assets/images/frames/firework-gold.webp'
import orangeUrl from '@/assets/images/frames/firework-orange.webp'
import flowersUrl from '@/assets/images/frames/frangipani-group.webp'
import flowerUrl from '@/assets/images/frames/frangipani.webp'
import bayonUrl from '@/assets/images/frames/bayon.webp'
import lotusUrl from '@/assets/images/frames/lotus.webp'
import marigold1Url from '@/assets/images/frames/marigold-1.webp'
import marigold2Url from '@/assets/images/frames/marigold-2.webp'
import marigold3Url from '@/assets/images/frames/marigold-3.webp'
import lightsUrl from '@/assets/images/frames/lights.webp'
import balloonPinkUrl from '@/assets/images/frames/balloon-pink.webp'
import balloonRoseUrl from '@/assets/images/frames/balloon-rose.webp'
import balloonBlueUrl from '@/assets/images/frames/balloon-blue.webp'
import balloonYellowUrl from '@/assets/images/frames/balloon-yellow.webp'
import balloonGoldUrl from '@/assets/images/frames/balloon-gold.webp'
import facadeUrl from '@/assets/images/frames/facade.webp'
import towersLeftUrl from '@/assets/images/frames/towers-left.webp'
import towersRightUrl from '@/assets/images/frames/towers-right.webp'
import handshakeUrl from '@/assets/images/frames/handshake.webp'
import stationeryUrl from '@/assets/images/frames/stationery.webp'
import capUrl from '@/assets/images/frames/grad-cap.webp'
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
    khmer: { bayon: bayonUrl },
    newyear: { flowers: flowersUrl, flower: flowerUrl, lotus: lotusUrl, m1: marigold1Url, m2: marigold2Url, m3: marigold3Url },
    water: { palace: palaceUrl, gold: goldUrl, orange: orangeUrl, lotus: lotusUrl },
    party: { lights: lightsUrl, pink: balloonPinkUrl, rose: balloonRoseUrl, blue: balloonBlueUrl, yellow: balloonYellowUrl, gold2: balloonGoldUrl },
    modern: { facade: facadeUrl },
    career: { left: towersLeftUrl, right: towersRightUrl, shake: handshakeUrl },
    workshop: { things: stationeryUrl },
    ceremony: { cap: capUrl, lights: lightsUrl },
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
    logoPair(ctx, a, x, y, { ink, rule })
}
/** The logos of that card, without the card. */
function logoPair(ctx, a, x, y, { ink, rule }) {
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

/** A tab that rises from the bottom edge, for the logos. half: half of its flat width. */
function tab(ctx, H, height, line, plate, half = 250) {
    for (const [grow, fill] of [[6, line], [0, plate]]) {
        const up = H - height + 6 - grow
        const w = half + grow
        ctx.beginPath()
        ctx.moveTo(CX - w - 102, H)
        ctx.bezierCurveTo(CX - w - 46, H, CX - w - 66, up, CX - w, up)
        ctx.lineTo(CX + w, up)
        ctx.bezierCurveTo(CX + w + 66, up, CX + w + 46, H, CX + w + 102, H)
        ctx.fillStyle = fill
        ctx.fill()
    }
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

const pseudo = (i, n) => (Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1 // the same "random" picture every time
const rnd = (i, n) => Math.abs(pseudo(i, n))

// ---------- the frames: each draws on a clear canvas and returns the line where the photo ends ----------

const PAINT = {
    // The stone towers of Bayon in the evening sun, above dark stone; the logos on a carved plaque
    khmer(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#ffe2a0', soft: 'rgba(255, 240, 212, 0.9)', pill: '#e3b04b', pillInk: '#2a1006', font: a.display, width: 900, sizes: [58, 50, 42, 36], lines: 2 })
        const PLAQUE = 104
        const words = H - PLAQUE - text.height - 56
        const h = a.bayon ? W * (a.bayon.height / a.bayon.width) : 0
        const top = words - 312
        const glow = ctx.createLinearGradient(0, top + 125, 0, top + 330) // evening light behind the towers
        glow.addColorStop(0, 'rgba(255, 176, 74, 0)')
        glow.addColorStop(1, 'rgba(255, 170, 66, 0.72)')
        ctx.fillStyle = glow
        ctx.fillRect(0, top + 125, W, 205)
        if (a.bayon) ctx.drawImage(a.bayon, 0, top, W, h)
        const dark = ctx.createLinearGradient(0, words - 170, 0, H)
        dark.addColorStop(0, 'rgba(42, 14, 8, 0)')
        dark.addColorStop(0.18, 'rgba(42, 14, 8, 0.72)')
        dark.addColorStop(0.28, '#2a0e08')
        dark.addColorStop(1, '#170604')
        ctx.fillStyle = dark
        ctx.fillRect(0, words - 170, W, H - words + 170)
        const gold = goldFill(ctx, 0, 0, W, H)
        // A fine double line with stepped corners, as around a temple gallery
        const steps = (d) => {
            const s = 26
            ctx.beginPath()
            ctx.moveTo(d + 2 * s, d)
            for (const [x, y] of [[W - d - 2 * s, d], [W - d - 2 * s, d + s], [W - d - s, d + s], [W - d - s, d + 2 * s], [W - d, d + 2 * s], [W - d, H - d - 2 * s], [W - d - s, H - d - 2 * s], [W - d - s, H - d - s], [W - d - 2 * s, H - d - s], [W - d - 2 * s, H - d], [d + 2 * s, H - d], [d + 2 * s, H - d - s], [d + s, H - d - s], [d + s, H - d - 2 * s], [d, H - d - 2 * s], [d, d + 2 * s], [d + s, d + 2 * s], [d + s, d + s], [d + 2 * s, d + s]]) ctx.lineTo(x, y)
            ctx.closePath()
        }
        shadowed(ctx, 'rgba(30, 8, 0, 0.55)', 10, 1, () => {
            ctx.strokeStyle = gold
            for (const [d, w] of [[20, 5], [32, 1.8]]) {
                steps(d)
                ctx.lineWidth = w
                ctx.stroke()
            }
        })
        text.draw(words)
        // The plaque stands on the line
        const y = H - PLAQUE - 12
        const plaque = (g) => {
            const x0 = CX - 282 - g
            const x1 = CX + 282 + g
            const s = 14
            ctx.beginPath()
            for (const [x, yy] of [[x0 + s, y - g], [x1 - s, y - g], [x1 - s, y - g + s], [x1, y - g + s], [x1, y + 92 + g - s], [x1 - s, y + 92 + g - s], [x1 - s, y + 92 + g], [x0 + s, y + 92 + g], [x0 + s, y + 92 + g - s], [x0, y + 92 + g - s], [x0, y - g + s], [x0 + s, y - g + s]]) ctx.lineTo(x, yy)
            ctx.closePath()
        }
        plaque(6)
        ctx.fillStyle = gold
        ctx.fill()
        plaque(0)
        ctx.fillStyle = '#fff8e8'
        ctx.fill()
        logoRow(ctx, a, CX, y + 10, 0.65, { ink: '#3a1408', rule: '#d9ab55' })
        return [0, top + h * 0.56]
    },

    // Garlands of real marigolds, lotus and frangipani on silk; the logos on a tab at the foot
    newyear(ctx, a, t, H) {
        const TAB = 100
        const text = caption(ctx, a, t, {
            color: '#fff4d6', soft: 'rgba(255, 244, 214, 0.9)', pill: '#f6c453', pillInk: '#5a0a1e', width: 620, greeting: ['សួស្តីឆ្នាំថ្មី', 'Happy Khmer New Year', '#ffd980'],
        })
        const words = H - TAB - text.height - 28
        const top = words - 74
        const gold = goldFill(ctx, 0, top - 60, W, H)
        const silk = ctx.createLinearGradient(0, top - 40, W, H)
        silk.addColorStop(0, '#b3124a')
        silk.addColorStop(0.45, '#8c0d38')
        silk.addColorStop(0.62, '#a81245')
        silk.addColorStop(1, '#5a0a1e')
        const wave = (dy) => {
            ctx.beginPath()
            ctx.moveTo(0, top + 6 + dy)
            ctx.quadraticCurveTo(CX, top + 92 + dy, W, top + 6 + dy)
            ctx.lineTo(W, H)
            ctx.lineTo(0, H)
            ctx.closePath()
        }
        shadowed(ctx, 'rgba(60, 0, 20, 0.5)', 28, -4, () => {
            wave(-12)
            ctx.fillStyle = gold
            ctx.fill()
        })
        wave(0)
        ctx.fillStyle = silk
        ctx.fill()
        ctx.save()
        ctx.clip()
        flowerWall(ctx, 0, top - 20, W, H - top + 20, 84, 'rgba(255, 217, 128, 0.1)')
        ctx.restore()
        const heads = [a.m1, a.m2, a.m3]
        // One string of marigolds along a curve
        const string = (p, c, q, n, size, seed) => {
            for (let i = 0; i <= n; i++) {
                const s = i / n
                const at2 = (j) => (1 - s) ** 2 * p[j] + 2 * s * (1 - s) * c[j] + s * s * q[j]
                sprite(ctx, heads[(i + seed) % 3], at2(0), at2(1), size * (0.92 + rnd(i, seed) * 0.16), rnd(i, seed + 5) * 6)
            }
        }
        for (const s of [-1, 1]) {
            const x = (d) => CX + s * (CX - d)
            // From the top corners
            string([x(-10), 190], [x(90), 150], [x(236), -14], 9, 62, 1)
            string([x(20), 170], [x(24), 260], [x(24), 372], 5, 54, 2)
            sprite(ctx, a.flower, x(26), 414, 96, s * 1.2, s)
            // At the foot
            string([x(-6), top + 14], [x(200), top + 60], [x(320), top + 66], 7, 60, 3)
            sprite(ctx, a.lotus, x(96), top + 104, 276, s * -0.16, s)
            sprite(ctx, a.flowers, x(54), H - 72, 250, s * 0.35, s)
            sprite(ctx, a.flower, x(146), H - 30, 140, s * 0.6, s)
            sprite(ctx, heads[1], x(150), H - 146, 78, 1)
        }
        text.draw(words)
        tab(ctx, H, TAB, gold, '#fffaf0', 262)
        logoRow(ctx, a, CX, H - TAB + 18, 0.62, { ink: '#5a0a1e', rule: '#e0b04c' })
        return [0, top + 40]
    },

    // The Royal Palace and lotus lights on the river under fireworks; the logos on a festival flag
    water(ctx, a, t, H) {
        const text = brief(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.88)', accent: '#ffc94d', accentInk: '#0a1a40', sizes: [54, 46, 40], greeting: ['បុណ្យអុំទូក', 'Water Festival', '#ffd978'] })
        const words = H - text.height - 36
        const shore = words - 88
        sprite(ctx, a.gold, W - 112, 176, 300)
        sprite(ctx, a.orange, W - 24, 350, 190, 0.3)
        const dusk = ctx.createLinearGradient(0, shore - 156, 0, shore)
        dusk.addColorStop(0, 'rgba(10, 22, 64, 0)')
        dusk.addColorStop(1, 'rgba(10, 22, 64, 0.94)')
        ctx.fillStyle = dusk
        ctx.fillRect(0, shore - 156, W, 158)
        const river = ctx.createLinearGradient(0, shore, 0, H)
        river.addColorStop(0, '#1b2f66')
        river.addColorStop(0.35, '#0d1f4e')
        river.addColorStop(1, '#050d28')
        ctx.fillStyle = river
        ctx.fillRect(0, shore, W, H - shore)
        const pw = 420
        const ph = a.palace ? pw * (a.palace.height / a.palace.width) : 0
        const px = W - pw - 24
        if (a.palace) {
            shadowed(ctx, 'rgba(255, 190, 80, 0.7)', 26, 0, () => ctx.drawImage(a.palace, px, shore - ph + 5, pw, ph))
            // Its light on the water: the picture upside down, moved by small waves
            ctx.save()
            for (let y = 0; y < 250; y += 2) {
                ctx.globalAlpha = 0.62 * (1 - y / 250)
                const from = a.palace.height * (1 - (y + 2) / 290)
                ctx.drawImage(a.palace, 0, Math.max(0, from), a.palace.width, 3, px + 6 * Math.sin(y / 4) * (0.3 + y / 110), shore + y, pw, 2.6)
            }
            ctx.restore()
        }
        // Lights of the city on the other bank
        for (let i = 0; i < 46; i++) {
            const x = rnd(i, 31) * (px - 10)
            const warm = i % 4 ? '255, 196, 104' : '160, 214, 255'
            const r = 3 + rnd(i, 32) * 5
            const g = ctx.createRadialGradient(x, shore - 5, 0, x, shore - 5, r * 2)
            g.addColorStop(0, `rgba(${warm}, 0.95)`)
            g.addColorStop(1, `rgba(${warm}, 0)`)
            circle(ctx, x, shore - 5 - rnd(i, 33) * 16, r * 2, g)
            const s = ctx.createLinearGradient(0, shore, 0, shore + 110)
            s.addColorStop(0, `rgba(${warm}, 0.34)`)
            s.addColorStop(1, `rgba(${warm}, 0)`)
            ctx.fillStyle = s
            ctx.fillRect(x - 2, shore, 4, 40 + rnd(i, 34) * 70)
        }
        // Lotus flowers with a candle, floating
        for (const [x, y, w] of [[112, shore + 26, 140], [330, shore + 6, 90], [490, shore + 40, 112], [W - 74, H - 70, 170]]) {
            const g = ctx.createRadialGradient(x, y - w * 0.1, 0, x, y - w * 0.1, w * 1.1)
            g.addColorStop(0, 'rgba(255, 196, 92, 0.66)')
            g.addColorStop(1, 'rgba(255, 176, 72, 0)')
            circle(ctx, x, y - w * 0.1, w * 1.1, g)
            if (!a.lotus) continue
            const h = w * 0.56 // seen from the side
            ctx.save()
            ctx.globalAlpha = 0.3
            ctx.translate(x, y + h * 0.42)
            ctx.scale(1, -0.6)
            ctx.drawImage(a.lotus, -w / 2, -h, w, h)
            ctx.restore()
            ctx.drawImage(a.lotus, x - w / 2, y - h / 2, w, h)
            const f = ctx.createRadialGradient(x, y - h * 0.16, 0, x, y - h * 0.16, w * 0.2)
            f.addColorStop(0, '#fffbe0')
            f.addColorStop(0.35, 'rgba(255, 214, 110, 0.9)')
            f.addColorStop(1, 'rgba(255, 170, 60, 0)')
            circle(ctx, x, y - h * 0.16, w * 0.2, f)
        }
        // The flag
        const gold = goldFill(ctx, 40, 0, 290, 260)
        const flag = (g) => {
            ctx.beginPath()
            ctx.moveTo(22 - g, -10)
            ctx.lineTo(254 + g, -10)
            ctx.lineTo(254 + g, 246 + g)
            ctx.lineTo(138, 214 + g)
            ctx.lineTo(22 - g, 246 + g)
            ctx.closePath()
        }
        shadowed(ctx, 'rgba(0, 0, 20, 0.45)', 20, 5, () => {
            flag(7)
            ctx.fillStyle = gold
            ctx.fill()
        })
        flag(0)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.save()
        ctx.translate(25, 6)
        ctx.scale(0.84, 0.84)
        logoPair(ctx, a, 0, 0, { ink: '#0a1a40', rule: '#ffc94d' })
        ctx.restore()
        text.draw(62, words)
        return [0, shore]
    },

    // Real balloons and golden lights; the logos on a white pill
    party(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.9)', pill: '#ffd36b', pillInk: '#3b0a57', sizes: [70, 60, 50] })
        const words = H - text.height - 142
        const top = words - 150
        const night = ctx.createLinearGradient(0, top, 0, H)
        night.addColorStop(0, 'rgba(40, 8, 68, 0)')
        night.addColorStop(0.24, 'rgba(40, 8, 68, 0.84)')
        night.addColorStop(0.42, '#2a0a4c')
        night.addColorStop(1, '#140428')
        ctx.fillStyle = night
        ctx.fillRect(0, top, W, H - top)
        if (a.lights) {
            const lh = W * (a.lights.height / a.lights.width)
            const part = newCanvas()
            part.height = Math.round(lh)
            const p = part.getContext('2d')
            p.drawImage(a.lights, 0, 0, W, lh)
            p.globalCompositeOperation = 'destination-in'
            const fade = p.createLinearGradient(0, 0, 0, lh)
            for (const [s, v] of [[0, 0], [0.22, 0.95], [0.42, 0.34], [1, 0.16]]) fade.addColorStop(s, `rgba(0, 0, 0, ${v})`)
            p.fillStyle = fade
            p.fillRect(0, 0, W, lh)
            ctx.drawImage(part, 0, top - 40)
            // The same lights, large and few, down both sides
            const sides = newCanvas()
            sides.height = Math.round(top + 80)
            const q = sides.getContext('2d')
            cover(q, a.lights, 0, 0, W, top + 80, [0.5, 0.5])
            q.globalCompositeOperation = 'destination-in'
            const across = q.createLinearGradient(0, 0, W, 0)
            for (const [s, v] of [[0, 0.8], [0.2, 0], [0.8, 0], [1, 0.8]]) across.addColorStop(s, `rgba(0, 0, 0, ${v})`)
            q.fillStyle = across
            q.fillRect(0, 0, W, top + 80)
            ctx.drawImage(sides, 0, 0)
        }
        // Balloons on ribbons: [picture, from the side, height, width]
        for (const s of [-1, 1]) {
            const set = s < 0
                ? [[a.blue, 40, 300, 150], [a.gold2, 176, 236, 128], [a.pink, 70, 142, 178], [a.rose, 164, 372, 118]]
                : [[a.rose, 168, 214, 136], [a.yellow, 44, 306, 158], [a.pink, 156, 366, 112], [a.blue, 78, 128, 172]]
            const knot = [CX + s * (CX - 72), words + 40]
            for (const [img, d, y, w] of set) {
                if (!img) continue
                const x = CX + s * (CX - d)
                const h = w * 1.14
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'
                ctx.lineWidth = 2
                ctx.beginPath()
                ctx.moveTo(x, y + h / 2 + 8)
                ctx.quadraticCurveTo(x - s * 26, (y + knot[1]) / 2 + 60, ...knot)
                ctx.stroke()
                shadowed(ctx, 'rgba(20, 0, 40, 0.35)', 18, 6, () => ctx.drawImage(img, x - w / 2, y - h / 2, w, h))
                ctx.beginPath()
                ctx.moveTo(x, y + h / 2 - 4)
                ctx.lineTo(x - 9, y + h / 2 + 11)
                ctx.lineTo(x + 9, y + h / 2 + 11)
                ctx.closePath()
                ctx.fillStyle = 'rgba(255, 255, 255, 0.75)'
                ctx.fill()
            }
        }
        foil(ctx, H, top)
        text.draw(words)
        roundRect(ctx, CX - 270, H - 116, 540, 88, 44)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        logoRow(ctx, a, CX, H - 107, 0.62, { ink: '#2b0a52', rule: '#ffd36b' })
        return [0, top + 30]
    },

    // A clean white card in front of a real glass front; the logos are part of the card
    modern(ctx, a, t, H) {
        const text = brief(ctx, a, t, { color: '#0b1b3f', soft: '#3c4a68', accent: '#0077ff', accentInk: '#ffffff', width: 860, sizes: [68, 58, 50, 42] })
        const M = 44
        const card = text.height + 40 + 44 + 98
        const y = H - M - card
        const top = y - 92
        const front = () => {
            ctx.beginPath()
            ctx.moveTo(0, top + 96)
            ctx.lineTo(W, top - 74)
            ctx.lineTo(W, H)
            ctx.lineTo(0, H)
            ctx.closePath()
        }
        ctx.save()
        ctx.translate(0, -16)
        front()
        ctx.fillStyle = '#19d3ff'
        ctx.fill()
        ctx.restore()
        ctx.save()
        front()
        ctx.clip()
        ctx.fillStyle = '#0b4fd0'
        ctx.fillRect(0, top - 80, W, H - top + 80)
        if (a.facade) cover(ctx, a.facade, 0, top - 80, W, H - top + 80, [0.5, 0.2])
        const blue = ctx.createLinearGradient(0, H, W, top)
        blue.addColorStop(0, 'rgba(6, 26, 92, 0.86)')
        blue.addColorStop(0.6, 'rgba(0, 84, 220, 0.55)')
        blue.addColorStop(1, 'rgba(0, 170, 255, 0.28)')
        ctx.fillStyle = blue
        ctx.fillRect(0, top - 80, W, H - top + 80)
        ctx.restore()
        shadowed(ctx, 'rgba(4, 18, 66, 0.45)', 44, 16, () => {
            roundRect(ctx, M, y, W - 2 * M, card, 40)
            ctx.fillStyle = '#ffffff'
            ctx.fill()
        })
        text.draw(M + 48, y + 40)
        ctx.fillStyle = '#e3e9f4'
        ctx.fillRect(M + 48, H - M - 108, W - 2 * M - 96, 2)
        logoRow(ctx, a, M + 48 + 232, H - M - 90, 0.65, { ink: '#0b1b3f', rule: '#c9d5ea' })
        const bar = ctx.createLinearGradient(W - 300, 0, W - M - 48, 0)
        bar.addColorStop(0, '#0077ff')
        bar.addColorStop(1, '#19d3ff')
        for (const [i, w] of [92, 40, 14].entries()) {
            roundRect(ctx, W - M - 48 - [170, 66, 14][i], H - M - 58, w, 12, 6)
            ctx.fillStyle = bar
            ctx.fill()
        }
        return [0, top + 86]
    },

    // Glass towers on both sides and a real handshake; the logos on a white band at the foot
    career(ctx, a, t, H) {
        const BAND = 112
        const text = brief(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.9)', accent: '#f58220', accentInk: '#ffffff', width: 640, sizes: [62, 54, 46, 40] })
        const words = H - BAND - text.height - 44
        const top = words - 60
        const tall = (img, x, w, foot, flip = 1) => {
            if (!img) return
            const h = w * (img.height / img.width)
            shadowed(ctx, 'rgba(5, 18, 45, 0.45)', 26, 0, () => {
                ctx.save()
                ctx.translate(x, foot - h)
                ctx.scale(flip, 1)
                ctx.drawImage(img, flip < 0 ? -w : 0, 0, w, h)
                ctx.restore()
            })
        }
        tall(a.left, 0, 282, top + 70)
        tall(a.right, W - 236, 236, Math.max(top + 70, 236 * 4.386))
        const navy = ctx.createLinearGradient(0, top, W, H)
        navy.addColorStop(0, '#0d2350')
        navy.addColorStop(1, '#071430')
        const panel = (dy) => {
            ctx.beginPath()
            ctx.moveTo(0, top + dy)
            ctx.lineTo(W * 0.56, top + dy)
            ctx.lineTo(W * 0.56 + 62, top + 40 + dy)
            ctx.lineTo(W, top + 40 + dy)
            ctx.lineTo(W, H)
            ctx.lineTo(0, H)
            ctx.closePath()
        }
        panel(-12)
        ctx.fillStyle = '#f58220'
        ctx.fill()
        ctx.save()
        panel(0)
        ctx.fillStyle = navy
        ctx.fill()
        ctx.clip()
        if (a.shake) {
            const h = Math.max(H - BAND - top, 420)
            const w = h * (a.shake.width / a.shake.height)
            const part = newCanvas()
            part.height = Math.round(h)
            const p = part.getContext('2d')
            p.drawImage(a.shake, W - w * 0.76, 0, w, h)
            p.globalCompositeOperation = 'destination-in'
            const fade = p.createLinearGradient(W - w * 0.7, 0, W - w * 0.34, 0)
            fade.addColorStop(0, 'rgba(0, 0, 0, 0)')
            fade.addColorStop(1, '#000')
            p.fillStyle = fade
            p.fillRect(0, 0, W, h)
            ctx.drawImage(part, 0, top)
            const tint = ctx.createLinearGradient(0, 0, W, 0) // the colours of the frame over the photo
            tint.addColorStop(0, '#0d2350')
            tint.addColorStop(0.45, 'rgba(13, 35, 80, 0.88)')
            tint.addColorStop(0.72, 'rgba(13, 35, 80, 0.34)')
            tint.addColorStop(1, 'rgba(13, 35, 80, 0.22)')
            ctx.fillStyle = tint
            ctx.fillRect(0, top, W, H - top)
        }
        ctx.restore()
        text.draw(62, words)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, H - BAND, W, BAND)
        ctx.fillStyle = '#f58220'
        ctx.fillRect(0, H - BAND, W, 6)
        logoRow(ctx, a, 62 + 246, H - BAND + 20, 0.69, { ink: '#0d2350', rule: '#f5b98a' })
        ctx.save()
        ctx.globalAlpha = 0.9
        for (let i = 0; i < 5; i++) { // steps going up, like a career
            ctx.fillStyle = i === 4 ? '#f58220' : '#0d2350'
            ctx.fillRect(W - 62 - (5 - i) * 34, H - 24 - (i + 1) * 13, 24, (i + 1) * 13)
        }
        ctx.restore()
        return [0, top + 34]
    },

    // A torn sheet of paper with real pencils on it; the logos are printed on the paper
    workshop(ctx, a, t, H) {
        const text = brief(ctx, a, t, { color: '#10312f', soft: '#3c5654', accent: '#ff5a4e', accentInk: '#ffffff', width: 760, sizes: [66, 56, 48, 40] })
        const words = H - text.height - 146
        const top = words - 118
        const torn = (seed, lift) => {
            ctx.beginPath()
            ctx.moveTo(0, H)
            for (let i = 0; i <= 120; i++) {
                const x = (i / 120) * W
                ctx.lineTo(x, top + 34 - (x / W) * 76 - lift + 11 * Math.sin(i / 6 + seed) + (rnd(i, seed) - 0.5) * 11)
            }
            ctx.lineTo(W, H)
            ctx.closePath()
        }
        shadowed(ctx, 'rgba(10, 30, 30, 0.4)', 26, -4, () => {
            torn(3, 17)
            ctx.fillStyle = '#ffcf3f'
            ctx.fill()
        })
        shadowed(ctx, 'rgba(10, 30, 30, 0.35)', 12, -2, () => {
            torn(7, 0)
            ctx.fillStyle = '#ffffff'
            ctx.fill()
        })
        ctx.save()
        torn(7, -7)
        ctx.clip()
        const paper = ctx.createLinearGradient(0, top, W, H)
        paper.addColorStop(0, '#fbfaf5')
        paper.addColorStop(1, '#f0efe7')
        ctx.fillStyle = paper
        ctx.fillRect(0, top - 80, W, H - top + 80)
        ctx.fillStyle = 'rgba(40, 150, 170, 0.1)' // squared paper
        for (let x = 30; x < W; x += 44) ctx.fillRect(x, top - 80, 1.5, H - top + 80)
        for (let y = H - 14; y > top - 80; y -= 44) ctx.fillRect(0, y, W, 1.5)
        ctx.restore()
        if (a.things) {
            // Parts of one photo, laid along the edge and at the right
            const lay = (sx, sy, sw, sh, x, y, w, angle = 0) => at(ctx, x, y, () => {
                const h = w * (sh / sw)
                const k = a.things.width / 1300
                shadowed(ctx, 'rgba(10, 30, 30, 0.38)', 9, 6, () => ctx.drawImage(a.things, sx * k, sy * k, sw * k, sh * k, -w / 2, -h / 2, w, h))
            }, angle)
            lay(370, 175, 450, 430, W - 168, words + 26, 350, 0.08)
            lay(80, 0, 190, 650, 70, top - 34, 104, -1.75)
            lay(1080, 280, 170, 480, W - 92, H - 150, 112, 0.35)
            lay(250, 670, 330, 190, 400, top + 70, 230, 0.1)
        }
        text.draw(62, words)
        logoRow(ctx, a, 62 + 246, H - 104, 0.69, { ink: '#10312f', rule: '#ffcf3f' })
        return [0, top + 60]
    },

    // A diploma with a real cap and golden lights; the logos are printed on the diploma
    ceremony(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#12224a', soft: '#46506e', pill: '#12224a', pillInk: '#ffe2a0', font: a.display, width: 860, sizes: [62, 54, 46, 38] })
        const words = H - text.height - 158
        const top = words - 58
        const gold = goldFill(ctx, 0, top, W, H)
        const navy = ctx.createLinearGradient(0, top - 190, 0, top + 120)
        navy.addColorStop(0, 'rgba(12, 24, 60, 0)')
        navy.addColorStop(0.7, 'rgba(12, 24, 60, 0.92)')
        navy.addColorStop(1, '#0c183c')
        ctx.fillStyle = navy
        ctx.fillRect(0, top - 190, W, H - top + 190)
        if (a.lights) {
            const lh = 420
            const part = newCanvas()
            part.height = lh
            const p = part.getContext('2d')
            cover(p, a.lights, 0, 0, W, lh, [0.5, 0.9])
            p.globalCompositeOperation = 'destination-in'
            const fade = p.createLinearGradient(0, 0, 0, lh)
            for (const [s, v] of [[0, 0], [0.45, 0.85], [1, 0.9]]) fade.addColorStop(s, `rgba(0, 0, 0, ${v})`)
            p.fillStyle = fade
            p.fillRect(0, 0, W, lh)
            ctx.drawImage(part, 0, top - 230)
        }
        const M = 34
        shadowed(ctx, 'rgba(0, 0, 0, 0.5)', 34, 8, () => {
            roundRect(ctx, M, top, W - 2 * M, H - top - M, 10)
            const paper = ctx.createLinearGradient(0, top, W, H)
            paper.addColorStop(0, '#fffdf5')
            paper.addColorStop(1, '#f6ecd2')
            ctx.fillStyle = paper
            ctx.fill()
        })
        ctx.strokeStyle = gold
        for (const [d, w] of [[14, 5], [24, 1.6]]) {
            ctx.lineWidth = w
            ctx.strokeRect(M + d, top + d, W - 2 * M - 2 * d, H - top - M - 2 * d)
        }
        sprite(ctx, a.cap, W - 176, top - 18, 330, 0.1)
        text.draw(words)
        ctx.fillStyle = gold
        ctx.fillRect(CX - 240, H - M - 116, 480, 2)
        logoRow(ctx, a, CX, H - M - 104, 0.62, { ink: '#12224a', rule: '#d9b45f' })
        return [0, top + 10]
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
        tab(ctx, H, TAB, '#ffb067', '#fffaf4')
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
