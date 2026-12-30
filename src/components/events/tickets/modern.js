// Modern: big left-aligned type on a bright blue shape, lots of white.
import { STUB_H, W, TextBlock, circle, infoList, logos, newCanvas, prepare, roundRect, setHeight, shadowed, stub } from './kit'

export async function modern(code, t) {
    const a = await prepare(code, t, { ink: '#0b1b3f' })
    const ctx = newCanvas().getContext('2d')
    const M = 40
    const title = new TextBlock(ctx, 760).add(t.title, { size: [104, 84, 70, 54], weight: 700, font: a.body, color: '#ffffff', lines: 6, lineH: /[\u1780-\u17ff]/.test(t.title) ? 1.5 : 1.08 })
    const info = infoList(ctx, [
        { icon: 'user', text: t.name, weight: 700, size: [42, 34] },
        { icon: 'calendar', text: t.date },
        { icon: 'pin', text: t.place },
    ], { width: W - 208, font: a.body, color: '#0b1b3f', iconColor: '#0083d4', iconBg: '#e3f4ff', box: 76 })
    const heroY = 238
    const heroH = Math.max(600, title.height + 300)
    const infoY = heroY + heroH + 52
    const tear = infoY + Math.max(info.height, 170) + 56
    const H = tear + 48 + STUB_H + 40 + M
    setHeight(ctx, H)

    ctx.fillStyle = '#dfe8f3'
    ctx.fillRect(0, 0, W, H)
    shadowed(ctx, 'rgba(11, 27, 63, 0.2)', 44, 14, () => {
        roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 60)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
    })
    logos(ctx, a, W / 2, 84)

    // Blue shape with rings of light
    ctx.save()
    roundRect(ctx, 72, heroY, W - 144, heroH, 44)
    ctx.clip()
    const blue = ctx.createLinearGradient(72, heroY + heroH, W - 72, heroY)
    blue.addColorStop(0, '#0b1b3f')
    blue.addColorStop(0.5, '#0068c9')
    blue.addColorStop(1, '#00c8f0')
    ctx.fillStyle = blue
    ctx.fillRect(72, heroY, W - 144, heroH)
    const rx = W - 150
    const ry = heroY + 130
    for (const [r, alpha] of [[430, 0.07], [320, 0.09], [215, 0.12]]) circle(ctx, rx, ry, r, `rgba(255, 255, 255, ${alpha})`)
    circle(ctx, rx, ry, 112, '#ffb547')
    circle(ctx, rx - 208, ry + 158, 34, '#ffffff')
    circle(ctx, rx + 30, ry + 316, 20, '#7ff0ff')
    if (title.height < 260) for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) circle(ctx, 132 + k * 24, heroY + 176 + i * 24, 3.5, 'rgba(255, 255, 255, 0.4)')
    ctx.restore()
    ctx.font = `700 27px ${a.body}`
    const label = t.label.toUpperCase()
    const labelW = ctx.measureText(label).width + 56
    roundRect(ctx, 120, heroY + 50, labelW, 60, 30)
    ctx.fillStyle = t.waitlist ? '#ff8a3c' : '#ffffff'
    ctx.fill()
    ctx.fillStyle = '#0b1b3f'
    ctx.fillText(label, 148, heroY + 90)
    title.draw(120, heroY + heroH - title.height - 44)

    info.draw(104, infoY)

    // Tear line
    ctx.strokeStyle = '#c3d2e4'
    ctx.lineWidth = 4
    ctx.setLineDash([4, 16])
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(M + 60, tear)
    ctx.lineTo(W - M - 60, tear)
    ctx.stroke()
    ctx.setLineDash([])
    for (const x of [M - 2, W - M + 2]) circle(ctx, x, tear, 32, '#dfe8f3')
    stub(ctx, a, code, t, tear + 48, { ink: '#0b1b3f', soft: '#5b6b86', accent: '#0083d4' })
    return ctx.canvas
}
