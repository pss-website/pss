// The drawings of the photo frames. They share their ornaments with the tickets.
import { W, TextBlock, at, circle, icon, logos, newCanvas, prepare, roundRect, setHeight, shadowed } from '../tickets/kit'
import { flowerWall, goldFill } from '../tickets/ornaments'
import { cover } from '../tickets/nature'
import goldUrl from '@/assets/images/frames/firework-gold.webp'
import orangeUrl from '@/assets/images/frames/firework-orange.webp'
import flowersUrl from '@/assets/images/frames/frangipani-group.webp'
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
import pagodaUrl from '@/assets/images/frames/pagoda.webp'
import buddhaUrl from '@/assets/images/frames/buddha.webp'
import potUrl from '@/assets/images/frames/clay-pot.webp'
import seedUrl from '@/assets/images/frames/angkunh.webp'
import riverUrl from '@/assets/images/frames/gold-water.webp'
import rowerUrl from '@/assets/images/frames/rower.webp'
import cablesUrl from '@/assets/images/frames/cables.webp'
import serversUrl from '@/assets/images/frames/servers.webp'
import circuitUrl from '@/assets/images/frames/circuit.webp'
import armUrl from '@/assets/images/frames/robot-arm.webp'
import angkorUrl from '@/assets/images/tickets/angkor-wat.webp'
import pinesUrl from '@/assets/images/frames/winter-trees.webp'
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
    newyear: { flowers: flowersUrl, lotus: lotusUrl, m1: marigold1Url, m2: marigold2Url, m3: marigold3Url, pagoda: pagodaUrl, buddha: buddhaUrl, pot: potUrl, seed: seedUrl },
    water: { gold: goldUrl, orange: orangeUrl, lotus: lotusUrl, river: riverUrl, rower: rowerUrl, angkor: angkorUrl },
    party: { lights: lightsUrl, pink: balloonPinkUrl, rose: balloonRoseUrl, blue: balloonBlueUrl, yellow: balloonYellowUrl, gold2: balloonGoldUrl },
    modern: { facade: facadeUrl },
    career: { left: towersLeftUrl, right: towersRightUrl, shake: handshakeUrl },
    workshop: { things: stationeryUrl },
    ceremony: { cap: capUrl, lights: lightsUrl },
    sunset: { palmsLeft: palmsLeftUrl, palmsRight: palmsRightUrl, glow: glowUrl },
    mountain: { ridges: ridgesUrl },
    sky: { clouds: cloudsUrl },
    summer: { beach: beachUrl, sand: sandUrl, leaves: leavesUrl },
    winter: { pines: pinesUrl, snow: snowUrl },
    sea: { wave: waveUrl },
    rice: { field: riceFieldUrl, ears: riceEarsUrl },
    harvest: { field: harvestFieldUrl, ears: harvestEarsUrl },
    code: {},
    network: { cables: cablesUrl },
    ai: { circuit: circuitUrl, arm: armUrl },
    cyber: { servers: serversUrl },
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
        const y = rnd(i, 22) * (top + 60)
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
        const y = 20 + rnd(i, 2) * (H - 40)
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

