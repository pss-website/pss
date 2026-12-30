// Things made of light, for the technology tickets and photo frames.
import { W, circle, roundRect, shadowed } from './kit'

const pseudo = (i, n) => (Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1 // the same "random" picture every time
export const rnd = (i, n) => Math.abs(pseudo(i, n))

/** Points of light joined by lines, between two heights and two sides. */
export function net(ctx, y0, y1, x0, x1, n, rgb, seed) {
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
export function brain(ctx, x, y, r) {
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
export function shield(ctx, x, y, r) {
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
