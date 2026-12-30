// The drawings of the photo frames. They share their ornaments with the tickets.
import angkorUrl from '@/assets/images/tickets/angkor-wat.webp'
import { W, TextBlock, at, circle, icon, logos, newCanvas, prepare, roundRect, setHeight, shadowed } from '../tickets/kit'
import { COLORS, flowerWall, goldFill, lotusBand, petal, templeBox } from '../tickets/ornaments'
import { EDGES, THEMES } from '../tickets/nature'
import { SKYLINE, building } from '../tickets/career'
import { laurel } from '../tickets/ceremony'

const CX = W / 2

// ---------- shared parts ----------

/** Phrase in a pill, event title, then date and place: measured first, drawn later. */
function caption(ctx, a, t, { color, soft, pill, pillInk, font = a.body, width = 900, sizes = [60, 50, 42], greeting }) {
    const block = new TextBlock(ctx, width)
    if (greeting) {
        block.add(greeting[0], { size: 62, font: a.display, weight: 700, color: greeting[2], lines: 1, lineH: 1.5 })
            .add(greeting[1], { size: 30, font: a.body, weight: 700, color, lines: 1 })
    }
    block.add(t.title, { size: greeting ? [40, 34] : sizes, font, weight: 700, color, lines: 2, before: greeting ? 8 : 0 })
        .add([t.date, t.place].filter(Boolean).join('  ·  '), { size: [28, 25], font: a.body, color: soft, lines: 2, before: 4 })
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

/** Both logos on a plate at the top. */
function logoPlate(ctx, a, y, { fill = '#ffffff', ink, rule, shape } = {}) {
    const w = 540
    const h = 96
    shadowed(ctx, 'rgba(0, 0, 0, 0.28)', 18, 5, () => {
        if (shape) shape(CX - w / 2, y, w, h)
        else roundRect(ctx, CX - w / 2, y, w, h, h / 2)
        ctx.fillStyle = fill
        ctx.fill()
    })
    at(ctx, CX, y + 12, () => {
        ctx.scale(0.64, 0.64)
        logos(ctx, a, 0, 0, { ink, rule })
    })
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

function fiveStar(ctx, r, inner = 0.42) {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5 - Math.PI / 2
        const d = i % 2 ? r * inner : r
        ctx.lineTo(Math.cos(angle) * d, Math.sin(angle) * d)
    }
    ctx.closePath()
}

/** Frangipani, the flower of Khmer celebrations. */
function frangipani(ctx, x, y, r, turn = 0) {
    for (let i = 0; i < 5; i++) {
        at(ctx, x, y, () => {
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
            g.addColorStop(0, '#ffb300')
            g.addColorStop(0.35, '#ffe27a')
            g.addColorStop(0.62, '#ffffff')
            g.addColorStop(1, '#fff6ee')
            ctx.beginPath()
            ctx.moveTo(0, 0)
            ctx.bezierCurveTo(-r * 0.62, -r * 0.35, -r * 0.5, -r * 1.02, r * 0.08, -r)
            ctx.bezierCurveTo(r * 0.5, -r * 0.9, r * 0.38, -r * 0.3, 0, 0)
            ctx.shadowColor = 'rgba(120, 40, 20, 0.35)'
            ctx.shadowBlur = r * 0.12
            ctx.fillStyle = g
            ctx.fill()
        }, turn + (i * Math.PI * 2) / 5)
    }
}

function leaf(ctx, x, y, length, angle, fill) {
    at(ctx, x, y, () => {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(-length * 0.26, -length * 0.5, 0, -length)
        ctx.quadraticCurveTo(length * 0.26, -length * 0.5, 0, 0)
        ctx.fillStyle = fill
        ctx.fill()
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(0, -length * 0.9)
        ctx.stroke()
    }, angle)
}

/** A palm frond hanging from a corner. */
function frond(ctx, x, y, length, angle, side, fill) {
    at(ctx, x, y, () => {
        ctx.strokeStyle = fill
        ctx.fillStyle = fill
        ctx.lineWidth = 6
        const bend = (s) => [side * length * s, length * 0.34 * s * s]
        ctx.beginPath()
        ctx.moveTo(0, 0)
        for (let i = 1; i <= 20; i++) ctx.lineTo(...bend(i / 20))
        ctx.stroke()
        for (let i = 2; i <= 24; i++) {
            const s = i / 24
            const [px, py] = bend(s)
            const l = length * 0.36 * Math.sin(Math.PI * Math.min(1, s * 0.86 + 0.14)) + 14
            for (const up of [-1, 1]) {
                at(ctx, px, py, () => {
                    ctx.beginPath()
                    ctx.moveTo(-5, 0)
                    ctx.quadraticCurveTo(side * l * 0.3, up * l * 0.6, side * l * 0.62, up * l)
                    ctx.quadraticCurveTo(side * l * 0.12, up * l * 0.5, 6, 0)
                    ctx.closePath()
                }, side * 0.5 * s)
                ctx.fill()
            }
        }
    }, angle)
}

// ---------- the frames: each draws on a clear canvas and returns the line where the photo ends ----------

const PAINT = {
    khmer(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: COLORS.goldLight, soft: 'rgba(253, 246, 227, 0.85)', pill: COLORS.gold, pillInk: COLORS.ink, font: a.display, width: 840 })
        const top = H - text.height - 112
        const gold = goldFill(ctx, 0, 0, W, H)
        // Two towers of Angkor Wat, left and right of the person
        if (a.angkor) {
            const k = a.angkor.width / 1200
            for (const [sx, side] of [[52, -1], [868, 1]]) {
                const w = 300
                const h = 440
                const part = newCanvas()
                part.width = w
                part.height = h
                const p = part.getContext('2d')
                p.drawImage(a.angkor, sx * k, 60 * k, 280 * k, 410 * k, 0, 0, w, h)
                p.globalCompositeOperation = 'destination-in' // the galleries fade towards the middle
                const fade = p.createLinearGradient(side < 0 ? w : 0, 0, side < 0 ? 0 : w, 0)
                fade.addColorStop(0, 'rgba(0, 0, 0, 0)')
                fade.addColorStop(0.3, '#000')
                p.fillStyle = fade
                p.fillRect(0, 0, w, h)
                shadowed(ctx, 'rgba(20, 4, 8, 0.6)', 24, 4, () => ctx.drawImage(part, side < 0 ? 26 : W - 26 - w, top - 330, w, h))
            }
        }
        const wine = ctx.createLinearGradient(0, top, 0, H)
        wine.addColorStop(0, '#6b1424')
        wine.addColorStop(1, COLORS.wineDark)
        ctx.fillStyle = wine
        ctx.fillRect(0, top, W, H - top)
        flowerWall(ctx, 0, top, W, H - top, 72, 'rgba(217, 171, 85, 0.13)')
        lotusBand(ctx, 30, top, W - 60, 36, gold)
        // Border with temple corners
        ctx.save()
        const ring = (inset, step) => templeBox(ctx, inset, inset, W - 2 * inset, H - 2 * inset, step)
        ring(26, 26)
        ctx.rect(W, 0, -W, H) // the other way round, so only the border is filled
        ctx.clip('evenodd')
        ctx.fillStyle = COLORS.wineDark
        ctx.fillRect(0, 0, W, H)
        ctx.restore()
        ctx.strokeStyle = gold
        for (const [inset, step, width] of [[26, 26, 8], [42, 24, 2.5], [10, 26, 2.5]]) {
            ring(inset, step)
            ctx.lineWidth = width
            ctx.stroke()
        }
        logoPlate(ctx, a, 56, { fill: COLORS.ivory, ink: COLORS.ink, rule: COLORS.gold, shape: (x, y, w, h) => templeBox(ctx, x, y, w, h, 9) })
        text.draw(top + 42)
        return top + 4
    },

    newyear(ctx, a, t, H) {
        const text = caption(ctx, a, t, {
            color: '#6d1030', soft: '#7a3a1a', pill: '#c2185b', pillInk: '#ffffff', width: 700, greeting: ['សួស្តីឆ្នាំថ្មី', 'Happy Khmer New Year', '#b0124a'],
        })
        const top = H - text.height - 86
        const gold = goldFill(ctx, 0, top, W, H)
        border(ctx, H, '#c2185b', softRect(24, 24, W - 48, H - 48, 34))
        ctx.strokeStyle = gold
        ctx.lineWidth = 6
        ctx.stroke(softRect(27, 27, W - 54, H - 54, 32))
        // Panel: a wide golden arch with lotus petals on it
        const arch = (dy) => {
            ctx.beginPath()
            ctx.moveTo(0, top + 78 + dy)
            ctx.quadraticCurveTo(CX, top - 74 + dy, W, top + 78 + dy)
            ctx.lineTo(W, H)
            ctx.lineTo(0, H)
            ctx.closePath()
        }
        for (let i = 0; i <= 26; i++) {
            const s = i / 26
            const y = top + 78 * (1 - s) ** 2 - 148 * s * (1 - s) + 78 * s * s
            at(ctx, W * s, y + 8, () => petal(ctx, 46, 58), (s - 0.5) * 0.55)
            ctx.fillStyle = i % 2 ? '#e91e63' : '#ff7043'
            ctx.fill()
            at(ctx, W * s, y + 8, () => petal(ctx, 22, 36), (s - 0.5) * 0.55)
            ctx.fillStyle = '#ffe082'
            ctx.fill()
        }
        const panel = ctx.createLinearGradient(0, top, 0, H)
        panel.addColorStop(0, '#fff6cf')
        panel.addColorStop(0.55, '#ffe08a')
        panel.addColorStop(1, '#ffc23d')
        arch(0)
        ctx.fillStyle = panel
        ctx.fill()
        ctx.lineWidth = 7
        ctx.strokeStyle = gold
        ctx.stroke()
        // Jasmine and marigold garlands
        for (const [x0, x1, drop] of [[0, 300, 84], [W - 300, W, 84]]) {
            for (let i = 0; i <= 22; i++) {
                const s = i / 22
                const x = x0 + (x1 - x0) * s
                const y = 22 + 4 * drop * s * (1 - s)
                circle(ctx, x, y, i % 4 ? 11 : 16, i % 4 ? '#ffffff' : '#ff9800')
                circle(ctx, x, y, i % 4 ? 4 : 7, i % 4 ? '#ffe9a8' : '#ffc107')
            }
        }
        // Star lanterns, hung at every home for the new year
        for (const [x, y, r, color] of [[112, 226, 74, '#e91e63'], [W - 112, 226, 74, '#00a99d'], [226, 152, 40, '#ffb300'], [W - 226, 152, 40, '#ffb300']]) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
            ctx.lineWidth = 3
            ctx.beginPath()
            ctx.moveTo(x, 20)
            ctx.lineTo(x, y - r)
            ctx.stroke()
            for (const dx of [-0.32, 0, 0.32]) {
                ctx.strokeStyle = dx ? '#ffe082' : color
                ctx.lineWidth = r * 0.11
                ctx.beginPath()
                ctx.moveTo(x + dx * r, y + r * 0.6)
                ctx.quadraticCurveTo(x + dx * r * 1.6, y + r * 1.2, x + dx * r * 0.9, y + r * (dx ? 1.6 : 1.85))
                ctx.stroke()
            }
            shadowed(ctx, 'rgba(80, 0, 40, 0.4)', 14, 5, () => at(ctx, x, y, () => { fiveStar(ctx, r); ctx.fillStyle = color; ctx.fill() }))
            at(ctx, x, y, () => {
                ctx.strokeStyle = '#ffe9a8'
                ctx.lineWidth = r * 0.075
                ctx.stroke()
                for (let i = 0; i < 5; i++) {
                    const angle = (i * Math.PI * 2) / 5 - Math.PI / 2
                    ctx.beginPath()
                    ctx.moveTo(0, 0)
                    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r)
                    ctx.lineWidth = r * 0.035
                    ctx.stroke()
                }
                circle(ctx, 0, 0, r * 0.2, '#fff3c4')
            })
        }
        // Flowers in the lower corners
        for (const s of [-1, 1]) {
            const x = CX + s * CX
            for (const [dx, dy, l, angle] of [[30, -170, 130, -0.2], [90, -90, 140, 0.5], [40, -40, 150, 0.9], [10, -200, 120, -0.6]]) leaf(ctx, x - s * dx, H + dy, l, -s * angle, '#2e8b57')
            for (const [dx, dy, r] of [[64, -166, 74], [148, -72, 66], [46, -44, 78], [190, -22, 44]]) frangipani(ctx, x - s * dx, H + dy, r, dx)
        }
        logoPlate(ctx, a, 44)
        text.draw(top + 44)
        return top + 82
    },

    water(ctx, a, t, H) {
        const text = caption(ctx, a, t, {
            color: '#ffffff', soft: 'rgba(255, 255, 255, 0.82)', pill: '#ffc94d', pillInk: '#0b1f4b', greeting: ['បុណ្យអុំទូក', 'Water Festival', '#ffd978'],
        })
        const top = H - text.height - 100
        border(ctx, H, '#0b1f4b', softRect(22, 22, W - 44, H - 44, 34))
        // Full moon
        const moon = ctx.createRadialGradient(W - 130, 190, 20, W - 130, 190, 170)
        moon.addColorStop(0, 'rgba(255, 244, 200, 1)')
        moon.addColorStop(0.42, 'rgba(255, 233, 170, 1)')
        moon.addColorStop(0.44, 'rgba(255, 226, 150, 0.45)')
        moon.addColorStop(1, 'rgba(255, 220, 140, 0)')
        ctx.fillStyle = moon
        ctx.fillRect(W - 300, 20, 300, 340)
        for (const [x, y, r] of [[W - 158, 168, 13], [W - 112, 214, 9], [W - 102, 160, 7]]) circle(ctx, x, y, r, 'rgba(222, 184, 110, 0.55)')
        // Fireworks
        for (const [x, y, r, color] of [[126, 176, 92, '#ffc94d'], [222, 262, 54, '#ff7d9c'], [92, 330, 44, '#7fe3f0']]) {
            for (let i = 0; i < 18; i++) {
                const angle = (i * Math.PI) / 9
                ctx.strokeStyle = color
                ctx.lineWidth = 3.5
                ctx.lineCap = 'round'
                ctx.beginPath()
                ctx.moveTo(x + Math.cos(angle) * r * 0.35, y + Math.sin(angle) * r * 0.35)
                ctx.lineTo(x + Math.cos(angle) * r * 0.86, y + Math.sin(angle) * r * 0.86)
                ctx.stroke()
                circle(ctx, x + Math.cos(angle) * r, y + Math.sin(angle) * r, 4, color)
            }
        }
        const waves = (dy, size, length, shift, fill) => {
            ctx.beginPath()
            ctx.moveTo(0, H)
            for (let x = 0; x <= W; x += 6) ctx.lineTo(x, top + dy + size * Math.sin((x + shift) / length))
            ctx.lineTo(W, H)
            ctx.closePath()
            ctx.fillStyle = fill
            ctx.fill()
        }
        waves(-34, 12, 56, 0, 'rgba(66, 150, 205, 0.8)')
        // Long racing boat with a raised prow, and its rowers
        const by = top - 26
        const deck = (x) => by - 74 * Math.abs((x - CX) / 480) ** 5
        const gold = goldFill(ctx, 60, by - 80, W - 60, by)
        for (let i = 0; i < 17; i++) {
            const x = 190 + i * 43.75
            const y = deck(x)
            ctx.strokeStyle = '#5a2a12'
            ctx.lineWidth = 5
            ctx.lineCap = 'round'
            ctx.beginPath()
            ctx.moveTo(x + 8, y - 34)
            ctx.lineTo(x - 22, y + 42)
            ctx.stroke()
            ctx.fillStyle = i % 2 ? '#e53950' : '#ffffff'
            ctx.beginPath()
            ctx.moveTo(x - 13, y + 6)
            ctx.quadraticCurveTo(x - 12, y - 32, x + 6, y - 36)
            ctx.quadraticCurveTo(x + 17, y - 22, x + 13, y + 6)
            ctx.fill()
            circle(ctx, x + 7, y - 47, 12, '#8d5a36')
            ctx.fillStyle = '#ffc94d'
            ctx.fillRect(x - 5, y - 56, 24, 6)
        }
        ctx.beginPath()
        ctx.moveTo(48, by - 112)
        for (let x = 60; x <= W - 60; x += 12) ctx.lineTo(x, deck(x) - 4)
        ctx.lineTo(W - 48, by - 112)
        ctx.quadraticCurveTo(W - 100, by + 34, W - 250, by + 36)
        ctx.lineTo(250, by + 36)
        ctx.quadraticCurveTo(100, by + 34, 48, by - 112)
        ctx.closePath()
        ctx.fillStyle = '#8c1d2f'
        ctx.fill()
        ctx.lineWidth = 6
        ctx.strokeStyle = gold
        ctx.stroke()
        for (let x = 240; x < W - 220; x += 50) {
            at(ctx, x, by + 26, () => petal(ctx, 26, 20))
            ctx.fillStyle = gold
            ctx.fill()
        }
        waves(14, 11, 48, 90, '#1f6fae')
        const night = ctx.createLinearGradient(0, top, 0, H)
        night.addColorStop(0, '#134a8c')
        night.addColorStop(1, '#0b1f4b')
        waves(36, 10, 62, 220, night)
        logoPlate(ctx, a, 44)
        text.draw(top + 66)
        return top + 30
    },

    party(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.88)', pill: '#ffd43b', pillInk: '#3b0a57' })
        const top = H - text.height - 96
        const bright = ctx.createLinearGradient(0, H, W, 0)
        bright.addColorStop(0, '#6a1b9a')
        bright.addColorStop(0.5, '#e0367c')
        bright.addColorStop(1, '#ff8a3c')
        border(ctx, H, bright, softRect(26, 26, W - 52, H - 52, 44))
        ctx.beginPath()
        ctx.moveTo(0, top + 40)
        ctx.quadraticCurveTo(CX, top - 40, W, top + 40)
        ctx.lineTo(W, H)
        ctx.lineTo(0, H)
        const low = ctx.createLinearGradient(0, top, W, H)
        low.addColorStop(0, '#6a1b9a')
        low.addColorStop(1, '#d92f74')
        ctx.fillStyle = low
        ctx.fill()
        ctx.strokeStyle = '#ffd43b'
        ctx.lineWidth = 8
        ctx.beginPath()
        ctx.moveTo(0, top + 40)
        ctx.quadraticCurveTo(CX, top - 40, W, top + 40)
        ctx.stroke()
        const colors = ['#ffd43b', '#4dd4ac', '#ff6b9d', '#4dabf7', '#ffffff', '#ff922b']
        // Balloons at both sides
        for (const [x, y, r, c] of [[72, 250, 60, 2], [150, 170, 52, 3], [58, 130, 46, 0], [W - 72, 250, 60, 1], [W - 150, 170, 52, 0], [W - 58, 130, 46, 3]]) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'
            ctx.lineWidth = 2.5
            ctx.beginPath()
            ctx.moveTo(x, y + r * 1.2)
            ctx.quadraticCurveTo(x + (x < CX ? 26 : -26), y + r * 2.4, x + (x < CX ? -30 : 30), y + r * 4)
            ctx.stroke()
            ctx.beginPath()
            ctx.ellipse(x, y, r, r * 1.18, 0, 0, Math.PI * 2)
            const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x, y, r * 1.3)
            g.addColorStop(0, '#ffffff')
            g.addColorStop(0.25, colors[c])
            g.addColorStop(1, colors[c])
            ctx.fillStyle = g
            ctx.fill()
        }
        // Confetti: thick at the edges, none over the face
        for (let i = 0; i < 130; i++) {
            const x = rnd(i, 1) * W
            const y = rnd(i, 2) * H
            if (y < top - 40 && x > 190 && x < W - 190 && y > 170) continue
            if (y > top + 30 && x > 110 && x < W - 110) continue
            at(ctx, x, y, () => {
                ctx.fillStyle = colors[i % colors.length]
                if (i % 3) ctx.fillRect(-10, -5, 20, 10)
                else circle(ctx, 0, 0, 7, colors[i % colors.length])
            }, rnd(i, 3) * 6)
        }
        logoPlate(ctx, a, 46)
        text.draw(top + 44)
        return top + 44
    },

    modern(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.85)', pill: '#ffb547', pillInk: '#0b1b3f' })
        const top = H - text.height - 90
        border(ctx, H, '#ffffff', softRect(28, 28, W - 56, H - 56, 46))
        const blue = ctx.createLinearGradient(0, H, W, top)
        blue.addColorStop(0, '#0b1b3f')
        blue.addColorStop(0.55, '#0068c9')
        blue.addColorStop(1, '#00c8f0')
        ctx.save()
        ctx.clip(softRect(28, 28, W - 56, H - 56, 46))
        for (const [r, alpha] of [[330, 0.22], [250, 0.4], [170, 1]]) circle(ctx, W - 28, 28, r * 0.72, alpha === 1 ? '#00aeef' : `rgba(0, 174, 239, ${alpha})`)
        circle(ctx, 28, top - 40, 70, '#ffb547')
        circle(ctx, 150, top - 60, 18, '#ffffff')
        ctx.beginPath()
        ctx.moveTo(0, top + 6)
        ctx.bezierCurveTo(300, top - 60, 640, top + 90, W, top - 50)
        ctx.lineTo(W, H)
        ctx.lineTo(0, H)
        ctx.fillStyle = 'rgba(0, 174, 239, 0.55)'
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(0, top + 34)
        ctx.bezierCurveTo(300, top - 26, 640, top + 100, W, top - 14)
        ctx.lineTo(W, H)
        ctx.lineTo(0, H)
        ctx.fillStyle = blue
        ctx.fill()
        ctx.restore()
        logoPlate(ctx, a, 52)
        text.draw(top + 48)
        return top + 60
    },

    career(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.82)', pill: '#f47b20', pillInk: '#ffffff' })
        const top = H - text.height - 74
        border(ctx, H, '#f47b20', softRect(22, 22, W - 44, H - 44, 30))
        ctx.fillStyle = 'rgba(244, 123, 32, 0.75)'
        for (const b of SKYLINE) building(ctx, [b[0] + 40, b[1], b[2] * 0.42 + 56, b[3]], top + 6)
        ctx.fillStyle = '#10244a'
        for (const b of SKYLINE) building(ctx, [b[0], b[1], b[2] * 0.5, b[3]], top + 4)
        for (const [x, w, h] of [[0, 62, 88], [W - 62, 62, 104]]) ctx.fillRect(x, top - h, w, h + 4)
        ctx.fillRect(0, top, W, H - top)
        ctx.fillStyle = 'rgba(255, 214, 130, 0.85)'
        SKYLINE.forEach(([x, w, h], i) => {
            for (let r = 0; r < Math.floor((h * 0.5 - 24) / 24); r++) for (let k = 0; k < 3; k++) if ((r * 7 + k * 3 + i * 5) % 4) ctx.fillRect(x + w * (0.24 + k * 0.2), top - 14 - r * 24, 9, 12)
        })
        ;[['cap', 92, 120], ['users', 92, 224], ['briefcase', W - 92, 120], ['handshake', W - 92, 224]].forEach(([name, x, y]) => {
            shadowed(ctx, 'rgba(0, 0, 0, 0.3)', 12, 4, () => circle(ctx, x, y, 42, '#ffffff'))
            icon(ctx, name, x - 24, y - 24, 48, '#f47b20')
        })
        logoPlate(ctx, a, 44, { ink: '#10244a' })
        text.draw(top + 24)
        return top + 4
    },

    workshop(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#17333a', soft: '#53560f', pill: '#17333a', pillInk: '#ffffff', width: 760, sizes: [54, 46, 38] })
        const noteH = text.height + 60
        const bottom = H - noteH - 34 // where the photo ends
        // Notebook paper around the photo
        ctx.save()
        const paper = new Path2D()
        paper.rect(0, 0, W, H)
        paper.addPath(softRect(54, 54, W - 108, bottom - 54, 10))
        ctx.clip(paper, 'evenodd')
        ctx.fillStyle = '#fffdf6'
        ctx.fillRect(0, 0, W, H)
        ctx.fillStyle = '#d3e7e3'
        for (let y = 20; y < H; y += 40) ctx.fillRect(0, y, W, 2)
        for (let x = 20; x < W; x += 40) ctx.fillRect(x, 0, 2, H)
        ctx.restore()
        ctx.strokeStyle = 'rgba(15, 94, 89, 0.35)'
        ctx.lineWidth = 3
        ctx.stroke(softRect(54, 54, W - 108, bottom - 54, 10))
        for (const [x, y, angle] of [[62, 62, -0.75], [W - 62, 62, 0.75]]) {
            at(ctx, x, y, () => {
                ctx.fillStyle = 'rgba(255, 138, 101, 0.88)'
                ctx.fillRect(-86, -22, 172, 44)
            }, angle)
        }
        icon(ctx, 'bulb', 34, bottom + 24, 92, '#f0a52b', 1.6)
        icon(ctx, 'code', W - 126, bottom + 30, 88, '#19978d', 1.7)
        icon(ctx, 'wrench', W - 116, H - 110, 74, '#ff7f5c', 1.7)
        at(ctx, CX, H - noteH / 2 - 26, () => {
            shadowed(ctx, 'rgba(80, 60, 0, 0.4)', 22, 10, () => {
                ctx.fillStyle = '#ffdb5e'
                ctx.fillRect(-405, -noteH / 2, 810, noteH)
            })
            ctx.translate(-CX, 0)
            text.draw(-text.height / 2)
        }, -0.014)
        logoPlate(ctx, a, 30, { ink: '#17333a' })
        return bottom
    },

    ceremony(ctx, a, t, H) {
        const text = caption(ctx, a, t, { color: '#ffffff', soft: 'rgba(255, 255, 255, 0.82)', pill: '#d9ab55', pillInk: '#12224a', font: a.display, width: 820 })
        const top = H - text.height - 134
        const gold = goldFill(ctx, 0, 0, W, H)
        border(ctx, H, '#12224a', softRect(30, 30, W - 60, H - 60, 6))
        ctx.fillStyle = '#12224a'
        ctx.beginPath()
        ctx.moveTo(0, top + 44)
        ctx.quadraticCurveTo(CX, top - 44, W, top + 44)
        ctx.lineTo(W, H)
        ctx.lineTo(0, H)
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(30, top + 39)
        ctx.quadraticCurveTo(CX, top - 40, W - 30, top + 39)
        ctx.strokeStyle = gold
        ctx.lineWidth = 8
        ctx.stroke()
        ctx.lineWidth = 6
        ctx.strokeRect(30, 30, W - 60, H - 60)
        ctx.lineWidth = 2
        ctx.strokeRect(16, 16, W - 32, H - 32)
        at(ctx, CX, top + 2, () => {
            ctx.scale(0.5, 0.5)
            for (const side of [-1, 1]) laurel(ctx, 0, 0, 160, side, '#e8c06a')
        })
        circle(ctx, CX, top + 2, 58, gold)
        circle(ctx, CX, top + 2, 52, '#12224a')
        icon(ctx, 'cap', CX - 34, top - 34, 68, '#f3d48b', 1.6)
        for (let i = 0; i < 46; i++) {
            const x = 40 + rnd(i, 4) * (W - 80)
            const y = 40 + rnd(i, 5) * 330
            if (x > 200 && x < W - 200 && y > 150) continue
            at(ctx, x, y, () => {
                ctx.fillStyle = i % 2 ? '#f3d48b' : '#d9ab55'
                ctx.fillRect(-8, -4, 16, 8)
            }, rnd(i, 6) * 6)
        }
        logoPlate(ctx, a, 54, { ink: '#12224a', rule: '#d9ab55' })
        text.draw(top + 98)
        return top + 46
    },
}