// ---------- the frames: each draws on a clear canvas and returns [top, bottom] of the place for the photo ----------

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

    // Khmer New Year at the pagoda: Buddha, lotus, marigolds and krama, with things from the games
    // (a clay pot, a chhoung ball and angkunh seeds); the logos on a tab at the foot
    newyear(ctx, a, t, H) {
        const TAB = 100
        const text = caption(ctx, a, t, {
            color: '#fff4d6', soft: 'rgba(255, 244, 214, 0.92)', pill: '#f6c453', pillInk: '#5a0a1e', width: 640, greeting: ['សួស្តីឆ្នាំថ្មី', 'Happy Khmer New Year', '#ffd980'],
        })
        const words = H - TAB - text.height - 26
        const top = words - 62
        const gold = goldFill(ctx, 0, top - 60, W, H)
        // Morning light behind the pagoda
        const morning = ctx.createLinearGradient(0, top - 150, 0, top + 40)
        morning.addColorStop(0, 'rgba(255, 196, 92, 0)')
        morning.addColorStop(1, 'rgba(255, 186, 78, 0.78)')
        ctx.fillStyle = morning
        ctx.fillRect(0, top - 150, W, 200)
        if (a.pagoda) {
            const w = 500
            const h = w * (a.pagoda.height / a.pagoda.width)
            shadowed(ctx, 'rgba(120, 50, 0, 0.35)', 18, 2, () => ctx.drawImage(a.pagoda, W - w + 74, top + 34 - h, w, h))
        }
        if (a.buddha) {
            const w = 226
            const h = w * (a.buddha.height / a.buddha.width)
            const x = 142
            const y = top + 26 - h
            const halo = ctx.createRadialGradient(x, y + 62, 20, x, y + 62, 150)
            halo.addColorStop(0, 'rgba(255, 244, 196, 0.95)')
            halo.addColorStop(0.5, 'rgba(255, 210, 110, 0.5)')
            halo.addColorStop(1, 'rgba(255, 200, 90, 0)')
            circle(ctx, x, y + 62, 150, halo)
            shadowed(ctx, 'rgba(120, 50, 0, 0.4)', 18, 3, () => ctx.drawImage(a.buddha, x - w / 2, y, w, h))
        }
        const silk = ctx.createLinearGradient(0, top - 40, W, H)
        silk.addColorStop(0, '#b3124a')
        silk.addColorStop(0.45, '#8c0d38')
        silk.addColorStop(0.62, '#a81245')
        silk.addColorStop(1, '#5a0a1e')
        ctx.fillStyle = silk
        ctx.fillRect(0, top + 20, W, H - top)
        flowerWall(ctx, 0, top + 40, W, H - top - 40, 84, 'rgba(255, 217, 128, 0.1)')
        krama(ctx, top + 8, 58)
        const heads = [a.m1, a.m2, a.m3]
        const string = (p, c, q, n, size, seed) => {
            for (let i = 0; i <= n; i++) {
                const s = i / n
                const at2 = (j) => (1 - s) ** 2 * p[j] + 2 * s * (1 - s) * c[j] + s * s * q[j]
                sprite(ctx, heads[(i + seed) % 3], at2(0), at2(1), size * (0.92 + rnd(i, seed) * 0.16), rnd(i, seed + 5) * 6)
            }
        }
        for (const s of [-1, 1]) {
            const x = (d) => CX + s * (CX - d)
            string([x(-10), 150], [x(70), 120], [x(214), -16], 8, 56, 1)
            sprite(ctx, a.lotus, x(72), top + 92, 196, s * -0.12, s)
            sprite(ctx, a.flowers, x(48), H - 66, 214, s * 0.35, s)
        }
        // Games: the pot to break, the ball of krama to throw, the seeds to knock down
        rope(ctx, W - 78, -10, 172)
        sprite(ctx, a.pot, W - 78, 226, 128, 0.05)
        rope(ctx, 78, -10, 170)
        chhoung(ctx, 78, 206, 44)
        for (const [x, y, w, r] of [[196, H - 52, 74, 0.3], [140, H - 126, 64, 1.7], [W - 196, H - 52, 74, 2.6], [W - 140, H - 126, 64, 0.9]]) sprite(ctx, a.seed, x, y, w, r)
        text.draw(words)
        tab(ctx, H, TAB, gold, '#fffaf0', 236)
        logoRow(ctx, a, CX, H - TAB + 20, 0.58, { ink: '#5a0a1e', rule: '#e0b04c' })
        return [0, top + 30]
    },

    // The boat race and a lit float (pratip) on the river, under fireworks; the logos on a festival flag
    water(ctx, a, t, H) {
        const text = brief(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.9)', accent: '#ffc94d', accentInk: '#0a1a40', sizes: [52, 44, 38], greeting: ['បុណ្យអុំទូក', 'Water Festival', '#ffd978'] })
        const words = H - text.height - 34
        const shore = words - 118
        sprite(ctx, a.gold, W - 112, 150, 280)
        sprite(ctx, a.orange, W - 20, 300, 170, 0.3)
        const dusk = ctx.createLinearGradient(0, shore - 150, 0, shore)
        dusk.addColorStop(0, 'rgba(10, 22, 64, 0)')
        dusk.addColorStop(1, 'rgba(12, 24, 66, 0.92)')
        ctx.fillStyle = dusk
        ctx.fillRect(0, shore - 150, W, 152)
        ctx.fillStyle = '#0a1a40'
        ctx.fillRect(0, shore, W, H - shore)
        if (a.river) { // real waves in golden light
            const h = W * (a.river.height / a.river.width) * 0.72
            ctx.drawImage(a.river, 0, shore, W, h)
            const night = ctx.createLinearGradient(0, shore, 0, shore + h)
            night.addColorStop(0, 'rgba(14, 26, 76, 0.42)')
            night.addColorStop(0.3, 'rgba(10, 24, 70, 0.5)')
            night.addColorStop(0.56, 'rgba(8, 18, 54, 0.88)')
            night.addColorStop(1, '#0a1a40')
            ctx.fillStyle = night
            ctx.fillRect(0, shore, W, h + 1)
        }
        // Lights of the city on the other bank
        for (let i = 0; i < 70; i++) {
            const x = rnd(i, 31) * W
            const warm = i % 4 ? '255, 196, 104' : '160, 214, 255'
            const r = 3 + rnd(i, 32) * 5
            const g = ctx.createRadialGradient(x, shore - 5, 0, x, shore - 5, r * 2)
            g.addColorStop(0, `rgba(${warm}, 0.95)`)
            g.addColorStop(1, `rgba(${warm}, 0)`)
            circle(ctx, x, shore - 5 - rnd(i, 33) * 12, r * 2, g)
        }
        pratip(ctx, a, W - 156, shore + 14, 300)
        for (const [x, y, w] of [[W - 70, H - 66, 150]]) lotusLight(ctx, a, x, y, w)
        raceBoat(ctx, a, 26, shore + 88, W - 70)
        // The flag
        const gold = goldFill(ctx, 20, 0, 270, 260)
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
        const tall = (img, x, w, foot, min = 0) => {
            if (!img) return
            const h = Math.max(min, w * (img.height / img.width))
            shadowed(ctx, 'rgba(5, 18, 45, 0.45)', 26, 0, () => {
                ctx.drawImage(img, x, foot - h, w, h)
            })
        }
        tall(a.left, 0, 282, top + 70)
        tall(a.right, W - 236, 236, Math.max(top + 70, 236 * 4.386), top + 70) // it always reaches the upper edge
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

    // Snowy pines behind a frosted window; the logos are printed on the fresh snow
    winter(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#0f2c4a', soft: '#2f5378', pill: '#1f5f99', pillInk: '#ffffff', sizes: [66, 56, 46] })
        const words = H - text.height - 116
        const top = words - 34
        const mist = ctx.createLinearGradient(0, top - 150, 0, top)
        mist.addColorStop(0, 'rgba(214, 232, 248, 0)')
        mist.addColorStop(1, 'rgba(214, 232, 248, 0.85)')
        ctx.fillStyle = mist
        ctx.fillRect(0, top - 150, W, 190)
        const tall = Math.min(420, top * 0.4)
        if (a.pines) ctx.drawImage(a.pines, -62, top + 26 - tall, W + 170, tall) // wider than the frame: the middle stays free
        const drift = (dy) => {
            ctx.beginPath()
            ctx.moveTo(0, top - 10 + dy)
            ctx.bezierCurveTo(W * 0.22, top - 44 + dy, W * 0.38, top + 40 + dy, W * 0.6, top + 18 + dy)
            ctx.bezierCurveTo(W * 0.78, top + dy, W * 0.88, top - 34 + dy, W, top - 18 + dy)
            ctx.lineTo(W, H)
            ctx.lineTo(0, H)
            ctx.closePath()
        }
        shadowed(ctx, 'rgba(20, 45, 80, 0.5)', 26, -6, () => { drift(0); ctx.fillStyle = '#ffffff'; ctx.fill() })
        ctx.save()
        drift(3)
        ctx.clip()
        if (a.snow) cover(ctx, a.snow, 0, top - 40, W, H - top + 40, [0.5, 0])
        const light = ctx.createLinearGradient(0, top - 20, 0, H)
        light.addColorStop(0, 'rgba(255, 255, 255, 0.92)')
        light.addColorStop(0.3, 'rgba(255, 255, 255, 0.55)')
        light.addColorStop(1, 'rgba(232, 243, 253, 0.45)')
        ctx.fillStyle = light
        ctx.fillRect(0, top - 40, W, H - top + 40)
        ctx.restore()
        frost(ctx, top)
        snowfall(ctx, top)
        text.draw(words)
        logoRow(ctx, a, CX, H - 96, 0.68, { ink: '#0f2c4a', rule: '#9cc3e4' })
        return [0, top + 26]
    },

    // A real wave washing up over the photo; the logos on a surfboard that floats on the water
    sea(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.94)', pill: '#ffffff', pillInk: '#07506a', sizes: [68, 58, 48] })
        const words = H - text.height - 148
        const top = words - 186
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
        calm.addColorStop(0.3, 'rgba(5, 62, 84, 0.66)')
        calm.addColorStop(1, 'rgba(4, 42, 62, 0.86)')
        ctx.fillStyle = calm
        ctx.fillRect(0, words - 60, W, H - words + 60)
        text.draw(words)
        at(ctx, CX, H - 74, () => {
            const board = (g) => {
                ctx.beginPath()
                ctx.moveTo(-372 - g, 0)
                ctx.bezierCurveTo(-330, -46 - g, -190, -52 - g, 0, -52 - g)
                ctx.bezierCurveTo(200, -52 - g, 320, -44 - g, 384 + g, -6)
                ctx.bezierCurveTo(320, 44 + g, 200, 52 + g, 0, 52 + g)
                ctx.bezierCurveTo(-190, 52 + g, -330, 46 + g, -372 - g, 0)
                ctx.closePath()
            }
            shadowed(ctx, 'rgba(0, 24, 40, 0.6)', 22, 13, () => {
                board(0)
                const white = ctx.createLinearGradient(0, -52, 0, 52)
                white.addColorStop(0, '#ffffff')
                white.addColorStop(0.6, '#f7fbfc')
                white.addColorStop(1, '#d3e4ea')
                ctx.fillStyle = white
                ctx.fill()
            })
            board(0)
            ctx.clip()
            for (const [x, w, c] of [[-318, 16, '#ff7a59'], [-296, 8, '#ffc857'], [306, 8, '#ffc857'], [320, 16, '#ff7a59']]) {
                ctx.fillStyle = c
                ctx.fillRect(x, -60, w, 120)
            }
            logoRow(ctx, a, 0, -37, 0.66, { ink: '#07364a', rule: '#8fd3df' })
        })
        return [0, top + 130]
    },

    // Green rice before the harvest; the logos in a corner that opens like a page
    rice: (ctx, a, t, H) => realField(ctx, a, t, H, { horizon: 0.4954, near: 190, shade: '10, 44, 18', accent: '#d6ec7a', ink: '#17380f', place: 'corner' }),
    // Golden fields in the morning mist, with a farmer and a water buffalo; the logos in the rising sun
    harvest: (ctx, a, t, H) => realField(ctx, a, t, H, { horizon: 213 / 593, near: 210, shade: '54, 27, 4', accent: '#ffd15c', ink: '#4f2f0a', place: 'sun' }),

    // The window of a code editor; the logos in its white status bar
    code(ctx, a, t, H) {
        const mono = 'Consolas, "SF Mono", Menlo, monospace'
        const text = brief(ctx, a, t, { color: '#ffffff', soft: '#b9c4d6', accent: '#7ee787', accentInk: '#0b1a12', width: 850, sizes: [62, 54, 46, 40] })
        const M = 34
        const BAR2 = 98
        const box = 56 + 68 + text.height + 62 + BAR2
        const y = H - M - box
        const top = y - 110
        const back = ctx.createLinearGradient(0, top, 0, y + 90)
        back.addColorStop(0, 'rgba(8, 14, 32, 0)')
        back.addColorStop(1, '#080e20')
        ctx.fillStyle = back
        ctx.fillRect(0, top, W, H - top)
        // Lines of code out of focus, down both sides
        const colors = ['#ff7b72', '#79c0ff', '#d2a8ff', '#7ee787', '#ffa657', '#a5d6ff']
        const lines = ['const team = await pss.join()', 'function learn(skill) {', '  return practice(skill)', '}', 'git commit -m "first step"', 'if (curious) build(idea)', 'export default future', 'for (const day of week) {', '  code(); test(); share()', 'npm run dream', '<Student name={you} />', 'SELECT * FROM skills;']
        ctx.save()
        ctx.font = `600 21px ${mono}`
        for (let i = 0; i * 34 < y - 20; i++) {
            for (const s of [-1, 1]) {
                const line = lines[(i * 5 + (s > 0 ? 3 : 0)) % lines.length]
                const fade = ctx.createLinearGradient(s < 0 ? 0 : W, 0, s < 0 ? 262 : W - 262, 0)
                const color = colors[(i * 2 + (s > 0 ? 1 : 0)) % colors.length]
                fade.addColorStop(0, color)
                fade.addColorStop(1, `${color}00`)
                ctx.fillStyle = fade
                ctx.globalAlpha = 0.7 + rnd(i, s + 40) * 0.3
                ctx.textAlign = 'left'
                ctx.shadowColor = 'rgba(4, 10, 30, 0.85)'
                ctx.shadowBlur = 3
                ctx.fillText(line, s < 0 ? 20 + (i % 3) * 14 : W - 250 + (i % 3) * 14, 44 + i * 34, 330)
            }
        }
        ctx.restore()
        shadowed(ctx, 'rgba(0, 0, 0, 0.6)', 44, 16, () => {
            roundRect(ctx, M, y, W - 2 * M, box, 24)
            ctx.fillStyle = '#0d1424'
            ctx.fill()
        })
        ctx.save()
        roundRect(ctx, M, y, W - 2 * M, box, 24)
        ctx.clip()
        ctx.fillStyle = '#1a2338'
        ctx.fillRect(M, y, W - 2 * M, 60)
        ctx.fillStyle = '#0d1424'
        ctx.fillRect(M + 150, y + 8, 230, 52)
        ctx.fillStyle = '#7ee787'
        ctx.fillRect(M + 150, y + 8, 230, 4)
        for (const [i, c] of ['#ff5f57', '#febc2e', '#28c840'].entries()) circle(ctx, M + 40 + i * 32, y + 30, 9, c)
        ctx.textAlign = 'left'
        ctx.font = `600 22px ${mono}`
        ctx.fillStyle = '#e6edf3'
        ctx.fillText('my-event.js', M + 192, y + 42)
        const say = (parts, py) => {
            let x = M + 78
            ctx.font = `600 25px ${mono}`
            for (const [word, color] of parts) {
                ctx.fillStyle = color
                ctx.fillText(word, x, py)
                x += ctx.measureText(word).width
            }
        }
        const body = y + 56
        const end = H - M - BAR2
        ctx.font = `500 20px ${mono}`
        ctx.fillStyle = '#4d5b78'
        ctx.textAlign = 'right'
        for (let i = 0; body + 46 + i * 37 < end - 10; i++) ctx.fillText(String(i + 1), M + 48, body + 46 + i * 37)
        ctx.textAlign = 'left'
        say([['const ', '#ff7b72'], ['event', '#79c0ff'], [' = ', '#c9d1d9'], ['join', '#d2a8ff'], ['({', '#c9d1d9']], body + 44)
        say([['}) ', '#c9d1d9'], ['// see you there', '#7d8ba6']], end - 22)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(M, end, W - 2 * M, BAR2)
        ctx.fillStyle = '#7ee787'
        ctx.fillRect(M, end, W - 2 * M, 5)
        logoRow(ctx, a, M + 40 + 236, end + 15, 0.66, { ink: '#0d1424', rule: '#b8c4d8' })
        ctx.textAlign = 'right'
        ctx.font = `700 34px ${mono}`
        ctx.fillStyle = '#0d1424'
        ctx.fillText('</>', W - M - 40, end + 66)
        ctx.restore()
        text.draw(M + 78, body + 68)
        return [0, y + 30]
    },

    // A real data centre and a net of light; both logos are nodes of the net
    network(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#ffffff', soft: '#bfe6ff', pill: '#22d3ee', pillInk: '#04243a', sizes: [68, 58, 48] })
        const words = H - text.height - 164
        const top = words - 120
        techBack(ctx, a.cables, top, H, ['4, 30, 66', '3, 14, 34'], 0.42)
        net(ctx, 0, top + 50, 0, 250, 17, '64, 224, 255', 1)
        net(ctx, 0, top + 50, W - 250, W, 17, '64, 224, 255', 2)
        net(ctx, top + 40, words + 20, 0, W, 34, '64, 224, 255', 3)
        text.draw(words)
        // The two nodes
        const y = H - 128
        const line = ctx.createLinearGradient(0, 0, W, 0)
        for (const [s, v] of [[0, 0], [0.2, 1], [0.8, 1], [1, 0]]) line.addColorStop(s, `rgba(34, 211, 238, ${v})`)
        shadowed(ctx, '#22d3ee', 16, 0, () => {
            ctx.fillStyle = line
            ctx.fillRect(0, y + 42, W, 4)
        })
        for (const x of [70, CX, W - 70]) shadowed(ctx, '#22d3ee', 20, 0, () => circle(ctx, x, y + 44, 9, '#c9f7ff'))
        for (const s of [-1, 1]) {
            shadowed(ctx, 'rgba(34, 211, 238, 0.9)', 22, 0, () => {
                roundRect(ctx, CX + (s < 0 ? -330 : 40), y, 290, 88, 44)
                ctx.fillStyle = '#ffffff'
                ctx.fill()
            })
        }
        ctx.save()
        ctx.textAlign = 'left'
        if (a.pss) ctx.drawImage(a.pss, CX - 316, y + 8, 72, 72)
        ctx.fillStyle = '#04243a'
        ctx.font = `700 19px ${a.body}`
        ctx.fillText('Promoting Skills', CX - 230, y + 39)
        ctx.fillText('for Success', CX - 230, y + 64)
        if (a.pn) {
            const w = Math.min(220, 70 * (a.pn.width / a.pn.height))
            const h = w * (a.pn.height / a.pn.width)
            ctx.drawImage(a.pn, CX + 185 - w / 2, y + 44 - h / 2, w, h)
        }
        ctx.restore()
        return [0, top + 70]
    },

    // A robot hand and a real circuit board; the logos are printed on a chip
    ai(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#ffffff', soft: '#e3d8ff', pill: '#c4a5ff', pillInk: '#1c0b45', sizes: [68, 58, 48] })
        const words = H - text.height - 172
        const top = words - 130
        techBack(ctx, a.circuit, top, H, ['42, 14, 104', '15, 6, 44'], 0.62)
        // The idea it holds
        const px = W - 128
        const py = Math.min(top - 26, 452)
        brain(ctx, px, py, 58)
        if (a.arm) {
            const w = 208
            const h = w * (a.arm.height / a.arm.width)
            shadowed(ctx, 'rgba(20, 5, 60, 0.5)', 22, 8, () => ctx.drawImage(a.arm, px - w / 2 - 3, py + 26 - h, w, h))
        }
        net(ctx, 10, top + 40, 0, 236, 17, '196, 160, 255', 5)
        text.draw(words)
        // The chip
        const y = H - 134
        const legs = goldFill(ctx, CX - 330, y, CX + 330, y + 100)
        ctx.fillStyle = legs
        for (let i = 0; i < 19; i++) {
            ctx.fillRect(CX - 282 + i * 30.4, y - 11, 14, 124)
        }
        for (let i = 0; i < 3; i++) ctx.fillRect(CX - 322, y + 18 + i * 27, 644, 12)
        shadowed(ctx, 'rgba(160, 110, 255, 0.95)', 34, 0, () => {
            roundRect(ctx, CX - 306, y, 612, 102, 16)
            ctx.fillStyle = '#ffffff'
            ctx.fill()
        })
        circle(ctx, CX - 288, y + 18, 5, '#c4a5ff')
        logoRow(ctx, a, CX, y + 14, 0.66, { ink: '#1c0b45', rule: '#c4a5ff' })
        return [0, top + 70]
    },

    // Real servers, a shield of light and the marks of a scanner; the logos on a slanted label
    cyber(ctx, a, t, H) {
        const text = brief(ctx, a, t, { color: '#ffffff', soft: '#c5f5e4', accent: '#2ee6a6', accentInk: '#03261d', width: 700, sizes: [64, 56, 48, 40] })
        const words = H - text.height - 150
        const top = words - 110
        techBack(ctx, a.servers, top, H, ['3, 40, 36', '2, 20, 22'], 0.5)
        // Numbers down both sides
        ctx.save()
        ctx.textAlign = 'center'
        ctx.font = '700 24px Consolas, Menlo, monospace'
        ctx.shadowColor = 'rgba(0, 30, 24, 0.9)'
        ctx.shadowBlur = 6
        for (let c = 0; c < 12; c++) {
            const x = c < 6 ? 58 + c * 30 : W - 58 - (c - 6) * 30
            const long = 4 + rnd(c, 51) * 12
            const from = rnd(c, 52) * (top - 200)
            for (let i = 0; i < long; i++) {
                const y = 62 + from + i * 30
                if (y > top + 10) break
                ctx.fillStyle = `rgba(46, 230, 166, ${(0.15 + (0.85 * i) / long) * (1 - (c % 6) * 0.13)})`
                ctx.fillText(rnd(c * 20 + i, 53) > 0.5 ? '1' : '0', x, y)
            }
        }
        ctx.restore()
        // The scanner
        shadowed(ctx, 'rgba(46, 230, 166, 0.9)', 14, 0, () => {
            ctx.strokeStyle = '#2ee6a6'
            ctx.lineWidth = 6
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            for (const [x, y, sx, sy] of [[30, 30, 1, 1], [W - 30, 30, -1, 1]]) {
                ctx.beginPath()
                ctx.moveTo(x, y + sy * 84)
                ctx.lineTo(x, y)
                ctx.lineTo(x + sx * 84, y)
                ctx.stroke()
            }
        })
        shield(ctx, W - 176, words + text.height / 2 - 16, 124)
        text.draw(62, words)
        // The label
        const y = H - 116
        const label = (dx) => {
            ctx.beginPath()
            ctx.moveTo(0, y)
            ctx.lineTo(646 + dx, y)
            ctx.lineTo(596 + dx, H)
            ctx.lineTo(0, H)
            ctx.closePath()
        }
        label(26)
        ctx.fillStyle = '#2ee6a6'
        ctx.fill()
        label(0)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        logoRow(ctx, a, 62 + 246, y + 21, 0.68, { ink: '#03261d', rule: '#2ee6a6' })
        return [0, top + 70]
    },
}

