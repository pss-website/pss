// Ceremony: ivory, navy and gold like a diploma, with a laurel wreath and a graduation cap.
import { QR, W, TextBlock, at, circle, codeText, icon, logos, newCanvas, prepare, roundRect, setHeight, shadowed } from './kit'
import { goldFill } from './ornaments'

const NAVY = '#12224a'
const IVORY = '#fffaf0'

function laurel(ctx, cx, cy, r, side, fill) {
    ctx.strokeStyle = fill
    ctx.fillStyle = fill
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(cx, cy, r, Math.PI / 2, side > 0 ? -Math.PI * 0.32 : Math.PI * 1.32, side > 0)
    ctx.stroke()
    for (let i = 0; i < 11; i++) {
        const angle = Math.PI / 2 - side * (0.2 + i * 0.225)
        const x = cx + Math.cos(angle) * r
        const y = cy + Math.sin(angle) * r
        const size = 50 - i * 1.6
        for (const out of [-1, 1]) {
            at(ctx, x, y, () => {
                ctx.beginPath()
                ctx.moveTo(0, 0)
                ctx.quadraticCurveTo(size * 0.32, -size * 0.5, 0, -size)
                ctx.quadraticCurveTo(-size * 0.32, -size * 0.5, 0, 0)
            }, angle + (side > 0 ? 0 : Math.PI) + out * 0.62 * side)
            ctx.fill()
        }
    }
}