/** Decorations at the top of the landscape frames. */
const TOPS = {
    sunset(ctx) {
        for (const s of [-1, 1]) for (const [angle, l] of [[0.1, 300], [0.55, 270], [1, 230]]) frond(ctx, CX + s * (CX + 6), 10, l, -s * angle, -s, '#3a1238')
    },
    summer(ctx) {
        circle(ctx, W - 40, 40, 150, 'rgba(255, 213, 74, 0.35)')
        circle(ctx, W - 40, 40, 108, '#ffd54a')
        for (let i = 0; i < 9; i++) {
            at(ctx, W - 40, 40, () => {
                roundRect(ctx, -7, 126, 14, 50, 7)
                ctx.fillStyle = '#ffd54a'
                ctx.fill()
            }, i * 0.24 - 0.15)
        }
        for (const [angle, l] of [[0.1, 300], [0.5, 280], [0.95, 240]]) frond(ctx, -6, 10, l, angle, 1, '#2f8f5b')
    },
    winter(ctx, H, top) {
        for (let i = 0; i < 150; i++) {
            const x = rnd(i, 1) * W
            const y = rnd(i, 2) * top
            if (x > 230 && x < W - 230 && y > 190) continue
            circle(ctx, x, y, 3 + rnd(i, 3) * 6, `rgba(255, 255, 255, ${0.6 + rnd(i, 4) * 0.4})`)
        }
        for (const [x, y, r] of [[104, 150, 62], [W - 104, 150, 62], [176, 268, 32], [W - 176, 268, 32]]) {
            ctx.strokeStyle = '#ffffff'
            ctx.lineCap = 'round'
            ctx.lineWidth = r * 0.09
            for (let i = 0; i < 6; i++) {
                shadowed(ctx, 'rgba(30, 70, 120, 0.5)', 6, 1, () => at(ctx, x, y, () => {
                    ctx.beginPath()
                    ctx.moveTo(0, 0)
                    ctx.lineTo(0, -r)
                    for (const d of [0.45, 0.72]) for (const s of [-1, 1]) {
                        ctx.moveTo(0, -r * d)
                        ctx.lineTo(s * r * 0.24, -r * (d + 0.2))
                    }
                    ctx.stroke()
                }, (i * Math.PI) / 3))
            }
        }
    },
    sky(ctx) {
        for (const s of [-1, 1]) for (const [dx, y, r] of [[0, 40, 110], [110, 20, 80], [20, 150, 70], [190, 10, 56]]) circle(ctx, CX + s * (CX - dx), y, r, 'rgba(255, 255, 255, 0.93)')
    },
    sea(ctx, H, top) {
        for (let i = 0; i < 34; i++) {
            const left = i % 2
            const r = 6 + rnd(i, 1) * 22
            const x = left ? 34 + rnd(i, 2) * 110 : W - 34 - rnd(i, 2) * 110
            const y = 60 + rnd(i, 3) * (top - 140)
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
            ctx.lineWidth = 3
            circle(ctx, x, y, r, 'rgba(142, 225, 232, 0.35)')
            ctx.stroke()
            circle(ctx, x - r * 0.35, y - r * 0.35, r * 0.18, '#ffffff')
        }
    },
    mountain: birds,
    rice: birds,
    harvest(ctx) {
        for (const s of [-1, 1]) for (const [x, y, l, angle] of [[0, 0, 190, 2.4], [0, 60, 170, 2], [70, 0, 170, 2.8], [0, 130, 130, 1.7]]) leaf(ctx, CX + s * (CX - x), y, l, -s * angle, x ? '#d99a2b' : '#b97a1c')
    },
}
function birds(ctx) {
    ctx.lineCap = 'round'
    for (const [x, y, s] of [[110, 130, 30], [176, 182, 20], [86, 214, 16], [W - 120, 150, 26], [W - 186, 110, 18]]) {
        for (const [color, width] of [['rgba(255, 255, 255, 0.75)', 11], ['#1f3b2d', 5]]) {
            ctx.strokeStyle = color
            ctx.lineWidth = width
            ctx.beginPath()
            ctx.moveTo(x - s, y - s * 0.3)
            ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.7, x, y)
            ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.7, x + s, y - s * 0.3)
            ctx.stroke()
        }
    }
}