/** A photo of technology at the foot of the frame, in two colours (dark ones, 'r, g, b'). */
function techBack(ctx, photo, top, H, [from, to], strength) {
    if (photo) {
        const part = newCanvas()
        part.height = Math.round(H - top)
        const p = part.getContext('2d')
        cover(p, photo, 0, 0, W, part.height, [0.5, 0.3])
        p.globalCompositeOperation = 'destination-in'
        const soft = p.createLinearGradient(0, 0, 0, 150)
        soft.addColorStop(0, 'rgba(0, 0, 0, 0)')
        soft.addColorStop(1, '#000')
        p.fillStyle = soft
        p.fillRect(0, 0, W, part.height)
        ctx.drawImage(part, 0, top)
    }
    const g = ctx.createLinearGradient(0, top, 0, H)
    g.addColorStop(0, `rgba(${from}, 0)`)
    g.addColorStop(Math.min(0.3, 130 / (H - top)), `rgba(${from}, ${strength})`)
    g.addColorStop(0.55, `rgba(${from}, 0.8)`)
    g.addColorStop(1, `rgb(${to})`)
    ctx.fillStyle = g
    ctx.fillRect(0, top, W, H - top)
}

/** Points of light joined by lines, between two heights and two sides. */
function net(ctx, y0, y1, x0, x1, n, rgb, seed) {
    const points = Array.from({ length: n }, (_, i) => [x0 + rnd(i, seed * 3 + 60) * (x1 - x0), y0 + ((i + rnd(i, seed * 3 + 61)) / n) * (y1 - y0)])
    ctx.save()
    // They fade towards the middle, where the face is
    const quiet = (x) => (x1 - x0 > 400 ? 0.5 : 1 - Math.min(1, Math.min(x, W - x) / 262))
    ctx.lineWidth = 2
    for (const [i, p] of points.entries()) {
        for (const q of points.slice(i + 1)) {
            const d = Math.hypot(p[0] - q[0], p[1] - q[1])
            if (d > 190) continue
            const line = ctx.createLinearGradient(...p, ...q)
            line.addColorStop(0, `rgba(${rgb}, ${(1 - d / 240) * quiet(p[0])})`)
            line.addColorStop(1, `rgba(${rgb}, ${(1 - d / 240) * quiet(q[0])})`)
            ctx.strokeStyle = line
            ctx.beginPath()
            ctx.moveTo(...p)
            ctx.lineTo(...q)
            ctx.stroke()
        }
    }
    for (const [i, [x, y]] of points.entries()) {
        const r = 3 + rnd(i, seed + 70) * 5
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4)
        g.addColorStop(0, `rgba(255, 255, 255, ${quiet(x)})`)
        g.addColorStop(0.25, `rgba(${rgb}, ${quiet(x)})`)
        g.addColorStop(1, `rgba(${rgb}, 0)`)
        circle(ctx, x, y, r * 4, g)
    }
    ctx.restore()
}

