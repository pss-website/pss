// Khmer ornaments, drawn with canvas paths: lotus petals, temple corners, wall flowers.
import { at } from './kit'

export const COLORS = {
    night: '#17060a', wineDark: '#2a070f', gold: '#d9ab55', goldLight: '#f8e3a6', ivory: '#fdf6e3', ink: '#2a070f',
}

/** Gold leaf: light and dark bands from one point to another. */
export function goldFill(ctx, x0, y0, x1, y1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1)
    for (const [at, c] of [[0, '#b98336'], [0.22, '#f8e3a6'], [0.45, '#d9ab55'], [0.62, '#fbeec4'], [0.82, '#c8934a'], [1, '#f1d48c']]) g.addColorStop(at, c)
    return g
}

/** A box whose corners step in, like the plan of a Khmer temple. s: size of one step. */
export function templeBox(ctx, x, y, w, h, s) {
    const r = x + w
    const b = y + h
    const points = [
        [x + 2 * s, y], [r - 2 * s, y], [r - 2 * s, y + s], [r - s, y + s], [r - s, y + 2 * s], [r, y + 2 * s],
        [r, b - 2 * s], [r - s, b - 2 * s], [r - s, b - s], [r - 2 * s, b - s], [r - 2 * s, b], [x + 2 * s, b],
        [x + 2 * s, b - s], [x + s, b - s], [x + s, b - 2 * s], [x, b - 2 * s],
        [x, y + 2 * s], [x + s, y + 2 * s], [x + s, y + s], [x + 2 * s, y + s],
    ]
    ctx.beginPath()
    points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
    ctx.closePath()
}

/** One pointed petal standing on (0, 0). */
export function petal(ctx, w, h) {
    ctx.beginPath()
    ctx.moveTo(-w / 2, 0)
    ctx.bezierCurveTo(-w * 0.62, -h * 0.5, -w * 0.2, -h * 0.72, 0, -h)
    ctx.bezierCurveTo(w * 0.2, -h * 0.72, w * 0.62, -h * 0.5, w / 2, 0)
    ctx.closePath()
}

/** A band of lotus petals between two gold lines. y: the line the petals stand on. */
export function lotusBand(ctx, x, y, w, h, fill) {
    const n = Math.round(w / (h * 0.95))
    const step = w / n
    ctx.save()
    ctx.fillStyle = fill
    ctx.strokeStyle = fill
    ctx.lineWidth = 2
    for (let i = 0; i < n; i++) {
        const px = x + step * (i + 0.5)
        at(ctx, px, y, () => petal(ctx, step * 0.86, h))
        ctx.stroke()
        at(ctx, px, y, () => petal(ctx, step * 0.46, h * 0.62))
        ctx.fill()
        if (i) { // small bud between two petals
            at(ctx, x + step * i, y - h * 0.62, () => petal(ctx, step * 0.16, h * 0.34))
            ctx.fill()
        }
    }
    ctx.fillRect(x, y, w, 3)
    ctx.fillRect(x, y + 7, w, 2)
    ctx.restore()
}

/** Four-petal flowers in a diamond grid, as on temple walls. */
export function flowerWall(ctx, x, y, w, h, size, color) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, w, h)
    ctx.clip()
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineWidth = 1.5
    for (let row = 0, py = y; py <= y + h + size; py += size / 2, row++) {
        for (let px = x + (row % 2 ? size / 2 : 0); px <= x + w + size; px += size) {
            ctx.save()
            ctx.translate(px, py)
            for (let k = 0; k < 4; k++) {
                petal(ctx, size * 0.24, size * 0.36)
                ctx.stroke()
                ctx.rotate(Math.PI / 2)
            }
            ctx.beginPath()
            ctx.arc(0, 0, size * 0.05, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
        }
    }
    ctx.restore()
}

/** A line with a lotus flower in the middle. */
export function divider(ctx, cx, y, w, fill) {
    ctx.save()
    ctx.fillStyle = fill
    for (const s of [-1, 1]) {
        ctx.fillRect(s < 0 ? cx - w / 2 : cx + 44, y - 1, w / 2 - 44, 2)
        at(ctx, cx + (s * w) / 2, y, () => {
            ctx.beginPath()
            ctx.rect(-5, -5, 10, 10)
        }, Math.PI / 4)
        ctx.fill()
    }
    for (const a of [-1.15, 1.15, -0.6, 0.6, 0]) {
        at(ctx, cx, y + 12, () => petal(ctx, 15, a ? 28 : 32), a)
        ctx.fill()
        ctx.strokeStyle = COLORS.wineDark
        ctx.lineWidth = 1.5
        ctx.stroke()
    }
    ctx.restore()
}
