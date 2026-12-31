// Graduation tickets: caps in the sky, black and gold, lotus honour, class book.
import { STUB_H, W, TextBlock, circle, infoList, logos, newCanvas, prepare, roundRect, setHeight, shadowed, stub } from './kit'
import { BLACK, CAPS, branch, colorsOf, confetti, fitFont, flyingCaps, headline, softPhoto, stole } from './graduates'
import { cover } from './nature'
import { flowerWall, goldFill, lotusBand, templeBox } from './ornaments'
import { pill, rgba, tearLine } from './province'
import skyUrl from '@/assets/images/frames/clouds.webp'
import lightsUrl from '@/assets/images/frames/lights.webp'
import capUrl from '@/assets/images/frames/grad-cap.webp'
import lotusUrl from '@/assets/images/frames/lotus.webp'
import m1Url from '@/assets/images/frames/marigold-1.webp'
import m2Url from '@/assets/images/frames/marigold-2.webp'
import m3Url from '@/assets/images/frames/marigold-3.webp'

const CX = W / 2
const lineH = (t) => (/[\u1780-\u17ff]/.test(t.title) ? 1.5 : 1.12)
const rowsOf = (t) => [
    { icon: 'user', text: t.name, weight: 700, size: [44, 36] },
    { icon: 'calendar', text: t.date },
    { icon: 'pin', text: t.place },
]

/** Title and details one below the other: measured first. */
function words(ctx, a, t, { width, font = a.body, color, soft = color, iconColor, iconBg, radius = 34, sizes = [78, 66, 56, 48] }) {
    const title = new TextBlock(ctx, width).add(t.title, { size: sizes, weight: 700, font, color, lines: 5, lineH: lineH(t) })
    const info = infoList(ctx, rowsOf(t), { width, font: a.body, color: soft, iconColor, iconBg, radius })
    return {
        height: title.height + 36 + info.height,
        draw(x, y, middle) {
            title.draw(middle ? CX : x, y, { align: middle ? 'center' : 'left' })
            info.draw(x, y + title.height + 36)
        },
    }
}

/** A cut-out photo with a soft shadow. */
export function sprite(ctx, img, x, y, width, angle = 0, flip = 1) {
    if (!img) return
    const h = width * (img.height / img.width)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(flip, 1)
    shadowed(ctx, 'rgba(0, 0, 0, 0.4)', 22, 10, () => ctx.drawImage(img, -width / 2, -h / 2, width, h))
    ctx.restore()
}