/** A ball of light with a net inside: a thought. */
function brain(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.7)
    g.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
    g.addColorStop(0.28, 'rgba(214, 180, 255, 0.85)')
    g.addColorStop(0.55, 'rgba(120, 90, 255, 0.5)')
    g.addColorStop(1, 'rgba(90, 60, 255, 0)')
    circle(ctx, x, y, r * 1.7, g)
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)'
    ctx.lineWidth = 1.6
    const points = Array.from({ length: 22 }, (_, i) => {
        const angle = i * 2.4
        const far = r * Math.sqrt((i + 0.5) / 22)
        return [x + far * Math.cos(angle), y + far * Math.sin(angle)]
    })
    for (const [i, p] of points.entries()) {
        for (const q of points.slice(i + 1)) {
            if (Math.hypot(p[0] - q[0], p[1] - q[1]) > r * 0.52) continue
            ctx.beginPath()
            ctx.moveTo(...p)
            ctx.lineTo(...q)
            ctx.stroke()
        }
    }
    for (const p of points) circle(ctx, ...p, 3.4, '#ffffff')
    ctx.restore()
}

/** A shield with a lock, made of light. */
function shield(ctx, x, y, r) {
    const path = (s) => {
        ctx.beginPath()
        ctx.moveTo(x, y - r * s)
        ctx.bezierCurveTo(x + r * 0.3 * s, y - r * 0.82 * s, x + r * 0.6 * s, y - r * 0.74 * s, x + r * 0.8 * s, y - r * 0.72 * s)
        ctx.bezierCurveTo(x + r * 0.84 * s, y + r * 0.2 * s, x + r * 0.5 * s, y + r * 0.72 * s, x, y + r * s)
        ctx.bezierCurveTo(x - r * 0.5 * s, y + r * 0.72 * s, x - r * 0.84 * s, y + r * 0.2 * s, x - r * 0.8 * s, y - r * 0.72 * s)
        ctx.bezierCurveTo(x - r * 0.6 * s, y - r * 0.74 * s, x - r * 0.3 * s, y - r * 0.82 * s, x, y - r * s)
        ctx.closePath()
    }
    const glass = ctx.createLinearGradient(x, y - r, x, y + r)
    glass.addColorStop(0, 'rgba(120, 255, 214, 0.42)')
    glass.addColorStop(1, 'rgba(10, 130, 100, 0.3)')
    shadowed(ctx, 'rgba(46, 230, 166, 0.95)', 30, 0, () => {
        path(1)
        ctx.strokeStyle = '#5cf5c0'
        ctx.lineWidth = 6
        ctx.stroke()
    })
    path(0.88)
    ctx.fillStyle = glass
    ctx.fill()
    shadowed(ctx, 'rgba(160, 255, 224, 0.9)', 18, 0, () => {
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = r * 0.1
        ctx.beginPath()
        ctx.arc(x, y - r * 0.14, r * 0.21, Math.PI, 0)
        ctx.lineTo(x + r * 0.21, y + r * 0.04)
        ctx.moveTo(x - r * 0.21, y - r * 0.14)
        ctx.lineTo(x - r * 0.21, y + r * 0.04)
        ctx.stroke()
        roundRect(ctx, x - r * 0.33, y, r * 0.66, r * 0.48, r * 0.08)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
    })
    circle(ctx, x, y + r * 0.2, r * 0.07, '#05493a')
    ctx.fillStyle = '#05493a'
    ctx.fillRect(x - r * 0.028, y + r * 0.2, r * 0.056, r * 0.16)
}

