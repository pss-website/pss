// Career fair: a name badge on a lanyard, with a city skyline and a rising line.
import { STUB_H, W, TextBlock, circle, icon, infoList, logos, newCanvas, prepare, roundRect, setHeight, shadowed, stub } from './kit'

const NAVY = '#10244a'
const ORANGE = '#f47b20'

/** Buildings from left to right: [x, width, height, roof]. */
export const SKYLINE = [
    [60, 90, 120], [146, 70, 190, 'step'], [212, 100, 145], [306, 78, 240, 'spire'], [380, 96, 170], [470, 112, 312, 'curve'],
    [578, 84, 205, 'step'], [656, 104, 158], [754, 82, 262, 'slope'], [830, 94, 180], [918, 104, 132, 'step'],
]

export function building(ctx, [x, w, h, roof], base) {
    const top = base - h
    ctx.beginPath()
    ctx.moveTo(x, base)
    if (roof === 'curve') { // a tall tower with a bent back
        ctx.lineTo(x + w * 0.1, top + 60)
        ctx.quadraticCurveTo(x + w * 0.2, top + 4, x + w * 0.62, top)
        ctx.quadraticCurveTo(x + w * 1.12, top + h * 0.45, x + w * 0.94, base)
    } else if (roof === 'slope') {
        ctx.lineTo(x, top + 46)
        ctx.lineTo(x + w, top)
        ctx.lineTo(x + w, base)
    } else {
        ctx.lineTo(x, top)
        ctx.lineTo(x + w, top)
        ctx.lineTo(x + w, base)
    }
    ctx.fill()
    if (roof === 'step') ctx.fillRect(x + w * 0.22, top - 20, w * 0.56, 22)
    if (roof === 'spire') {
        ctx.fillRect(x + w * 0.25, top - 18, w * 0.5, 20)
        ctx.fillRect(x + w * 0.48, top - 64, 4, 50)
    }
}

