// What each province is known for, as small one-colour pictures around (0, 0), about 100 wide.
// c: the colour; back: the colour behind it, for lines inside the shape.
import { circle, roundRect } from './kit'
import { petal } from './ornaments'

const shape = (ctx, c, d) => {
    ctx.fillStyle = c
    ctx.fill(new Path2D(d))
}
const line = (ctx, c, width, d) => {
    ctx.strokeStyle = c
    ctx.lineWidth = width
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.stroke(new Path2D(d))
}
const turned = (ctx, x, y, angle, draw) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    draw()
    ctx.restore()
}

export const EMBLEMS = {
    crab(ctx, c, back) {
        for (const s of [-1, 1]) {
            ctx.save()
            ctx.scale(s, 1)
            line(ctx, c, 6, 'M26 14 L44 8 L50 20 M24 22 L40 22 L46 36 M18 28 L30 34 L32 46')
            line(ctx, c, 8, 'M24 -2 L38 -14 L36 -26')
            shape(ctx, c, 'M36 -22 C22 -30 24 -48 40 -50 C36 -42 38 -38 42 -36 C44 -40 48 -42 50 -46 C56 -32 48 -22 36 -22Z')
            line(ctx, c, 4, 'M9 -8 L11 -20')
            circle(ctx, 11, -22, 5, c)
            ctx.restore()
        }
        shape(ctx, c, 'M-34 6 C-32 -14 32 -14 34 6 C32 34 -32 34 -34 6Z')
        line(ctx, back, 3.5, 'M-11 16 C-5 22 5 22 11 16')
    },
    pot(ctx, c, back) {
        shape(ctx, c, 'M-22 -44 C-10 -49 10 -49 22 -44 L18 -30 C46 -20 50 22 22 44 C8 49 -8 49 -22 44 C-50 22 -46 -20 -18 -30Z')
        line(ctx, back, 3.5, 'M-19 -30 C-8 -26 8 -26 19 -30 M-37 -6 C-14 2 14 2 37 -6 M-38 10 C-14 18 14 18 38 10')
        line(ctx, back, 3, 'M-30 1 L-22 10 L-14 4 L-6 13 L2 5 L10 13 L18 4 L26 10 L33 1')
    },
    temple(ctx, c, back) {
        ctx.fillStyle = c
        for (const [x, foot, w, h] of [[-32, 30, 22, 50], [32, 30, 22, 50], [0, 30, 32, 80]]) {
            turned(ctx, x, foot, 0, () => { petal(ctx, w, h); ctx.fill() })
            turned(ctx, x, foot - h * 0.86, 0, () => { petal(ctx, w * 0.16, h * 0.26); ctx.fill() })
        }
        for (const [y, w] of [[30, 92], [37, 102], [44, 112]]) ctx.fillRect(-w / 2, y, w, 6)
        line(ctx, back, 2.5, 'M-14 8 H14 M-13 -6 H13 M-11 -19 H11 M-8 -31 H8 M-41 12 H-23 M-39 2 H-25 M41 12 H23 M39 2 H25')
        ctx.fillStyle = back
        turned(ctx, 0, 36, 0, () => { petal(ctx, 11, 22); ctx.fill() })
    },
    monument(ctx, c, back) {
        ctx.fillStyle = c
        for (const [y, w] of [[-40, 14], [-28, 26], [-15, 38], [-1, 50], [14, 62]]) {
            ctx.fillRect(-w / 2, y, w, 9)
            for (const s of [-1, 1]) turned(ctx, (s * w) / 2, y + 7, s * 0.35, () => { petal(ctx, 8, 14); ctx.fill() })
        }
        turned(ctx, 0, -38, 0, () => { petal(ctx, 9, 16); ctx.fill() })
        ctx.fillRect(-26, 20, 52, 24)
        ctx.fillRect(-42, 42, 84, 8)
        ctx.fillStyle = back
        turned(ctx, 0, 42, 0, () => { petal(ctx, 17, 24); ctx.fill() })
    },
    bridge(ctx, c) {
        line(ctx, c, 6, 'M-54 14 H54')
        line(ctx, c, 7, 'M-26 -36 V34 M26 -36 V34')
        line(ctx, c, 3, 'M-54 12 L-26 -34 M-40 12 L-26 -22 M-26 -34 L0 12 M-26 -22 L-12 12 M54 12 L26 -34 M40 12 L26 -22 M26 -34 L0 12 M26 -22 L12 12')
        line(ctx, c, 4, 'M-50 40 C-40 33 -32 33 -22 40 C-12 47 -4 47 6 40 C16 33 24 33 34 40 C40 44 46 45 50 43')
    },
    wave(ctx, c) {
        circle(ctx, 24, -22, 17, c)
        shape(ctx, c, 'M-52 22 C-44 -30 -2 -42 18 -12 C4 -18 -10 -8 -4 6 C4 24 34 24 52 10 C46 34 20 42 -10 38 C-30 35 -44 32 -52 22Z')
        line(ctx, c, 5, 'M-42 47 C-28 41 -18 53 -4 47 C10 41 22 53 40 45')
    },
    rice(ctx, c) {
        line(ctx, c, 4, 'M-6 48 C-8 10 -4 -26 26 -38 M-6 48 C-14 20 -26 4 -44 -4 M-6 48 C0 26 14 14 34 12')
        ctx.fillStyle = c
        for (let i = 0; i < 9; i++) {
            const t = i / 8
            const x = -6 + 38 * t * t
            const y = 12 - 62 * t + 14 * t * t
            for (const s of [-1, 1]) turned(ctx, x, y, s * 0.75 + t * 0.9, () => { petal(ctx, 9, 19); ctx.fill() })
        }
    },
    lotus(ctx, c, back) {
        for (const [angle, h, w] of [[-1.25, 46, 24], [1.25, 46, 24], [-0.8, 58, 28], [0.8, 58, 28], [-0.4, 68, 30], [0.4, 68, 30], [0, 74, 32]]) {
            turned(ctx, 0, 28, angle, () => {
                petal(ctx, w, h)
                ctx.fillStyle = c
                ctx.fill()
                ctx.strokeStyle = back
                ctx.lineWidth = 2.5
                ctx.stroke()
            })
        }
        line(ctx, c, 4, 'M-36 42 C-18 36 18 36 36 42')
    },
    boat(ctx, c, back) {
        shape(ctx, c, 'M-56 6 C-30 20 30 20 56 2 C50 26 34 32 0 32 C-32 32 -48 26 -56 6Z')
        shape(ctx, c, 'M-24 -14 C-18 -34 20 -34 26 -14Z')
        line(ctx, c, 4, 'M-20 -14 V14 M22 -14 V14')
        line(ctx, back, 2.5, 'M-44 19 C-18 27 20 27 44 17')
        line(ctx, c, 4, 'M-46 44 C-34 38 -24 50 -10 44 C4 38 14 50 28 44 C34 41 40 41 46 43')
    },
    orange(ctx, c, back) {
        circle(ctx, -6, 10, 36, c)
        turned(ctx, -4, -22, 1.05, () => { petal(ctx, 24, 46); ctx.fillStyle = c; ctx.fill() })
        line(ctx, back, 3, 'M-4 -25 C8 -32 20 -38 30 -42')
        line(ctx, back, 3.5, 'M-32 12 C-31 25 -22 34 -10 36')
        for (const [x, y] of [[-10, -6], [6, 0], [-2, 12], [12, 16], [2, 28]]) circle(ctx, x, y, 2, back)
    },
    durian(ctx, c, back) {
        ctx.fillStyle = c
        ctx.beginPath()
        for (let i = 0; i <= 44; i++) {
            const angle = (i / 44) * Math.PI * 2 - Math.PI / 2
            const far = i % 2 ? 1 : 0.83
            ctx.lineTo(38 * far * Math.cos(angle), 10 + 40 * far * Math.sin(angle))
        }
        ctx.fill()
        line(ctx, c, 9, 'M0 -26 C0 -38 4 -44 12 -48')
        for (const [x, y] of [[-14, -8], [0, -10], [14, -8], [-21, 5], [-7, 4], [7, 4], [21, 5], [-15, 18], [0, 18], [15, 18], [-8, 32], [8, 32]]) line(ctx, back, 2.8, `M${x - 5} ${y + 3} L${x} ${y - 4} L${x + 5} ${y + 3}`)
    },
    falls(ctx, c, back) {
        shape(ctx, c, 'M-54 -26 L-34 -36 L-22 -32 V34 H-54Z M54 -26 L36 -38 L22 -32 V34 H54Z')
        line(ctx, c, 6, 'M-13 -30 V26 M0 -34 V30 M13 -30 V26')
        line(ctx, c, 5, 'M-50 44 C-38 37 -26 51 -12 44 C2 37 14 51 28 44 C36 40 44 41 50 44')
        line(ctx, back, 3, 'M-46 -8 H-34 M-42 10 H-30 M46 -10 H34 M42 12 H31')
    },
    palm(ctx, c) {
        line(ctx, c, 8, 'M2 48 C0 24 -2 4 0 -14')
        ctx.fillStyle = c
        for (let i = 0; i < 9; i++) turned(ctx, 0, -14, -2.1 + i * 0.525, () => { petal(ctx, 13, 36); ctx.fill() })
        for (const [x, y] of [[-9, -4], [9, -4], [0, 1]]) circle(ctx, x, y, 6, c)
        line(ctx, c, 5, 'M-34 48 H36')
    },
    dolphin(ctx, c, back) {
        shape(ctx, c, 'M-50 14 C-48 -16 -20 -36 10 -30 C14 -40 24 -44 32 -44 C28 -36 28 -30 30 -24 C44 -14 50 2 48 18 C54 20 58 28 58 36 C50 32 42 32 32 36 C34 28 38 22 40 18 C36 6 24 2 8 6 C-2 9 -8 16 -16 26 C-20 20 -22 16 -21 12 C-30 16 -42 20 -50 14Z')
        circle(ctx, -33, 0, 3, back)
        line(ctx, c, 4, 'M-46 46 C-34 40 -24 52 -10 46 C4 40 14 52 28 46')
    },
    mountain(ctx, c, back) {
        circle(ctx, 26, -28, 13, c)
        shape(ctx, c, 'M-56 36 L-20 -30 L4 12 L18 -8 L54 36Z')
        line(ctx, back, 3.5, 'M-31 -8 L-22 -2 L-16 -10 L-8 -4')
        line(ctx, c, 5, 'M-44 46 H44')
    },
}