function landscape(theme) {
    return (ctx, a, t, H) => {
        const th = THEMES[theme]
        const text = caption(ctx, a, t, {
            color: th.dark ? '#ffffff' : th.ink, soft: th.dark ? 'rgba(255, 255, 255, 0.85)' : th.ink,
            pill: th.accent, pillInk: th.dark ? th.ink : '#ffffff',
        })
        const top = H - text.height - 84
        const panel = ctx.createLinearGradient(0, top, 0, H)
        panel.addColorStop(0, th.panel[0])
        panel.addColorStop(1, th.panel[1])
        TOPS[theme]?.(ctx, H, top)
        border(ctx, H, th.panel[0], softRect(22, 22, W - 44, H - 44, 40))
        EDGES[theme](ctx, top, H, panel, 3)
        logoPlate(ctx, a, 44)
        text.draw(top + 40)
        return top + 40
    }
}

/** Draws one frame. Returns { canvas, hole }. */
export async function paint(id, H, t) {
    const a = await prepare('', { ...t, greeting: 'សួស្តីឆ្នាំថ្មី បុណ្យអុំទូក' }, { pictures: id === 'khmer' ? { angkor: angkorUrl } : {} })
    const ctx = newCanvas().getContext('2d')
    setHeight(ctx, H)
    const bottom = (PAINT[id] || landscape(THEMES[id] ? id : 'sky'))(ctx, a, t, H)
    return { canvas: ctx.canvas, hole: { x: 0, y: 0, w: W, h: Math.min(H, Math.round(bottom)) } }
}