export async function ceremony(code, t) {
    const a = await prepare(code, t, { ink: NAVY })
    const ctx = newCanvas().getContext('2d')
    const CX = W / 2
    const M = 40
    const info = new TextBlock(ctx, 800)
        .add(t.title, { size: [70, 58, 50, 44], weight: 700, font: a.display, color: NAVY, lines: 4 })
        .add(t.name, { size: [50, 38], weight: 700, font: a.body, color: '#8a5a12', before: 74, icon: 'line' })
        .add(t.date, { size: 33, font: a.body, color: NAVY, before: t.name ? 12 : 26 })
        .add(t.place, { size: 31, font: a.body, color: '#5a6480' })
    const medalY = 470
    const infoTop = 762
    const infoH = Math.max(info.height, 330)
    const tear = infoTop + infoH + 56
    const H = tear + 66 + QR + 262 + M
    setHeight(ctx, H)

    ctx.fillStyle = '#c9cfdd'
    ctx.fillRect(0, 0, W, H)
    const gold = goldFill(ctx, M, M, W - M, H - M)
    shadowed(ctx, 'rgba(18, 34, 74, 0.35)', 40, 14, () => {
        roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 20)
        ctx.fillStyle = IVORY
        ctx.fill()
    })
    ctx.save()
    roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 20)
    ctx.clip()
    // Fine wavy lines behind the medal, as on diplomas
    ctx.strokeStyle = 'rgba(190, 140, 50, 0.17)'
    ctx.lineWidth = 1.5
    for (let k = 0; k < 24; k++) {
        ctx.beginPath()
        for (let i = 0; i <= 240; i++) {
            const angle = (i / 240) * Math.PI * 2
            const r = 285 + 95 * Math.sin(angle * 8 + k * 0.262)
            ctx.lineTo(CX + Math.cos(angle) * r * 1.28, medalY + Math.sin(angle) * r)
        }
        ctx.stroke()
    }
    ctx.fillStyle = NAVY
    ctx.fillRect(0, tear, W, H)
    ctx.fillStyle = gold
    ctx.fillRect(0, tear - 5, W, 10)
    ctx.restore()

    // Double frame with a small flourish in each corner
    ctx.strokeStyle = gold
    ctx.lineWidth = 6
    ctx.strokeRect(M + 24, M + 24, W - 2 * (M + 24), H - 2 * (M + 24))
    ctx.lineWidth = 2
    ctx.strokeRect(M + 38, M + 38, W - 2 * (M + 38), H - 2 * (M + 38))
    for (const [x, y] of [[M + 31, M + 31], [W - M - 31, M + 31], [M + 31, H - M - 31], [W - M - 31, H - M - 31]]) {
        circle(ctx, x, y, 21, y < tear ? IVORY : NAVY)
        ctx.strokeStyle = gold
        ctx.lineWidth = 4
        ctx.stroke()
        circle(ctx, x, y, 8, gold)
    }
    ctx.fillStyle = IVORY // calm ground for the logos
    ctx.fillRect(130, 98, W - 260, 140)
    logos(ctx, a, CX, 108, { ink: NAVY, rule: '#d9ab55' })

    // Medal
    circle(ctx, CX, medalY, 226, IVORY)
    for (const side of [-1, 1]) laurel(ctx, CX, medalY, 178, side, goldFill(ctx, CX - 220, medalY - 200, CX + 220, medalY + 200))
    circle(ctx, CX, medalY, 126, gold)
    circle(ctx, CX, medalY, 117, NAVY)
    circle(ctx, CX, medalY, 107)
    ctx.strokeStyle = gold
    ctx.lineWidth = 2
    ctx.stroke()
    icon(ctx, 'cap', CX - 72, medalY - 76, 144, '#f3d48b', 1.3)

    // Ribbon with the label
    ctx.textAlign = 'center'
    ctx.font = `700 28px ${a.body}`
    const label = t.label.toUpperCase()
    const half = Math.max(170, ctx.measureText(label).width / 2 + 54)
    const ry = medalY + 176
    const ribbon = t.waitlist ? '#c2560c' : '#a87420'
    for (const s of [-1, 1]) {
        ctx.fillStyle = t.waitlist ? '#8f3d05' : '#7c5312'
        ctx.beginPath()
        ctx.moveTo(CX + s * (half - 30), ry + 14)
        ctx.lineTo(CX + s * (half + 58), ry + 14)
        ctx.lineTo(CX + s * (half + 34), ry + 48)
        ctx.lineTo(CX + s * (half + 58), ry + 82)
        ctx.lineTo(CX + s * (half - 30), ry + 82)
        ctx.fill()
    }
    ctx.fillStyle = ribbon
    ctx.fillRect(CX - half, ry, half * 2, 68)
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.6)'
    ctx.lineWidth = 2
    ctx.strokeRect(CX - half + 7, ry + 7, half * 2 - 14, 54)
    ctx.fillStyle = '#ffffff'
    ctx.fillText(label, CX, ry + 44)

    info.draw(CX, infoTop + (infoH - info.height) / 2, {
        align: 'center',
        onRow(r, top) {
            if (!r.icon) return
            ctx.fillStyle = gold
            ctx.fillRect(CX - 210, top - 36, 180, 3)
            ctx.fillRect(CX + 30, top - 36, 180, 3)
            for (const [dx, s] of [[-16, 5], [0, 9], [16, 5]]) {
                at(ctx, CX + dx, top - 34.5, () => {
                    ctx.beginPath()
                    ctx.rect(-s / 1.3, -s / 1.3, s * 1.54, s * 1.54)
                }, Math.PI / 4)
                ctx.fill()
            }
        },
    })

    const size = QR
    const qy = tear + 66
    roundRect(ctx, CX - size / 2 - 22, qy - 22, size + 44, size + 44, 18)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.strokeStyle = gold
    ctx.lineWidth = 6
    ctx.stroke()
    ctx.drawImage(a.qr, CX - size / 2, qy, size, size)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#e3b95f'
    ctx.font = `700 24px ${a.body}`
    ctx.fillText(t.codeLabel.toUpperCase(), CX, qy + size + 66)
    codeText(ctx, code, CX, qy + size + 134, { color: '#ffffff' })
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)'
    ctx.font = `500 27px ${a.body}`
    ctx.fillText(t.hint, CX, qy + size + 180)
    return ctx.canvas
}