export async function career(code, t) {
    const a = await prepare(code, t, { ink: NAVY })
    const ctx = newCanvas().getContext('2d')
    const CX = W / 2
    const M = 44
    const TOP = 118
    const title = new TextBlock(ctx, 850).add(t.title, { size: [78, 64, 54, 48], weight: 700, font: a.body, color: NAVY, lines: 4 })
    const name = new TextBlock(ctx, 820).add(t.name, { size: [62, 48, 40], weight: 700, font: a.body, color: '#ffffff' })
    const info = infoList(ctx, [{ icon: 'calendar', text: t.date }, { icon: 'pin', text: t.place }],
        { width: W - 216, font: a.body, color: NAVY, iconColor: ORANGE, iconBg: '#fff0e2', radius: 34 })
    const sceneY = 346
    const sceneH = 420
    const titleY = sceneY + sceneH + 62
    const nameY = titleY + title.height + 34
    const nameH = t.name ? name.height + 48 : 0
    const infoY = nameY + nameH + (t.name ? 40 : 6)
    const tear = infoY + info.height + 50
    const H = tear + 44 + STUB_H + 36 + M
    setHeight(ctx, H)

    // Background and lanyard
    ctx.fillStyle = NAVY
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.035)'
    for (let x = -H; x < W; x += 90) {
        ctx.beginPath()
        ctx.moveTo(x, H)
        ctx.lineTo(x + H, 0)
        ctx.lineTo(x + H + 40, 0)
        ctx.lineTo(x + 40, H)
        ctx.fill()
    }
    shadowed(ctx, 'rgba(0, 0, 0, 0.4)', 40, 16, () => {
        roundRect(ctx, M, TOP, W - 2 * M, H - TOP - M, 52)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
    })
    roundRect(ctx, CX - 100, TOP + 28, 200, 34, 17)
    ctx.fillStyle = NAVY
    ctx.fill()
    shadowed(ctx, 'rgba(0, 0, 0, 0.35)', 12, 5, () => {
        ctx.fillStyle = ORANGE
        ctx.fillRect(CX - 52, 0, 104, 74)
        const metal = ctx.createLinearGradient(CX - 34, 0, CX + 34, 0)
        for (const [stop, c] of [[0, '#8f9bb0'], [0.35, '#f5f7fa'], [0.7, '#b4bfd0'], [1, '#7d899e']]) metal.addColorStop(stop, c)
        roundRect(ctx, CX - 62, 64, 124, 24, 8)
        ctx.fillStyle = metal
        ctx.fill()
        roundRect(ctx, CX - 20, 84, 40, 82, 14)
        ctx.fill()
    })
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'
    ctx.fillRect(CX - 40, 0, 4, 64)
    ctx.fillRect(CX + 36, 0, 4, 64)
    logos(ctx, a, CX, 208, { ink: NAVY })

    // City at sunrise with a rising line
    ctx.save()
    ctx.beginPath()
    ctx.rect(M, sceneY, W - 2 * M, sceneH)
    ctx.clip()
    const sky = ctx.createLinearGradient(0, sceneY, 0, sceneY + sceneH)
    sky.addColorStop(0, '#f2661b')
    sky.addColorStop(1, '#ffcb6b')
    ctx.fillStyle = sky
    ctx.fillRect(M, sceneY, W - 2 * M, sceneH)
    circle(ctx, 760, sceneY + 235, 118, 'rgba(255, 244, 205, 0.85)')
    const base = sceneY + sceneH
    ctx.fillStyle = 'rgba(178, 62, 18, 0.42)'
    for (const b of SKYLINE) building(ctx, [b[0] + 44, b[1], b[2] * 0.72 + 95, b[3]], base)
    ctx.fillStyle = NAVY
    for (const b of SKYLINE) building(ctx, b, base)
    ctx.fillRect(M, base - 60, W - 2 * M, 60)
    ctx.fillStyle = 'rgba(255, 214, 130, 0.8)'
    SKYLINE.forEach(([x, w, h], i) => {
        for (let r = 0; r < Math.floor((h - 70) / 28); r++) {
            for (let k = 0; k < 3; k++) if ((r * 7 + k * 3 + i * 5) % 4) ctx.fillRect(x + w * (0.24 + k * 0.2), base - 34 - r * 28, 9, 13)
        }
    })
    const line = [[96, 260], [300, 178], [520, 74 + 40], [742, 126], [940, 56]].map(([x, y]) => [x, sceneY + y])
    shadowed(ctx, 'rgba(16, 36, 74, 0.35)', 14, 6, () => {
        ctx.beginPath()
        line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 9
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        ctx.stroke()
    })
    ;[['cap', 0], ['users', 1], ['briefcase', 3], ['handshake', 4]].forEach(([name, i]) => {
        const [x, y] = line[i]
        circle(ctx, x, y, 40, '#ffffff')
        icon(ctx, name, x - 23, y - 23, 46, ORANGE)
    })
    ctx.restore()

    // Label over the edge of the picture
    ctx.textAlign = 'center'
    ctx.font = `700 28px ${a.body}`
    const label = t.label.toUpperCase()
    const labelW = ctx.measureText(label).width + 76
    roundRect(ctx, CX - labelW / 2, base - 32, labelW, 64, 32)
    ctx.fillStyle = t.waitlist ? '#fff1c9' : ORANGE
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 6
    ctx.stroke()
    ctx.fillStyle = t.waitlist ? '#9a3d04' : '#ffffff'
    ctx.fillText(label, CX, base + 10)
    ctx.textAlign = 'left'

    title.draw(CX, titleY, { align: 'center' })
    if (t.name) {
        roundRect(ctx, 100, nameY, W - 200, nameH, 28)
        ctx.fillStyle = NAVY
        ctx.fill()
        ctx.fillStyle = ORANGE
        roundRect(ctx, 100, nameY, 18, nameH, 9)
        ctx.fill()
        name.draw(CX, nameY + 24, { align: 'center' })
    }
    info.draw(108, infoY)

    ctx.strokeStyle = '#cfd8e6'
    ctx.lineWidth = 4
    ctx.setLineDash([18, 14])
    ctx.beginPath()
    ctx.moveTo(M + 52, tear)
    ctx.lineTo(W - M - 52, tear)
    ctx.stroke()
    ctx.setLineDash([])
    for (const x of [M, W - M]) circle(ctx, x, tear, 30, NAVY)
    stub(ctx, a, code, t, tear + 44, { ink: NAVY, soft: '#5d6b84', accent: '#d9610b' })
    return ctx.canvas
}