const DESIGNS = {
    // Large letters in the clouds, the caps in front of them
    gradsky(ctx, a, t, code, [deep, main, light]) {
        const M = 36
        const EDGE = 770
        const text = words(ctx, a, t, { width: 860, color: deep, iconColor: '#ffffff', iconBg: main })
        const titleY = EDGE + 132
        const tear = titleY + text.height + 54
        const card = tear + 46
        const foot = card + STUB_H + 34
        const H = foot + 150 + M
        setHeight(ctx, H)
        const page = '#dfe9f5'
        ctx.fillStyle = page
        ctx.fillRect(0, 0, W, H)
        shadowed(ctx, rgba(deep, 0.35), 34, 12, () => { roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 56); ctx.fillStyle = '#ffffff'; ctx.fill() })
        ctx.save()
        roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 56)
        ctx.clip()
        const sky = ctx.createLinearGradient(0, M, 0, EDGE)
        sky.addColorStop(0, '#2a78d0')
        sky.addColorStop(0.55, '#6db1ec')
        sky.addColorStop(1, '#d9eefc')
        ctx.fillStyle = sky
        ctx.fillRect(0, 0, W, EDGE + 80)
        if (a.sky) ctx.drawImage(a.sky, 0, EDGE + 70 - W * (a.sky.height / a.sky.width), W, W * (a.sky.height / a.sky.width))
        const h = headline(t)
        ctx.textAlign = 'center'
        ctx.fillStyle = '#ffffff'
        shadowed(ctx, rgba(deep, 0.5), 26, 6, () => {
            const size = fitFont(ctx, h.word, 880, h.khmer ? 104 : 150, a.display)
            ctx.fillText(h.word, CX, 330)
            if (h.year) {
                fitFont(ctx, h.year, 700, 250, a.display)
                ctx.fillStyle = light
                ctx.fillText(h.year, CX, 330 + Math.max(size, 110) * 0.4 + 195)
            }
        })
        flyingCaps(ctx, a, BLACK, [
            ['b', 150, 170, 130, 0.3], ['d', 330, 150, 150, -0.2], ['a', 890, 160, 180, 0.25], ['c', 610, 140, 150, 0.12], ['g', 158, 500, 230, -0.25],
            ['h', 915, 530, 240, 0.28], ['d', 236, 700, 110, 0.6, -1], ['b', 806, 690, 100, -0.5], ['c', 96, 330, 90, -0.4], ['a', 1000, 340, 90, 1],
        ])
        stole(ctx, EDGE + 34, -6, [[light, '#e8a92c', '#ffe39a'], [main, deep, '#2f6cc4']], H, '#ffffff')
        ctx.fillStyle = light
        ctx.fillRect(M, H - M - 14, W - 2 * M, 14)
        ctx.restore()
        ctx.textAlign = 'left'
        pill(ctx, a, t, 110, EDGE + 58, { fill: main, ink: '#ffffff' })
        text.draw(110, titleY)
        tearLine(ctx, tear, M, W - M, rgba(main, 0.45), page)
        stub(ctx, a, code, t, card, { ink: deep, soft: '#58678a', accent: main })
        logos(ctx, a, CX, foot, { ink: deep })
    },

    // A gala evening: warm lights, a laurel around the year, the cap on top
    gradgold(ctx, a, t, code, [deep, main, light]) {
        const M = 36
        const Y = 470
        const text = words(ctx, a, t, { width: 820, font: a.display, color: '#fdf3da', iconColor: deep, iconBg: light, sizes: [74, 62, 54, 48] })
        const pillY = 806
        const titleY = pillY + 88
        const tear = titleY + text.height + 60
        const card = tear + 60
        const plate = card + STUB_H + 76
        const H = plate + 136 + 52 + M
        setHeight(ctx, H)
        const page = '#cfc6b6'
        ctx.fillStyle = page
        ctx.fillRect(0, 0, W, H)
        const gold = goldFill(ctx, M, M, W - M, H - M)
        ctx.save()
        roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 30)
        ctx.clip()
        const back = ctx.createLinearGradient(0, 0, 0, H)
        back.addColorStop(0, main)
        back.addColorStop(0.5, deep)
        ctx.fillStyle = back
        ctx.fillRect(0, 0, W, H)
        if (a.lights) softPhoto(ctx, (p) => cover(p, a.lights, 0, 0, W, 860, [0.5, 0.6]), M, 860, 0, 620, 0.62)
        const dim = ctx.createRadialGradient(CX, Y, 80, CX, Y, 430)
        dim.addColorStop(0, rgba(deep, 0.92))
        dim.addColorStop(0.7, rgba(deep, 0.7))
        dim.addColorStop(1, rgba(deep, 0))
        ctx.fillStyle = dim
        ctx.fillRect(0, 0, W, 960)
        ctx.restore()
        ctx.strokeStyle = gold
        for (const [d, w] of [[18, 5], [30, 1.6]]) {
            roundRect(ctx, M + d, M + d, W - 2 * (M + d), H - 2 * (M + d), 18)
            ctx.lineWidth = w
            ctx.stroke()
        }
        for (const s of [-1, 1]) branch(ctx, CX, Y, 290, s, goldFill(ctx, CX - 330, Y - 300, CX + 330, Y + 300), { from: 0.16, to: 2.35, leaf: 74 })
        const h = headline(t)
        ctx.textAlign = 'center'
        ctx.fillStyle = goldFill(ctx, CX - 230, Y - 60, CX + 230, Y + 90)
        if (h.year) {
            fitFont(ctx, h.year, 430, 210, a.display)
            ctx.fillText(h.year, CX, Y + 92)
            fitFont(ctx, h.word, 400, 54, a.display)
            ctx.fillText(h.word, CX, Y + 168)
        } else {
            fitFont(ctx, h.word, 450, 90, a.display)
            ctx.fillText(h.word, CX, Y + 80)
        }
        sprite(ctx, a.cap, CX + 14, Y - 180, 400, -0.05)
        ctx.textAlign = 'left'
        pill(ctx, a, t, CX, pillY, { fill: light, ink: deep, middle: true })
        text.draw(130, titleY, true)
        tearLine(ctx, tear, M, W - M, light, page)
        roundRect(ctx, 110, card - 12, W - 220, STUB_H + 50, 26)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.strokeStyle = gold
        ctx.lineWidth = 6
        ctx.stroke()
        stub(ctx, a, code, t, card + 12, { ink: deep, soft: '#665d50', accent: '#96691a' })
        roundRect(ctx, 110, plate, W - 220, 136, 26)
        ctx.fillStyle = '#fdf6e3'
        ctx.fill()
        logos(ctx, a, CX, plate + 12, { ink: deep, rule: '#d9ab55' })
    },

    // Khmer style: the cap on a lotus, garlands of marigold
    gradlotus(ctx, a, t, code, [deep, main, light]) {
        const M = 36
        const text = words(ctx, a, t, { width: 820, font: a.display, color: '#fdf6e3', iconColor: deep, iconBg: light, sizes: [74, 62, 54, 48] })
        const SILL = 720
        const pillY = SILL + 216
        const titleY = pillY + 86
        const tear = titleY + text.height + 58
        const card = tear + 58
        const plate = card + STUB_H + 70
        const H = plate + 140 + 44 + M
        setHeight(ctx, H)
        const page = '#180520'
        ctx.fillStyle = page
        ctx.fillRect(0, 0, W, H)
        const gold = goldFill(ctx, M, M, W - M, H - M)
        const outer = (d, s) => templeBox(ctx, M + d, M + d, W - 2 * (M + d), H - 2 * (M + d), s)
        ctx.save()
        outer(0, 26)
        ctx.clip()
        const back = ctx.createLinearGradient(0, 0, 0, H)
        back.addColorStop(0, main)
        back.addColorStop(1, deep)
        ctx.fillStyle = back
        ctx.fillRect(0, 0, W, H)
        flowerWall(ctx, M, M, W - 2 * M, H - 2 * M, 72, 'rgba(236, 200, 119, 0.14)')
        // Rays behind the lotus
        const glow = ctx.createRadialGradient(CX, 440, 30, CX, 440, 470)
        glow.addColorStop(0, 'rgba(255, 226, 150, 0.95)')
        glow.addColorStop(0.35, 'rgba(255, 190, 110, 0.5)')
        glow.addColorStop(1, 'rgba(255, 180, 110, 0)')
        ctx.fillStyle = glow
        ctx.fillRect(0, 0, W, 940)
        ctx.fillStyle = 'rgba(255, 232, 170, 0.13)'
        for (let i = 0; i < 24; i++) {
            const v = (i / 24) * Math.PI * 2
            ctx.beginPath()
            ctx.moveTo(CX, 440)
            ctx.arc(CX, 440, 520, v, v + 0.12)
            ctx.fill()
        }
        ctx.restore()
        ctx.strokeStyle = gold
        for (const [d, s, w] of [[4, 26, 7], [18, 24, 2]]) { outer(d, s); ctx.lineWidth = w; ctx.stroke() }
        garlands(ctx, a, 62, 8)
        lotusBand(ctx, 90, SILL, W - 180, 40, gold)
        if (a.lotus) {
            sprite(ctx, a.lotus, CX - 270, 612, 290, -0.12)
            sprite(ctx, a.lotus, CX + 270, 612, 290, 0.12, -1)
            sprite(ctx, a.lotus, CX, 556, 470)
        }
        sprite(ctx, a.cap, CX + 10, 288, 500, -0.05)
        const h = headline(t)
        ctx.textAlign = 'center'
        ctx.fillStyle = goldFill(ctx, CX - 380, 0, CX + 380, 0)
        fitFont(ctx, [h.word, h.year].join(' '), 850, 96, a.display)
        ctx.fillText([h.word, h.year].filter(Boolean).join(' '), CX, SILL + 144)
        ctx.textAlign = 'left'
        pill(ctx, a, t, CX, pillY, { fill: light, ink: deep, middle: true })
        text.draw(130, titleY, true)
        for (const x of [M, W - M]) circle(ctx, x, tear, 32, page)
        for (let x = M + 58; x <= W - M - 58; x += 18.05) circle(ctx, x, tear, 3.5, gold)
        templeBox(ctx, 116, card - 14, W - 232, STUB_H + 58, 12)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.strokeStyle = gold
        ctx.lineWidth = 6
        ctx.stroke()
        stub(ctx, a, code, t, card + 14, { ink: deep, soft: '#6a5a6e', accent: main })
        templeBox(ctx, 116, plate, W - 232, 140, 12)
        ctx.fillStyle = '#fdf6e3'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.stroke()
        logos(ctx, a, CX, plate + 14, { ink: deep, rule: '#d9ab55' })
    },

    // A yearbook page: a red spine with tall letters, cream paper, red caps
    gradclass(ctx, a, t, code, [deep, main, light]) {
        const SPINE = 176
        const X = SPINE + 56
        const h = headline(t)
        const text = words(ctx, a, t, { width: W - X - 64, color: deep, iconColor: '#ffffff', iconBg: main, radius: 14 })
        const top = 640
        const titleY = top + 92
        const tear = titleY + text.height + 54
        const card = tear + 48
        const foot = card + STUB_H + 56
        const H = foot + 112 + 54
        setHeight(ctx, H)
        const paper = '#fff8ea'
        ctx.fillStyle = paper
        ctx.fillRect(0, 0, W, H)
        // Red corner with a gold edge
        for (const [d, fill] of [[34, light], [16, paper], [0, main]]) {
            ctx.beginPath()
            ctx.moveTo(0, 0)
            ctx.lineTo(W, 0)
            ctx.lineTo(W, 250 + d)
            ctx.lineTo(0, 610 + d * 1.1)
            ctx.closePath()
            ctx.fillStyle = fill
            ctx.fill()
        }
        const red = ctx.createLinearGradient(0, 0, W, 500)
        red.addColorStop(0, deep)
        red.addColorStop(0.7, main)
        red.addColorStop(1, '#cf2a40')
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(W, 0)
        ctx.lineTo(W, 250)
        ctx.lineTo(0, 610)
        ctx.closePath()
        ctx.fillStyle = red
        ctx.fill()
        ctx.textAlign = 'left'
        ctx.fillStyle = '#ffffff'
        fitFont(ctx, h.word, 760, h.khmer ? 92 : 118, a.display)
        ctx.fillText(h.word, X, 176)
        if (h.year) {
            fitFont(ctx, h.year, 520, 190, a.display)
            ctx.fillStyle = light
            ctx.fillText(h.year, X, 370)
        }
        confetti(ctx, 330, 720, 90, [light, main, deep, '#f08a5d'], (x, y) => x > 640 && y > 640 - x * 0.33)
        flyingCaps(ctx, a, '#d4152f', [['a', 930, 330, 230, 0.2], ['c', 740, 420, 170, 0.18], ['g', 880, 560, 250, -0.2], ['d', 1000, 480, 110, 0.4], ['h', 660, 560, 150, -0.2]])
        // The spine
        shadowed(ctx, rgba(deep, 0.4), 24, 0, () => { ctx.fillStyle = deep; ctx.fillRect(0, 0, SPINE, H) })
        ctx.fillStyle = light
        ctx.fillRect(SPINE - 12, 0, 5, H)
        ctx.save()
        ctx.translate(SPINE / 2 - 4, H - 80)
        ctx.rotate(-Math.PI / 2)
        ctx.textAlign = 'left'
        const spine = [h.word, h.year].filter(Boolean).join('  ')
        const size = fitFont(ctx, spine, H - 170, h.khmer ? 74 : 100, a.display)
        ctx.fillStyle = rgba(light, 0.92)
        ctx.fillText(spine, 0, size * 0.35)
        ctx.restore()
        pill(ctx, a, t, X, top, { fill: main, ink: '#ffffff' })
        text.draw(X, titleY)
        ctx.save()
        ctx.strokeStyle = rgba(main, 0.55)
        ctx.lineWidth = 4
        ctx.setLineDash([18, 14])
        ctx.beginPath()
        ctx.moveTo(X, tear)
        ctx.lineTo(W - 64, tear)
        ctx.stroke()
        ctx.restore()
        // The QR code sits in the middle of the paper, beside the spine
        ctx.save()
        ctx.translate(Math.round((SPINE + W) / 2 - CX), 0)
        roundRect(ctx, CX - 372, card - 16, 744, STUB_H + 40, 26)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        stub(ctx, a, code, t, card + 4, { ink: deep, soft: '#71595c', accent: main })
        logos(ctx, a, CX, foot, { ink: deep, rule: light })
        ctx.restore()
    },
}