/** The emblem in a round seal with a ring of small dots. */
export function seal(ctx, name, x, y, r, { fill, ink, ring = ink }) {
    circle(ctx, x, y, r, fill)
    ctx.save()
    ctx.translate(x, y)
    ctx.strokeStyle = ring
    ctx.lineWidth = r * 0.035
    circle(ctx, 0, 0, r * 0.9)
    ctx.stroke()
    ctx.scale(r / 82, r / 82)
    EMBLEMS[name](ctx, ink, fill)
    ctx.restore()
}

/** A postage stamp around (0, 0): perforated edge, emblem, country. */
export function stamp(ctx, name, { w = 190, h = 230, fill, ink, font }) {
    ctx.fillStyle = '#ffffff'
    roundRect(ctx, -w / 2, -h / 2, w, h, 2)
    for (let x = -w / 2 + 9.5; x < w / 2; x += 19) for (const y of [-h / 2, h / 2]) { ctx.moveTo(x + 5.5, y); ctx.arc(x, y, 5.5, 0, Math.PI * 2, true) }
    for (let y = -h / 2 + 11.5; y < h / 2; y += 23) for (const x of [-w / 2, w / 2]) { ctx.moveTo(x + 5.5, y); ctx.arc(x, y, 5.5, 0, Math.PI * 2, true) }
    ctx.fill()
    ctx.fillStyle = fill
    ctx.fillRect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32)
    ctx.save()
    ctx.translate(0, -18)
    ctx.scale(1.1, 1.1)
    EMBLEMS[name](ctx, ink, fill)
    ctx.restore()
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.font = `700 19px ${font}`
    ctx.fillText('កម្ពុជា · CAMBODIA', 0, h / 2 - 30, w - 44)
}
