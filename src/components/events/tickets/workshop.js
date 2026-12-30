// Workshop: a page of a spiral notebook with a sticky note and small sketches.
import { STUB_H, W, TextBlock, at, circle, icon, infoList, logos, newCanvas, prepare, roundRect, setHeight, shadowed, stub } from './kit'

const TEAL = '#0f5e59'
const INK = '#17333a'

export async function workshop(code, t) {
    const a = await prepare(code, t, { ink: INK })
    const ctx = newCanvas().getContext('2d')
    const CX = W / 2
    const M = 44
    const TOP = 84
    const title = new TextBlock(ctx, 690).add(t.title, { size: [88, 72, 60, 50], weight: 700, font: a.body, color: INK, lines: 5, lineH: /[\u1780-\u17ff]/.test(t.title) ? 1.5 : 1.12 })
    const info = infoList(ctx, [
        { icon: 'user', text: t.name, weight: 700, size: [44, 34] },
        { icon: 'calendar', text: t.date },
        { icon: 'pin', text: t.place },
    ], { width: W - 260, font: a.body, color: INK, iconColor: '#ffffff', iconBg: '#19978d', radius: 18 })
    const noteY = 440
    const noteH = Math.max(380, title.height + 130)
    const infoY = noteY + noteH + 84
    const tear = infoY + Math.max(info.height, 160) + 60
    const H = tear + 58 + STUB_H + 56 + M
    setHeight(ctx, H)

    ctx.fillStyle = TEAL
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)'
    for (let y = 24; y < H; y += 52) for (let x = 24; x < W; x += 52) circle(ctx, x, y, 3, 'rgba(255, 255, 255, 0.12)')

    // The page, on two others
    for (const [angle, color] of [[0.012, '#d9e7df'], [-0.009, '#ecf3ea']]) {
        at(ctx, CX, H / 2, () => {
            roundRect(ctx, -W / 2 + M, -H / 2 + TOP, W - 2 * M, H - TOP - M, 26)
            ctx.fillStyle = color
            ctx.fill()
        }, angle)
    }
    ctx.save()
    shadowed(ctx, 'rgba(3, 35, 33, 0.35)', 26, 8, () => {
        roundRect(ctx, M, TOP, W - 2 * M, H - TOP - M, 26)
        ctx.fillStyle = '#fffdf6'
        ctx.fill()
    })
    ctx.clip()
    ctx.fillStyle = '#dcebe8'
    for (let y = TOP + 40; y < H; y += 40) ctx.fillRect(M, y, W - 2 * M, 1.5)
    for (let x = M + 36; x < W; x += 40) ctx.fillRect(x, TOP, 1.5, H)
    ctx.restore()

    // Spiral
    for (let x = M + 50; x < W - M - 30; x += 54.5) {
        circle(ctx, x, TOP + 38, 12, '#0b4743')
        const wire = ctx.createLinearGradient(x - 8, 0, x + 8, 0)
        wire.addColorStop(0, '#76858a')
        wire.addColorStop(0.45, '#f6f9f9')
        wire.addColorStop(1, '#8b999d')
        roundRect(ctx, x - 7, TOP - 34, 14, 74, 7)
        ctx.fillStyle = wire
        ctx.fill()
    }

    // Logos on a white card held by tape
    shadowed(ctx, 'rgba(23, 51, 58, 0.16)', 16, 5, () => {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(118, 172, W - 236, 156)
    })
    logos(ctx, a, CX, 194, { ink: INK })
    for (const [x, angle] of [[118, -0.7], [W - 118, 0.7]]) {
        at(ctx, x, 174, () => {
            ctx.fillStyle = 'rgba(255, 138, 101, 0.75)'
            ctx.fillRect(-56, -17, 112, 34)
        }, angle)
    }

    // Sketches around the note
    icon(ctx, 'bulb', 846, noteY - 66, 130, '#f0a52b', 1.3)
    at(ctx, 932, noteY + noteH * 0.55, () => icon(ctx, 'code', -50, -50, 100, '#19978d', 1.5), 0.1)
    at(ctx, 916, noteY + noteH + 20, () => icon(ctx, 'wrench', -44, -44, 88, '#ff7f5c', 1.6), -0.2)

    // Sticky note
    at(ctx, 470, noteY + noteH / 2, () => {
        const w = 780
        const x = -w / 2 + 10
        const y = -noteH / 2
        shadowed(ctx, 'rgba(80, 60, 0, 0.32)', 26, 14, () => {
            const yellow = ctx.createLinearGradient(0, y, 0, -y)
            yellow.addColorStop(0, '#ffe478')
            yellow.addColorStop(1, '#ffd34d')
            ctx.fillStyle = yellow
            ctx.beginPath()
            ctx.moveTo(x, y)
            ctx.lineTo(x + w, y)
            ctx.lineTo(x + w, -y - 56)
            ctx.quadraticCurveTo(x + w - 14, -y - 10, x + w - 70, -y)
            ctx.lineTo(x, -y)
            ctx.closePath()
            ctx.fill()
        })
        ctx.fillStyle = '#e9b52c' // folded corner
        ctx.beginPath()
        ctx.moveTo(x + w, -y - 56)
        ctx.quadraticCurveTo(x + w - 40, -y - 58, x + w - 58, -y - 50)
        ctx.quadraticCurveTo(x + w - 58, -y - 20, x + w - 70, -y)
        ctx.quadraticCurveTo(x + w - 14, -y - 10, x + w, -y - 56)
        ctx.fill()
        ctx.font = `700 27px ${a.body}`
        const label = t.label.toUpperCase()
        const labelW = ctx.measureText(label).width + 52
        ctx.fillStyle = t.waitlist ? '#d9480f' : INK
        ctx.fillRect(x + 44, y + 38, labelW, 54)
        ctx.fillStyle = '#ffffff'
        ctx.fillText(label, x + 70, y + 75)
        title.draw(x + 44, y + 92 + (noteH - 92 - title.height) / 2)
    }, -0.022)

    info.draw(130, infoY)

    // Cut line with scissors
    ctx.strokeStyle = '#8fb1ac'
    ctx.lineWidth = 4
    ctx.setLineDash([20, 14])
    ctx.beginPath()
    ctx.moveTo(M + 90, tear)
    ctx.lineTo(W - M, tear)
    ctx.stroke()
    ctx.setLineDash([])
    icon(ctx, 'scissors', M + 28, tear - 25, 50, TEAL)
    shadowed(ctx, 'rgba(23, 51, 58, 0.16)', 18, 6, () => {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(84, tear + 38, W - 168, STUB_H + 40)
    })
    stub(ctx, a, code, t, tear + 58, { ink: INK, soft: '#53696d', accent: '#0d7f76' })
    return ctx.canvas
}