/** Strings of marigolds hanging from the top corners. */
export function garlands(ctx, a, x, n, top = 92) {
    const flowers = [a.m1, a.m2, a.m3]
    for (const s of [0, 1]) {
        for (const [k, len] of [[0, n], [1, n - 3]]) {
            for (let i = 0; i < len; i++) {
                const px = x + 34 + k * 62 + Math.sin(i * 0.5) * 5
                sprite(ctx, flowers[(i + k) % 3], s ? W - px : px, top + i * 47, i === len - 1 ? 74 : 56, i, s ? -1 : 1)
            }
        }
    }
}

export const PICTURES = {
    gradsky: { ...CAPS, sky: skyUrl },
    gradgold: { cap: capUrl, lights: lightsUrl },
    gradlotus: { cap: capUrl, lotus: lotusUrl, m1: m1Url, m2: m2Url, m3: m3Url },
    gradclass: { ...CAPS },
}

/** graduation(id) gives the drawing function of one design. */
export const graduation = (id) => async (code, t) => {
    const colors = colorsOf(id)
    const a = await prepare(code, { ...t, more: headline(t).word }, { ink: colors[0], pictures: PICTURES[id] })
    const ctx = newCanvas().getContext('2d')
    DESIGNS[id](ctx, a, t, code, colors)
    return ctx.canvas
}
