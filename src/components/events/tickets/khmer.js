// Khmer Empire: the real towers of Angkor Wat at sunrise, gold on royal burgundy.
import angkorUrl from '@/assets/images/tickets/angkor-wat.webp'
import apsaraLeft from '@/assets/images/tickets/apsara-left.webp'
import apsaraRight from '@/assets/images/tickets/apsara-right.webp'
import { QR, W, TextBlock, at, circle, codeText, logos, newCanvas, prepare, setHeight } from './kit'
import { COLORS, divider, flowerWall, goldFill, lotusBand, petal, templeBox } from './ornaments'

export async function khmer(code, t) {
    const a = await prepare(code, t, { ink: COLORS.ink, pictures: { angkor: angkorUrl, left: apsaraLeft, right: apsaraRight } })
    const ctx = newCanvas().getContext('2d')
    const CX = W / 2
    const M = 36
    const SCENE = 850 // where the picture ends
    const goldText = (x, y) => goldFill(ctx, CX - 340, y - 60, CX + 340, y)

    const info = new TextBlock(ctx, 820)
        .add(t.title, { size: [70, 58, 50, 46], weight: 700, font: a.display, color: goldText, lines: 4 })
        .add(t.date, { size: 35, font: a.body, color: COLORS.ivory, before: 14 })
        .add(t.place, { size: 32, font: a.body, color: 'rgba(253, 246, 227, 0.8)' })
        .add(t.name, { size: [44, 34], weight: 700, font: a.body, color: COLORS.goldLight, before: 84, icon: 'lotus' })
    const infoTop = SCENE + 82
    const infoH = Math.max(info.height, 300)
    const tear = infoTop + infoH + 52
    const H = Math.round(tear + 60 + QR + 300 + M)
    setHeight(ctx, H)

    // The ticket, with corners that step in like a temple plan
    ctx.fillStyle = COLORS.night
    ctx.fillRect(0, 0, W, H)
    const gold = goldFill(ctx, M, M, W - M, H - M)
    const box = (inset, step) => templeBox(ctx, M + inset, M + inset, W - 2 * (M + inset), H - 2 * (M + inset), step)
    const wine = ctx.createLinearGradient(0, SCENE, 0, H)
    wine.addColorStop(0, '#5c1220')
    wine.addColorStop(0.45, '#470d19')
    wine.addColorStop(1, COLORS.wineDark)
    ctx.save()
    box(0, 26)
    ctx.clip()
    ctx.fillStyle = wine
    ctx.fillRect(0, 0, W, H)
    flowerWall(ctx, M, SCENE, W - 2 * M, H - SCENE, 72, 'rgba(217, 171, 85, 0.1)')

    // Sunrise
    ctx.beginPath()
    ctx.rect(0, 0, W, SCENE + 1)
    ctx.clip()
    const sky = ctx.createLinearGradient(0, M, 0, SCENE)
    for (const [stop, c] of [[0, '#2b0712'], [0.32, '#6f1626'], [0.6, '#c4502a'], [0.85, '#f3a94a'], [1, '#f8cf7c']]) sky.addColorStop(stop, c)
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, SCENE)
    const sunY = 452
    ctx.save()
    ctx.translate(CX, sunY)
    for (let i = 0; i < 36; i++) {
        ctx.rotate(Math.PI / 18)
        ctx.fillStyle = 'rgba(255, 224, 150, 0.075)'
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(-44, -1000)
        ctx.lineTo(44, -1000)
        ctx.fill()
    }
    const glow = ctx.createRadialGradient(0, 0, 120, 0, 0, 430)
    glow.addColorStop(0, 'rgba(255, 220, 140, 0.75)')
    glow.addColorStop(1, 'rgba(255, 180, 80, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(-500, -430, 1000, 860)
    const sun = ctx.createLinearGradient(0, -170, 0, 170)
    sun.addColorStop(0, '#fff6d8')
    sun.addColorStop(1, '#fcc863')
    circle(ctx, 0, 0, 168, sun)
    ctx.restore()

    // Angkor Wat, going into shade at its foot
    const w = W - 2 * M + 40
    if (a.angkor) {
        const h = w * (a.angkor.height / a.angkor.width)
        ctx.save()
        ctx.shadowColor = 'rgba(43, 7, 18, 0.55)'
        ctx.shadowBlur = 26
        // The middle tower stands a little right of the photo's centre.
        ctx.drawImage(a.angkor, CX - w * 0.506, SCENE - h + 10, w, h)
        ctx.restore()
    }
    const shade = ctx.createLinearGradient(0, SCENE - 250, 0, SCENE)
    shade.addColorStop(0, 'rgba(92, 18, 32, 0)')
    shade.addColorStop(0.75, 'rgba(92, 18, 32, 0.72)')
    shade.addColorStop(1, '#5c1220')
    ctx.fillStyle = shade
    ctx.fillRect(0, SCENE - 250, W, 251)
    ctx.restore()

    for (const [inset, step, width] of [[4, 26, 7], [18, 24, 2]]) {
        box(inset, step)
        ctx.strokeStyle = gold
        ctx.lineWidth = width
        ctx.stroke()
    }

    // Both logos on an ivory plate
    templeBox(ctx, 104, 88, W - 208, 150, 12)
    ctx.fillStyle = COLORS.ivory
    ctx.fill()
    ctx.strokeStyle = gold
    ctx.lineWidth = 5
    ctx.stroke()
    logos(ctx, a, CX, 107, { ink: COLORS.ink, rule: COLORS.gold })

    // Lotus petals under the temple, with the label on them
    lotusBand(ctx, M + 22, SCENE + 26, W - 2 * M - 44, 38, gold)
    ctx.textAlign = 'center'
    ctx.font = `700 28px ${a.body}`
    const label = t.label.toUpperCase()
    const labelW = ctx.measureText(label).width + 84
    templeBox(ctx, CX - labelW / 2, SCENE - 20, labelW, 60, 7)
    ctx.fillStyle = t.waitlist ? '#ef8433' : goldFill(ctx, CX - labelW / 2, 0, CX + labelW / 2, 0)
    ctx.fill()
    ctx.strokeStyle = COLORS.wineDark
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.fillStyle = COLORS.ink
    ctx.fillText(label, CX, SCENE + 20)

    info.draw(CX, infoTop + (infoH - info.height) / 2, {
        align: 'center',
        onRow: (r, top) => r.icon && divider(ctx, CX, top - 38, 440, gold),
    })

    // Tear line, with a notch on each side
    for (const x of [M, W - M]) {
        circle(ctx, x, tear, 34, COLORS.night)
        ctx.save()
        ctx.beginPath()
        ctx.rect(M, tear - 50, W - 2 * M, 100)
        ctx.clip()
        circle(ctx, x, tear, 36)
        ctx.strokeStyle = gold
        ctx.lineWidth = 5
        ctx.stroke()
        ctx.restore()
    }
    for (let x = M + 58; x <= W - M - 58; x += 18.05) circle(ctx, x, tear, 3.5, gold)

    // QR code, then the code between two Apsaras carved in the walls of Angkor Wat
    const qrSize = QR
    const qy = tear + 60
    templeBox(ctx, CX - qrSize / 2 - 24, qy - 24, qrSize + 48, qrSize + 48, 12)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.strokeStyle = gold
    ctx.lineWidth = 7
    ctx.stroke()
    ctx.drawImage(a.qr, CX - qrSize / 2, qy, qrSize, qrSize)
    for (const [side, img] of [[-1, a.left], [1, a.right]]) {
        if (!img) continue
        const nw = 128
        const nh = 206
        const nx = CX + side * 350
        const foot = qy + qrSize + 270
        const niche = (grow) => at(ctx, nx, foot + grow, () => {
            const hw = nw / 2 + grow
            const top = nh + grow * 2
            ctx.beginPath()
            ctx.moveTo(-hw, 0)
            ctx.lineTo(-hw, -top * 0.6)
            ctx.bezierCurveTo(-hw, -top * 0.82, -hw * 0.3, -top * 0.86, 0, -top)
            ctx.bezierCurveTo(hw * 0.3, -top * 0.86, hw, -top * 0.82, hw, -top * 0.6)
            ctx.lineTo(hw, 0)
            ctx.closePath()
        })
        ctx.save()
        niche(0)
        ctx.clip()
        const iw = nh * (img.width / img.height) * 1.02
        ctx.drawImage(img, nx - iw / 2, foot - nh * 1.02, iw, nh * 1.02)
        ctx.fillStyle = 'rgba(66, 14, 24, 0.2)' // softer than the QR code, so scanners are not distracted
        ctx.fillRect(nx - nw, foot - nh * 1.1, nw * 2, nh * 1.2)
        ctx.restore()
        niche(0)
        ctx.strokeStyle = gold
        ctx.lineWidth = 6
        ctx.stroke()
        niche(11)
        ctx.lineWidth = 2
        ctx.stroke()
        for (const lean of [-0.7, 0.7, 0]) {
            at(ctx, nx, foot - nh - 22, () => petal(ctx, 14, lean ? 26 : 36), lean)
            ctx.fillStyle = gold
            ctx.fill()
        }
    }
    ctx.textAlign = 'center'
    ctx.fillStyle = COLORS.gold
    ctx.font = `700 24px ${a.body}`
    ctx.fillText(t.codeLabel.toUpperCase(), CX, qy + qrSize + 84)
    codeText(ctx, code, CX, qy + qrSize + 158, { color: COLORS.goldLight, step: 80 })
    ctx.fillStyle = 'rgba(253, 246, 227, 0.85)'
    ctx.font = `500 28px ${a.body}`
    ctx.fillText(t.hint, CX, qy + qrSize + 212)
    return ctx.canvas
}