/** Ice that grows from the upper corners, as on a cold window. */
function frost(ctx, top) {
    ctx.save()
    for (const s of [-1, 1]) {
        const x = CX - s * CX
        const g = ctx.createRadialGradient(x, 0, 0, x, 0, 288)
        g.addColorStop(0, 'rgba(255, 255, 255, 0.9)')
        g.addColorStop(0.45, 'rgba(236, 246, 255, 0.42)')
        g.addColorStop(1, 'rgba(236, 246, 255, 0)')
        ctx.fillStyle = g
        ctx.fillRect(Math.min(x, x + s * 292), 0, 292, 330)
        const branch = (bx, by, angle, long, depth) => {
            const ex = bx + Math.cos(angle) * long
            const ey = by + Math.sin(angle) * long
            ctx.lineWidth = depth * 0.95
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.42 + depth * 0.13})`
            ctx.beginPath()
            ctx.moveTo(bx, by)
            ctx.lineTo(ex, ey)
            ctx.stroke()
            if (depth < 2) return
            for (let k = 1; k <= 5; k++) {
                const f = k / 5.4
                for (const side of [-1, 1]) branch(bx + (ex - bx) * f, by + (ey - by) * f, angle + side * 1.05, long * 0.36 * (1.15 - f * 0.75), depth - 1)
            }
        }
        for (const [d, dy, angle, long] of [[0, 0, 0.72, 250], [0, 60, 1.12, 210], [70, 0, 0.32, 180], [0, 190, 0.85, 130], [0, 10, 1.42, 290]]) branch(x + s * d, dy, s > 0 ? angle : Math.PI - angle, Math.min(long, top * 0.5), 3)
    }
    ctx.restore()
}

/** The checked cloth of a krama, cached. */
let checks
function kramaCloth() {
    if (checks) return checks
    checks = document.createElement('canvas')
    checks.width = checks.height = 224
    const c = checks.getContext('2d')
    c.fillStyle = '#fff6ec'
    c.fillRect(0, 0, 224, 224)
    c.fillStyle = 'rgba(196, 18, 48, 0.62)'
    for (let i = 0; i < 8; i++) {
        c.fillRect(i * 28, 0, 14, 224)
        c.fillRect(0, i * 28, 224, 14)
    }
    for (let i = 0; i < 224; i += 2) { // threads
        c.fillStyle = i % 4 ? 'rgba(255, 255, 255, 0.13)' : 'rgba(80, 0, 16, 0.12)'
        c.fillRect(i, 0, 1, 224)
        c.fillRect(0, i, 224, 1)
    }
    return checks
}
/** A krama laid across the frame, with soft folds. */
function krama(ctx, y, high) {
    const cloth = kramaCloth()
    const part = newCanvas()
    part.height = high + 60
    const p = part.getContext('2d')
    const drop = (x) => 20 + 15 * Math.sin((x / W) * Math.PI * 3 + 0.6) + 4 * Math.sin(x / 40)
    for (let x = 0; x < W; x += 2) {
        p.drawImage(cloth, x % 222, 0, 2, high, x, drop(x), 2, high)
        const fold = Math.sin(x / 27 + Math.sin(x / 90) * 2)
        p.fillStyle = fold > 0 ? `rgba(70, 0, 20, ${fold * 0.26})` : `rgba(255, 255, 255, ${-fold * 0.2})`
        p.fillRect(x, drop(x), 2, high)
        p.fillStyle = '#b3122f'
        p.fillRect(x, drop(x), 2, 4)
        p.fillRect(x, drop(x) + high - 4, 2, 4)
    }
    shadowed(ctx, 'rgba(50, 0, 16, 0.55)', 16, 6, () => ctx.drawImage(part, 0, y - 20))
}
/** The ball of the chhoung game: a krama rolled into a ball, with its tail. */
function chhoung(ctx, x, y, r) {
    const cloth = ctx.createPattern(kramaCloth(), 'repeat')
    shadowed(ctx, 'rgba(50, 0, 16, 0.45)', 14, 6, () => {
        ctx.beginPath()
        ctx.moveTo(x - 9, y + r - 6)
        ctx.bezierCurveTo(x - 44, y + r + 50, x + 6, y + r + 74, x - 26, y + r + 128)
        ctx.lineTo(x + 24, y + r + 120)
        ctx.bezierCurveTo(x + 40, y + r + 70, x + 4, y + r + 48, x + 10, y + r - 6)
        ctx.closePath()
        ctx.fillStyle = cloth
        ctx.fill()
    })
    shadowed(ctx, 'rgba(50, 0, 16, 0.5)', 14, 6, () => circle(ctx, x, y, r, '#b3122f'))
    circle(ctx, x, y, r, cloth)
    const round = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
    round.addColorStop(0, 'rgba(255, 255, 255, 0.5)')
    round.addColorStop(0.5, 'rgba(255, 255, 255, 0)')
    round.addColorStop(1, 'rgba(60, 0, 16, 0.6)')
    circle(ctx, x, y, r, round)
    ctx.save() // the folds of the knot
    ctx.strokeStyle = 'rgba(80, 0, 20, 0.45)'
    ctx.lineWidth = 3
    for (const d of [-0.5, 0, 0.5]) {
        ctx.beginPath()
        ctx.moveTo(x + d * r * 1.5, y - r * 0.72)
        ctx.quadraticCurveTo(x + d * r * 0.5, y + r * 0.2, x, y + r * 0.94)
        ctx.stroke()
    }
    ctx.restore()
}
function rope(ctx, x, y0, y1) {
    shadowed(ctx, 'rgba(50, 20, 0, 0.4)', 5, 2, () => {
        ctx.strokeStyle = '#c79a5b'
        ctx.lineWidth = 6
        ctx.beginPath()
        ctx.moveTo(x, y0)
        ctx.lineTo(x, y1)
        ctx.stroke()
    })
    ctx.strokeStyle = 'rgba(90, 50, 10, 0.6)'
    ctx.lineWidth = 1.6
    for (let y = y0; y < y1 - 4; y += 8) {
        ctx.beginPath()
        ctx.moveTo(x - 3, y + 6)
        ctx.lineTo(x + 3, y)
        ctx.stroke()
    }
}

/** A lotus with a candle, floating. */
function lotusLight(ctx, a, x, y, w) {
    const g = ctx.createRadialGradient(x, y - w * 0.1, 0, x, y - w * 0.1, w * 0.95)
    g.addColorStop(0, 'rgba(255, 196, 92, 0.6)')
    g.addColorStop(1, 'rgba(255, 176, 72, 0)')
    circle(ctx, x, y - w * 0.1, w * 0.95, g)
    if (!a.lotus) return
    const h = w * 0.56 // seen from the side
    ctx.drawImage(a.lotus, x - w / 2, y - h / 2, w, h)
    const f = ctx.createRadialGradient(x, y - h * 0.16, 0, x, y - h * 0.16, w * 0.2)
    f.addColorStop(0, '#fffbe0')
    f.addColorStop(0.35, 'rgba(255, 214, 110, 0.9)')
    f.addColorStop(1, 'rgba(255, 170, 60, 0)')
    circle(ctx, x, y - h * 0.16, w * 0.2, f)
}

/** A float of lights: a golden naga boat that carries the flag with Angkor Wat, and its light on the water. */
function pratip(ctx, a, cx, foot, w) {
    const part = document.createElement('canvas')
    part.width = 400
    part.height = 330
    const p = part.getContext('2d')
    const bulb = (x, y, rgb = '255, 226, 140', r = 3) => {
        const g = p.createRadialGradient(x, y, 0, x, y, r * 2.6)
        g.addColorStop(0, '#ffffff')
        g.addColorStop(0.35, `rgba(${rgb}, 1)`)
        g.addColorStop(1, `rgba(${rgb}, 0)`)
        circle(p, x, y, r * 2.6, g)
    }
    // The flag, a wall of small lamps
    const wave = (x) => 7 * Math.sin(x / 34)
    const [fx, fy, fw, fh] = [92, 34, 216, 146]
    p.fillStyle = '#ffd36b'
    p.fillRect(fx - 9, fy - 22, 6, 236)
    bulb(fx - 6, fy - 24, undefined, 6)
    for (let x = 0; x < fw; x += 2) {
        for (const [from, to, c] of [[0, 0.25, '#1238c8'], [0.25, 0.75, '#e5122e'], [0.75, 1, '#1238c8']]) {
            p.fillStyle = c
            p.fillRect(fx + x, fy + wave(x) + from * fh, 2, (to - from) * fh + 0.5)
        }
    }
    if (a.angkor) {
        const white = document.createElement('canvas')
        white.width = 120
        white.height = Math.round(120 * (a.angkor.height / a.angkor.width))
        const q = white.getContext('2d')
        q.drawImage(a.angkor, 0, 0, white.width, white.height)
        q.globalCompositeOperation = 'source-atop'
        q.fillStyle = 'rgba(255, 255, 255, 0.8)'
        q.fillRect(0, 0, white.width, white.height)
        p.drawImage(white, fx + fw / 2 - 57, fy + fh * 0.72 - white.height + 2)
    }
    p.fillStyle = 'rgba(255, 255, 255, 0.2)'
    for (let x = 3; x < fw; x += 6) for (let y = 3; y < fh; y += 6) p.fillRect(fx + x, fy + wave(x) + y, 2, 2)
    for (let x = 0; x <= fw; x += 12) for (const y of [0, fh]) bulb(fx + x, fy + wave(x) + y)
    for (let y = 0; y <= fh; y += 12) for (const x of [0, fw]) bulb(fx + x, fy + wave(x) + y)
    // The deck, in steps
    const gold = p.createLinearGradient(0, 190, 0, 300)
    gold.addColorStop(0, '#ffe9a6')
    gold.addColorStop(0.5, '#e9a92c')
    gold.addColorStop(1, '#8a4f0c')
    for (const [x, y, sw] of [[130, 196, 140], [104, 214, 192], [80, 232, 240]]) {
        p.fillStyle = gold
        p.fillRect(x, y, sw, 20)
        for (let i = 6; i < sw; i += 13) bulb(x + i, y + 2, '255, 236, 170', 2.2)
    }
    // The hull with a naga at each end
    p.beginPath()
    p.moveTo(62, 250)
    p.bezierCurveTo(40, 238, 46, 200, 22, 186)
    p.bezierCurveTo(8, 178, 2, 192, 12, 200)
    p.bezierCurveTo(-4, 198, -2, 166, 20, 162)
    p.lineTo(14, 142)
    p.bezierCurveTo(44, 150, 62, 176, 66, 206)
    p.bezierCurveTo(70, 232, 84, 246, 110, 248)
    p.lineTo(290, 248)
    p.bezierCurveTo(316, 246, 330, 232, 334, 206)
    p.bezierCurveTo(338, 176, 356, 150, 386, 142)
    p.lineTo(380, 162)
    p.bezierCurveTo(402, 166, 404, 198, 388, 200)
    p.bezierCurveTo(398, 192, 392, 178, 378, 186)
    p.bezierCurveTo(354, 200, 360, 238, 338, 250)
    p.bezierCurveTo(330, 288, 300, 300, 270, 300)
    p.lineTo(130, 300)
    p.bezierCurveTo(100, 300, 70, 288, 62, 250)
    p.closePath()
    p.fillStyle = gold
    p.fill()
    p.strokeStyle = '#fff0b8'
    p.lineWidth = 2
    p.stroke()
    for (let i = 0; i <= 18; i++) {
        bulb(88 + i * 12.4, 262, i % 2 ? '90, 230, 255' : '255, 120, 160', 2.8)
        bulb(94 + i * 11.8, 284, '255, 226, 140', 2.4)
    }
    for (const s of [0, 1]) for (const [x, y] of [[22, 176], [40, 182], [52, 200], [58, 222], [68, 242]]) bulb(s ? 400 - x : x, y, '140, 255, 190', 2.8)
    const h = w * (300 / 400)
    const glow = ctx.createRadialGradient(cx, foot - h * 0.5, 0, cx, foot - h * 0.5, w * 0.5)
    glow.addColorStop(0, 'rgba(255, 170, 90, 0.5)')
    glow.addColorStop(1, 'rgba(255, 150, 80, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(cx - w * 0.6, foot - h * 1.1, w * 1.2, h * 1.6)
    ctx.save()
    for (let y = 0; y < 120; y += 2) {
        ctx.globalAlpha = 0.5 * (1 - y / 120)
        ctx.drawImage(part, 0, Math.max(0, 298 - y * 2.3), 400, 4, cx - w / 2 + 6 * Math.sin(y / 4) * (0.4 + y / 70), foot + y, w, 2.6)
    }
    ctx.restore()
    ctx.drawImage(part, 0, 0, 400, 300, cx - w / 2, foot - h, w, h)
}

/** A long racing boat (tuk ngor) with its rowers, all from one real photo of a rower. */
function raceBoat(ctx, a, x, y, w) {
    const N = 23
    const deck = (s) => y - 20 - 62 * Math.abs(s * 2 - 1) ** 5
    const place = (i) => 0.12 + (i / (N - 1)) * 0.74
    if (a.rower) {
        for (let i = 0; i < N; i++) {
            const s = place(i)
            at(ctx, x + w * s, deck(s) + 12, () => {
                const h = 66 + (i % 3) * 2
                const rw = h * (a.rower.width / a.rower.height)
                ctx.drawImage(a.rower, -rw * 0.4, -h, rw, h)
            }, 0.2 + 0.04 * Math.sin(i * 1.7))
        }
    }
    const hull = () => {
        ctx.beginPath()
        ctx.moveTo(x - 4, y - 94)
        for (let i = 1; i <= 50; i++) ctx.lineTo(x + (w * i) / 51, deck(i / 51))
        ctx.lineTo(x + w + 6, y - 96)
        ctx.bezierCurveTo(x + w * 0.985, y - 30, x + w * 0.93, y + 12, x + w * 0.82, y + 14)
        ctx.lineTo(x + w * 0.18, y + 14)
        ctx.bezierCurveTo(x + w * 0.07, y + 12, x + w * 0.015, y - 30, x - 4, y - 94)
        ctx.closePath()
    }
    const wood = ctx.createLinearGradient(0, y - 60, 0, y + 14)
    wood.addColorStop(0, '#d8232f')
    wood.addColorStop(0.55, '#8f1020')
    wood.addColorStop(1, '#3a0510')
    shadowed(ctx, 'rgba(0, 4, 24, 0.75)', 16, 8, () => {
        hull()
        ctx.fillStyle = wood
        ctx.fill()
    })
    ctx.save()
    hull()
    ctx.clip()
    const gold = goldFill(ctx, x, y - 60, x + w, y)
    ctx.strokeStyle = gold
    for (const [dy, width] of [[3, 5], [25, 2]]) {
        ctx.lineWidth = width
        ctx.beginPath()
        for (let i = 0; i <= 60; i++) ctx.lineTo(x + (w * i) / 60, deck(i / 60) + dy)
        ctx.stroke()
    }
    ctx.fillStyle = gold
    for (let i = 3; i < 62; i++) { // a painted border of small leaves
        const s = i / 64
        at(ctx, x + w * s, deck(s) + 14, () => {
            ctx.beginPath()
            ctx.moveTo(-6, 4)
            ctx.quadraticCurveTo(-3, -6, 6, -4)
            ctx.quadraticCurveTo(3, 6, -6, 4)
            ctx.fill()
        })
    }
    ctx.restore()
    // The eye at the front
    circle(ctx, x + w * 0.93, y - 28, 9, '#ffffff')
    circle(ctx, x + w * 0.932, y - 28, 5, '#10131f')
    // Paddles in the water, with spray
    for (let i = 0; i < N; i++) {
        const px = x + w * place(i)
        const py = deck(place(i))
        ctx.strokeStyle = '#e2b266'
        ctx.lineWidth = 4
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(px + 26, py - 32)
        ctx.lineTo(px + 10, y + 16)
        ctx.stroke()
        for (let k = 0; k < 7; k++) circle(ctx, px + 6 + (rnd(i * 7 + k, 81) - 0.5) * 30, y + 14 - rnd(i * 7 + k, 82) * 16, 1.2 + rnd(i * 7 + k, 83) * 2.6, `rgba(255, 246, 224, ${0.4 + rnd(k, i + 84) * 0.5})`)
    }
    const foam = ctx.createLinearGradient(0, y + 6, 0, y + 26)
    foam.addColorStop(0, 'rgba(255, 240, 210, 0)')
    foam.addColorStop(0.45, 'rgba(255, 240, 210, 0.55)')
    foam.addColorStop(1, 'rgba(255, 240, 210, 0)')
    ctx.fillStyle = foam
    ctx.fillRect(x + w * 0.1, y + 6, w * 0.8, 20)
}

/** A real field across the picture. horizon: its height in the photo; near: pixels of field above the words. */
function realField(ctx, a, t, H, { horizon, near, shade, accent, ink, place }) {
    const left = place === 'corner'
    const look = { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.94)' }
    const text = left
        ? brief(ctx, a, t, { ...look, accent, accentInk: ink, sizes: [70, 60, 50, 42] })
        : caption(ctx, a, t, { ...look, pill: accent, pillInk: ink, sizes: [68, 58, 48] })
    const words = H - text.height - 54
    const line = words - near
    if (place === 'sun') sunLogos(ctx, a, W - 144, line - 124, ink)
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
    if (left) {
        // A white corner with one large curve
        for (const [grow, fill] of [[9, accent], [0, 'rgba(255, 255, 255, 0.97)']]) {
            ctx.beginPath()
            ctx.moveTo(W - 268 - grow, 0)
            ctx.bezierCurveTo(W - 262 - grow, 150 + grow, W - 190, 232 + grow, W, 238 + grow)
            ctx.lineTo(W, 0)
            ctx.closePath()
            ctx.fillStyle = fill
            ctx.fill()
        }
        ctx.save()
        ctx.translate(W - 226, 2)
        ctx.scale(0.82, 0.82)
        logoPair(ctx, a, 0, 0, { ink, rule: accent })
        ctx.restore()
        text.draw(62, words)
    } else text.draw(words)
    return [0, line + 4]
}
/** The sun coming up behind the field, with both logos in its light. */
function sunLogos(ctx, a, x, y, ink) {
    const g = ctx.createRadialGradient(x, y, 100, x, y, 164)
    g.addColorStop(0, 'rgba(255, 214, 120, 0.85)')
    g.addColorStop(0.4, 'rgba(255, 190, 90, 0.34)')
    g.addColorStop(1, 'rgba(255, 180, 80, 0)')
    circle(ctx, x, y, 164, g)
    const sun = ctx.createRadialGradient(x, y - 20, 20, x, y, 134)
    sun.addColorStop(0, '#fffdf4')
    sun.addColorStop(0.8, '#fff6d8')
    sun.addColorStop(1, '#ffe39a')
    circle(ctx, x, y, 134, sun)
    ctx.save()
    ctx.translate(x - 98, y - 84)
    ctx.scale(0.73, 0.73)
    logoPair(ctx, a, 0, 0, { ink, rule: '#e8b64c' })
    ctx.restore()
}

/** Draws one frame. Returns { canvas, hole }. */
export async function paint(id, H, t) {
    const a = await prepare('', { ...t, greeting: 'សួស្តីឆ្នាំថ្មី បុណ្យអុំទូក' }, { pictures: PICTURES[id] || {} })
    const ctx = newCanvas().getContext('2d')
    setHeight(ctx, H)
    const area = (PAINT[id] || PAINT.modern)(ctx, a, t, H)
    const [top, bottom] = area
    return { canvas: ctx.canvas, hole: { x: 0, y: top, w: W, h: Math.min(H, Math.round(bottom)) - top } }
}
