// Technology: a code editor, an iPhone, an Android phone, artificial intelligence, cyber security.
import circuitUrl from '@/assets/images/frames/circuit.webp'
import armUrl from '@/assets/images/frames/robot-arm.webp'
import serversUrl from '@/assets/images/frames/servers.webp'
import { STUB_H, W, TextBlock, circle, infoList, logos, newCanvas, prepare, roundRect, setHeight, shadowed, stub } from './kit'
import { brain, net, rnd, shield } from './lights'
import { cover } from './nature'

const CX = W / 2
const MONO = 'Consolas, "SF Mono", Menlo, monospace'

const titleOf = (ctx, a, t, width, color, size = [92, 76, 64, 54]) =>
    new TextBlock(ctx, width).add(t.title, { size, weight: 700, font: a.body, color, lines: 5, lineH: /[\u1780-\u17ff]/.test(t.title) ? 1.5 : 1.12 })

const rowsOf = (t) => [
    { icon: 'user', text: t.name, weight: 700, size: [44, 36] },
    { icon: 'calendar', text: t.date },
    { icon: 'pin', text: t.place },
]

function box(ctx, x, y, w, h, r, fill) {
    roundRect(ctx, x, y, w, h, r)
    ctx.fillStyle = fill
    ctx.fill()
}

function gradient(ctx, x0, y0, x1, y1, colors) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    return g
}

/** "Your ticket" or "waiting list" on a pill. x: its left side, or its middle. Height: 58. */
function pill(ctx, a, t, x, y, { fill, ink, middle }) {
    const label = t.label.toUpperCase()
    ctx.font = `700 27px ${a.body}`
    const w = ctx.measureText(label).width + 56
    const left = middle ? x - w / 2 : x
    box(ctx, left, y, w, 58, 29, t.waitlist ? '#ff8a3c' : fill)
    ctx.fillStyle = t.waitlist ? '#3d1600' : ink
    ctx.fillText(label, left + 28, y + 39)
}

/** The line to tear along, with a notch on both sides. */
function tearLine(ctx, y, x0, x1, color, page) {
    ctx.save()
    ctx.strokeStyle = color
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.setLineDash([4, 16])
    ctx.beginPath()
    ctx.moveTo(x0 + 56, y)
    ctx.lineTo(x1 - 56, y)
    ctx.stroke()
    ctx.beginPath()
    ctx.rect(x0, y - 40, x1 - x0, 80)
    ctx.clip()
    for (const x of [x0 - 2, x1 + 2]) circle(ctx, x, y, 30, page)
    ctx.restore()
}

// ---------- Code: the ticket is a file in an editor, the QR code is the answer in the terminal ----------

export async function code(id, t) {
    const a = await prepare(id, t, { ink: '#0d1424' })
    const ctx = newCanvas().getContext('2d')
    const M = 36
    const X = 158 // text starts after the line numbers
    const STEP = 48
    const title = titleOf(ctx, a, t, W - M - X - 50, '#ffffff', [88, 74, 62, 52])
    const info = infoList(ctx, rowsOf(t), { width: W - M - X - 60, font: a.body, color: '#e6edf7', iconColor: '#0b1a12', iconBg: '#7ee787', radius: 18 })
    const pillY = M + 84 + 172
    const titleY = pillY + 78
    const infoY = titleY + title.height + 40
    const endY = infoY + info.height + 66
    const term = endY + 52
    const cardY = term + 150
    const foot = cardY + STUB_H + 76 + 48
    const H = foot + 156 + M
    setHeight(ctx, H)

    ctx.fillStyle = gradient(ctx, 0, 0, W, H, ['#1d3b6f', '#0a1226', '#123c37'])
    ctx.fillRect(0, 0, W, H)
    shadowed(ctx, 'rgba(0, 0, 0, 0.6)', 40, 14, () => box(ctx, M, M, W - 2 * M, H - 2 * M, 40, '#0d1424'))
    ctx.save()
    roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 40)
    ctx.clip()

    // Window bar with the open file
    ctx.fillStyle = '#1a2338'
    ctx.fillRect(M, M, W - 2 * M, 84)
    for (const [i, c] of ['#ff5f57', '#febc2e', '#28c840'].entries()) circle(ctx, 84 + i * 38, M + 42, 12, c)
    ctx.fillStyle = '#0d1424'
    ctx.fillRect(218, M, 260, 84)
    ctx.fillStyle = '#7ee787'
    ctx.fillRect(218, M, 260, 5)
    ctx.font = `600 27px ${MONO}`
    ctx.fillStyle = '#ffe07a'
    ctx.fillText('JS', 244, M + 52)
    ctx.fillStyle = '#e6edf7'
    ctx.fillText('my-ticket.js', 288, M + 52, 176)

    const write = (x, y, parts, size = 33) => {
        ctx.font = `600 ${size}px ${MONO}`
        for (const [text, color] of parts) {
            ctx.fillStyle = color
            ctx.fillText(text, x, y)
            x += ctx.measureText(text).width
        }
    }
    const [red, blue, violet, soft, sky] = ['#ff7b72', '#79c0ff', '#d2a8ff', '#c9d5e6', '#a5d6ff']
    // Line numbers, and the line being written
    ctx.fillStyle = 'rgba(126, 231, 135, 0.08)'
    ctx.fillRect(M, endY - 38, W - 2 * M, 54)
    ctx.save()
    ctx.textAlign = 'right'
    ctx.font = `500 24px ${MONO}`
    ctx.fillStyle = '#4d5b76'
    for (let y = M + 144, i = 1; y < term - 24; y += STEP, i++) ctx.fillText(i, 118, y)
    ctx.restore()
    write(X, M + 144, [['import', red], [' { you } ', soft], ['from', red], [" 'pss'", sky]])
    write(X, M + 144 + STEP + 8, [['const', red], [' ticket', blue], [' = ', soft], ['join', violet], ['({', soft]])
    pill(ctx, a, t, X, pillY, { fill: '#7ee787', ink: '#0b1a12' })
    title.draw(X, titleY)
    // The guide line of the block
    ctx.fillStyle = 'rgba(121, 192, 255, 0.25)'
    ctx.fillRect(X - 24, pillY, 3, endY - 46 - pillY)
    info.draw(X, infoY)
    write(X, endY, [['})', soft], ['  // see you there', '#6f8f7c']])
    ctx.fillStyle = '#7ee787'
    ctx.fillRect(X + 372, endY - 28, 4, 38)

    // Terminal
    ctx.fillStyle = '#070c18'
    ctx.fillRect(M, term, W - 2 * M, H - term)
    ctx.fillStyle = '#26324c'
    ctx.fillRect(M, term, W - 2 * M, 3)
    write(84, term + 54, [['TERMINAL', '#7d8ba6']], 24)
    write(84, term + 110, [['$', '#7ee787'], [' pss check-in ', '#ffffff'], ['--ready', blue]], 33)
    ctx.strokeStyle = '#7ee787'
    ctx.lineWidth = 7
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(934, term + 98)
    ctx.lineTo(950, term + 114)
    ctx.lineTo(982, term + 78)
    ctx.stroke()
    box(ctx, 84, cardY, W - 168, STUB_H + 76, 32, '#ffffff')
    stub(ctx, a, id, t, cardY + 40, { ink: '#0d1424', soft: '#56647c', accent: '#187a3c' })

    // Status bar with the logos
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(M, foot, W - 2 * M, 160)
    ctx.fillStyle = '#7ee787'
    ctx.fillRect(M, foot, W - 2 * M, 7)
    logos(ctx, a, CX, foot + 28, { ink: '#0d1424' })
    ctx.restore()
    return ctx.canvas
}

// ---------- Phones: the ticket is the screen ----------

/** The phone around the screen; draws the screen inside its rounded corners. */
function phone(ctx, H, { x, y, r, metal, keys, screen }) {
    const w = W - 2 * x
    const h = H - 2 * y
    for (const [side, ky, kh] of keys) box(ctx, side < 0 ? x - 8 : x + w - 10, y + ky, 18, kh, 7, metal[1])
    shadowed(ctx, 'rgba(10, 14, 40, 0.5)', 46, 18, () => box(ctx, x, y, w, h, r, gradient(ctx, x, y, x + w, y + h, metal)))
    box(ctx, x + 7, y + 7, w - 14, h - 14, r - 7, '#05070d')
    ctx.save()
    roundRect(ctx, x + 22, y + 22, w - 44, h - 44, r - 22)
    ctx.clip()
    screen()
    ctx.restore()
}

/** Signal, wifi and battery, ending at x. */
function signals(ctx, x, y, color) {
    ctx.save()
    ctx.fillStyle = ctx.strokeStyle = color
    for (let i = 0; i < 4; i++) {
        const h = 9 + i * 6
        roundRect(ctx, x - 152 + i * 11, y - h, 7, h, 2)
        ctx.fill()
    }
    ctx.lineWidth = 5
    ctx.lineCap = 'butt'
    for (const r of [11, 21]) {
        ctx.beginPath()
        ctx.arc(x - 82, y - 2, r, -Math.PI * 0.76, -Math.PI * 0.24)
        ctx.stroke()
    }
    circle(ctx, x - 82, y - 4, 4, color)
    ctx.lineWidth = 3
    roundRect(ctx, x - 52, y - 26, 44, 25, 8)
    ctx.stroke()
    box(ctx, x - 47, y - 21, 28, 15, 4, color)
    box(ctx, x - 5, y - 18, 4, 9, 2, color)
    ctx.restore()
}

/** iPhone: a flowing wallpaper, panes of glass, and the ticket as a pass from the wallet. */
export async function ios(id, t) {
    const a = await prepare(id, t, { ink: '#141b3c' })
    const ctx = newCanvas().getContext('2d')
    const X = 88 // cards
    const wide = W - 2 * X
    const title = titleOf(ctx, a, t, 820, '#ffffff', [90, 76, 64, 52])
    const info = infoList(ctx, rowsOf(t), { width: wide - 80, font: a.body, color: '#ffffff', iconColor: '#3a2bb8', iconBg: '#ffffff', radius: 20 })
    const pillY = 206
    const titleY = pillY + 80
    const glass = titleY + title.height + 44
    const pass = glass + info.height + 76 + 32
    const passH = 176 + STUB_H + 84
    const H = pass + passH + 62 + 44
    setHeight(ctx, H)

    ctx.fillStyle = gradient(ctx, 0, 0, W, H, ['#dfe6fb', '#f6dfee', '#d9ecfa'])
    ctx.fillRect(0, 0, W, H)
    phone(ctx, H, {
        x: 26, y: 20, r: 128, metal: ['#f1eee9', '#9d9a96', '#d8d4ce'], keys: [[-1, 260, 60], [-1, 370, 110], [-1, 505, 110], [1, 400, 170]],
        screen: () => {
            ctx.fillStyle = gradient(ctx, 0, 0, W, H * 0.8, ['#2a1a86', '#4a2fd0', '#1769d8', '#0d2a78'])
            ctx.fillRect(0, 0, W, H)
            const glow = (x, y, r, rgb, alpha) => {
                const g = ctx.createRadialGradient(x, y, 0, x, y, r)
                for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `rgba(${rgb}, ${alpha * (1 - i / 6) ** 1.6})`)
                circle(ctx, x, y, r, g)
            }
            glow(980, 160, 640, '255, 92, 150', 0.95)
            glow(1060, 420, 460, '255, 160, 70', 0.7)
            glow(60, 760, 620, '30, 200, 255', 0.6)
            glow(120, 120, 420, '130, 70, 255', 0.7)
            // Ribbons of light
            for (let i = 0; i < 5; i++) {
                ctx.beginPath()
                ctx.moveTo(-40, 520 + i * 46)
                ctx.bezierCurveTo(320, 160 + i * 70, 620, 1020 + i * 24, W + 40, 330 + i * 92)
                ctx.strokeStyle = `rgba(255, 255, 255, ${0.13 - i * 0.02})`
                ctx.lineWidth = 46 - i * 7
                ctx.stroke()
            }
        },
    })
    // Status bar and the island with the camera
    ctx.font = `700 36px ${a.body}`
    ctx.fillStyle = '#ffffff'
    ctx.fillText('9:41', 140, 116)
    signals(ctx, W - 128, 116, '#ffffff')
    box(ctx, CX - 135, 68, 270, 74, 37, '#05070d')
    circle(ctx, CX + 96, 105, 15, '#131a33')
    circle(ctx, CX + 96, 105, 7, '#2b3b78')

    pill(ctx, a, t, 116, pillY, { fill: '#ffffff', ink: '#3a2bb8' })
    shadowed(ctx, 'rgba(20, 8, 80, 0.55)', 20, 4, () => title.draw(116, titleY))
    // Glass
    roundRect(ctx, X, glass, wide, info.height + 76, 52)
    ctx.fillStyle = 'rgba(24, 14, 96, 0.34)'
    ctx.fill()
    ctx.strokeStyle = gradient(ctx, X, glass, X + wide, glass + info.height, ['rgba(255, 255, 255, 0.75)', 'rgba(255, 255, 255, 0.15)', 'rgba(255, 255, 255, 0.5)'])
    ctx.lineWidth = 3
    ctx.stroke()
    info.draw(X + 40, glass + 38)

    // The pass, on two others
    box(ctx, X + 44, pass - 0, wide - 88, 80, 40, 'rgba(255, 255, 255, 0.35)')
    shadowed(ctx, 'rgba(8, 10, 60, 0.45)', 34, 10, () => box(ctx, X, pass + 16, wide, passH, 52, '#ffffff'))
    logos(ctx, a, CX, pass + 46, { ink: '#141b3c' })
    tearLine(ctx, pass + 190, X, X + wide, '#b9c3ee', '#1c46ae')
    stub(ctx, a, id, t, pass + 226, { ink: '#141b3c', soft: '#5a6382', accent: '#4a2fd0' })
    box(ctx, CX - 150, H - 74, 300, 9, 4.5, '#ffffff')
    return ctx.canvas
}

/** A round shape with soft waves along its edge. */
function flower(ctx, x, y, r, n, fill, depth = 0.09) {
    ctx.beginPath()
    for (let i = 0; i <= 180; i++) {
        const angle = (i / 180) * Math.PI * 2
        const far = r * (1 - depth + depth * Math.cos(angle * n))
        ctx.lineTo(x + far * Math.cos(angle), y + far * Math.sin(angle))
    }
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
}

/** Android: flat colours that belong together, very round shapes, tiles like the quick settings. */
export async function android(id, t) {
    const INK = '#0b3322'
    const a = await prepare(id, t, { ink: INK })
    const ctx = newCanvas().getContext('2d')
    const X = 76
    const wide = W - 2 * X
    const title = titleOf(ctx, a, t, wide - 128, INK, [92, 78, 66, 54])
    const tiles = [['user', t.name, '#0f6b45', '#ffffff', '#c9f7d9', INK], ['calendar', t.date, '#ffd9c7', '#4a1d07', '#a3421a', '#ffffff'], ['pin', t.place, '#d6e3ff', '#0c2a5c', '#2d5bb5', '#ffffff']]
        .filter((i) => i[1])
        .map(([icon, text, fill, color, iconBg, iconColor]) => {
            const row = infoList(ctx, [{ icon, text, weight: icon === 'user' ? 700 : 500, size: icon === 'user' ? [44, 36] : 33 }], { width: wide - 64, font: a.body, color, iconColor, iconBg, box: 76, radius: 38 })
            return { row, fill, h: row.height + 36 }
        })
    const search = 158
    const hero = search + 152 + 26
    const heroH = Math.max(430, title.height + 296) // the title stays below the flower
    const tilesY = hero + heroH + 22
    const card = tilesY + tiles.reduce((h, i) => h + i.h + 16, 0) + 8
    const H = card + STUB_H + 80 + 104 + 24
    setHeight(ctx, H)

    ctx.fillStyle = gradient(ctx, 0, 0, W, H, ['#bfe9cf', '#eaf3d6', '#cfe0ff'])
    ctx.fillRect(0, 0, W, H)
    phone(ctx, H, {
        x: 26, y: 20, r: 96, metal: ['#4b5551', '#1c2320', '#59645f'], keys: [[1, 330, 190], [1, 570, 100]],
        screen: () => {
            ctx.fillStyle = '#eef5ea'
            ctx.fillRect(0, 0, W, H)
        },
    })
    // Status bar with the round camera
    ctx.font = `700 33px ${a.body}`
    ctx.fillStyle = INK
    ctx.fillText('10:30', 100, 112)
    signals(ctx, W - 96, 112, INK)
    circle(ctx, CX, 98, 24, '#05070d')
    circle(ctx, CX, 98, 9, '#24304f')

    // Logos where the search bar is
    shadowed(ctx, 'rgba(11, 51, 34, 0.14)', 16, 4, () => box(ctx, X, search, wide, 152, 76, '#ffffff'))
    logos(ctx, a, CX, search + 20, { ink: INK, rule: '#b7d8c4' })

    ctx.save()
    roundRect(ctx, X, hero, wide, heroH, 72)
    ctx.fillStyle = '#a5ecc2'
    ctx.fill()
    ctx.clip()
    flower(ctx, W - 176, hero + 118, 214, 12, '#7fdba6')
    flower(ctx, W - 176, hero + 118, 118, 8, '#ffb693', 0.12)
    circle(ctx, W - 176, hero + 118, 44, '#fff6d8')
    box(ctx, W - 470, hero - 60, 104, 190, 52, '#c9f7d9')
    ctx.restore()
    pill(ctx, a, t, X + 56, hero + 52, { fill: INK, ink: '#ffffff' })
    title.draw(X + 56, hero + heroH - title.height - 44)

    let y = tilesY
    for (const { row, fill, h } of tiles) {
        box(ctx, X, y, wide, h, Math.min(h / 2, 58), fill)
        row.draw(X + 22, y + 18)
        y += h + 16
    }
    shadowed(ctx, 'rgba(11, 51, 34, 0.18)', 22, 6, () => box(ctx, X, card, wide, STUB_H + 76, 72, '#ffffff'))
    stub(ctx, a, id, t, card + 40, { ink: INK, soft: '#4f6458', accent: '#0f6b45' })

    // Back, home, overview
    const nav = H - 76
    ctx.strokeStyle = ctx.fillStyle = INK
    ctx.lineWidth = 6
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(CX - 206, nav - 17)
    ctx.lineTo(CX - 236, nav)
    ctx.lineTo(CX - 206, nav + 17)
    ctx.closePath()
    ctx.stroke()
    circle(ctx, CX, nav, 17)
    ctx.stroke()
    roundRect(ctx, CX + 206, nav - 16, 32, 32, 7)
    ctx.stroke()
    return ctx.canvas
}

// ---------- AI and cyber security: real photos under coloured light ----------

/** The card of the ticket with a photo at the top that sinks into the dark. */
function photoCard(ctx, H, photo, high, { M, page, from, to, strength, focus }) {
    ctx.fillStyle = page
    ctx.fillRect(0, 0, W, H)
    shadowed(ctx, `rgba(${to}, 0.5)`, 34, 12, () => box(ctx, M, M, W - 2 * M, H - 2 * M, 56, `rgb(${to})`))
    ctx.save()
    roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 56)
    ctx.clip()
    if (photo) cover(ctx, photo, M, M, W - 2 * M, high, focus)
    const g = ctx.createLinearGradient(0, M, 0, M + high)
    g.addColorStop(0, `rgba(${from}, ${strength})`)
    g.addColorStop(0.45, `rgba(${from}, ${strength + 0.12})`)
    g.addColorStop(1, `rgb(${to})`)
    ctx.fillStyle = g
    ctx.fillRect(0, M, W, high + 1)
    ctx.restore()
}

/** AI: a robot hand holds an idea; the QR code sits on a chip with golden legs. */
export async function ai(id, t) {
    const a = await prepare(id, t, { ink: '#1c0b45', pictures: { circuit: circuitUrl, arm: armUrl } })
    const ctx = newCanvas().getContext('2d')
    const M = 36
    const title = titleOf(ctx, a, t, 860, '#ffffff')
    const info = infoList(ctx, rowsOf(t), { width: 860, font: a.body, color: '#ffffff', iconColor: '#1c0b45', iconBg: '#c4a5ff', radius: 34 })
    const idea = [W - 262, 520]
    const pillY = 584
    const titleY = Math.max(pillY + 80, 700)
    const infoY = titleY + title.height + 44
    const chip = infoY + info.height + 108
    const chipH = 40 + STUB_H + 34 + 160
    const H = chip + chipH + 64 + M
    setHeight(ctx, H)

    photoCard(ctx, H, a.circuit, titleY + title.height + 160, { M, page: '#e4dcf7', from: '52, 18, 128', to: '18, 7, 52', strength: 0.5, focus: [0.4, 0.4] })
    ctx.save()
    roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 56)
    ctx.clip()
    net(ctx, 70, 560, 60, 640, 26, '196, 160, 255', 5)
    const glow = ctx.createRadialGradient(...idea, 0, ...idea, 420)
    glow.addColorStop(0, 'rgba(150, 100, 255, 0.75)')
    glow.addColorStop(1, 'rgba(110, 60, 255, 0)')
    circle(ctx, ...idea, 420, glow)
    brain(ctx, ...idea, 104)
    if (a.arm) {
        const w = 372
        const h = w * (a.arm.height / a.arm.width)
        shadowed(ctx, 'rgba(12, 3, 44, 0.6)', 28, 10, () => ctx.drawImage(a.arm, idea[0] - w / 2 - 5, idea[1] + 46 - h, w, h))
    }
    ctx.restore()

    pill(ctx, a, t, 104, pillY, { fill: '#c4a5ff', ink: '#1c0b45' })
    shadowed(ctx, 'rgba(14, 4, 48, 0.8)', 18, 3, () => title.draw(104, titleY))
    info.draw(104, infoY)

    // Tracks run from the chip to its edges
    const [x0, x1] = [116, W - 116]
    ctx.strokeStyle = 'rgba(196, 165, 255, 0.35)'
    ctx.lineWidth = 3
    for (let i = 0; i < 9; i++) {
        const x = 200 + i * 85
        ctx.beginPath()
        ctx.moveTo(x, chip)
        ctx.lineTo(x, chip - 44)
        ctx.lineTo(x + (i - 4) * 7, chip - 60)
        ctx.stroke()
        circle(ctx, x + (i - 4) * 7, chip - 64, 5, '#c4a5ff')
    }
    ctx.fillStyle = gradient(ctx, x0 - 30, chip, x1 + 30, chip + chipH, ['#ffe9a3', '#c98f2b', '#ffe08a', '#b97d1f', '#ffe9a3'])
    for (let x = x0 + 58; x < x1 - 60; x += 47) ctx.fillRect(x, chip - 24, 22, chipH + 48)
    for (let y = chip + 58; y < chip + chipH - 60; y += 47) ctx.fillRect(x0 - 24, y, x1 - x0 + 48, 22)
    shadowed(ctx, 'rgba(160, 110, 255, 0.95)', 44, 0, () => box(ctx, x0, chip, x1 - x0, chipH, 30, '#ffffff'))
    circle(ctx, x0 + 40, chip + 40, 10, '#c4a5ff')
    stub(ctx, a, id, t, chip + 40, { ink: '#1c0b45', soft: '#5f5480', accent: '#6b3fd4' })
    ctx.fillStyle = '#e2d6fb'
    ctx.fillRect(x0 + 50, chip + 40 + STUB_H + 18, x1 - x0 - 100, 3)
    logos(ctx, a, CX, chip + 40 + STUB_H + 46, { ink: '#1c0b45', rule: '#c4a5ff' })
    return ctx.canvas
}

/** Cyber security: a shield of light in front of servers; a scanner reads the QR code. */
export async function cyber(id, t) {
    const a = await prepare(id, t, { ink: '#03261d', pictures: { servers: serversUrl } })
    const ctx = newCanvas().getContext('2d')
    const M = 36
    const title = titleOf(ctx, a, t, 860, '#ffffff')
    const info = infoList(ctx, rowsOf(t), { width: 860, font: a.body, color: '#ffffff', iconColor: '#03261d', iconBg: '#2ee6a6', radius: 34 })
    const pillY = 640
    const titleY = pillY + 82
    const infoY = titleY + title.height + 44
    const tear = infoY + info.height + 58
    const card = tear + 76
    const H = card + STUB_H + 76 + 64 + M
    setHeight(ctx, H)

    photoCard(ctx, H, a.servers, titleY + title.height + 120, { M, page: '#d9eee6', from: '3, 48, 42', to: '2, 24, 24', strength: 0.4, focus: [0.5, 0.3] })
    ctx.save()
    roundRect(ctx, M, M, W - 2 * M, H - 2 * M, 56)
    ctx.clip()
    // Falling numbers on both sides of the shield
    ctx.textAlign = 'center'
    ctx.font = `700 27px ${MONO}`
    for (let c = 0; c < 18; c++) {
        const x = c < 9 ? 78 + c * 34 : W - 78 - (c - 9) * 34
        const long = 6 + Math.floor(rnd(c, 51) * 9)
        const from = 236 + rnd(c, 52) * 130
        for (let i = 0; i < long && from + i * 32 < 620; i++) {
            ctx.fillStyle = `rgba(70, 245, 185, ${(0.15 + (0.85 * i) / long) * (1 - (c % 9) * 0.07)})`
            ctx.fillText(rnd(c * 20 + i, 53) > 0.5 ? '1' : '0', x, from + i * 32)
        }
    }
    ctx.textAlign = 'left'
    // Logos on a slanted label
    const label = (dx) => {
        ctx.beginPath()
        ctx.moveTo(0, M)
        ctx.lineTo(958 + dx, M)
        ctx.lineTo(892 + dx, M + 156)
        ctx.lineTo(0, M + 156)
        ctx.closePath()
    }
    label(26)
    ctx.fillStyle = '#2ee6a6'
    ctx.fill()
    label(0)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    logos(ctx, a, 476, M + 22, { ink: '#03261d', rule: '#2ee6a6' })
    const halo = ctx.createRadialGradient(CX, 420, 0, CX, 420, 330)
    halo.addColorStop(0, 'rgba(46, 230, 166, 0.55)')
    halo.addColorStop(1, 'rgba(46, 230, 166, 0)')
    circle(ctx, CX, 420, 330, halo)
    for (const [r, dash] of [[212, [90, 34]], [238, [8, 18]]]) {
        circle(ctx, CX, 416, r)
        ctx.setLineDash(dash)
        ctx.strokeStyle = 'rgba(92, 245, 192, 0.6)'
        ctx.lineWidth = 4
        ctx.stroke()
    }
    ctx.setLineDash([])
    shield(ctx, CX, 420, 168)
    ctx.restore()

    pill(ctx, a, t, CX, pillY, { fill: '#2ee6a6', ink: '#03261d', middle: true })
    shadowed(ctx, 'rgba(0, 24, 20, 0.85)', 18, 3, () => title.draw(CX, titleY, { align: 'center' }))
    info.draw(104, infoY)
    tearLine(ctx, tear, M, W - M, 'rgba(46, 230, 166, 0.7)', '#d9eee6')

    // The scanner around the QR code
    const [x0, x1, y0, y1] = [116, W - 116, card, card + STUB_H + 76]
    box(ctx, x0, y0, x1 - x0, y1 - y0, 36, '#ffffff')
    shadowed(ctx, 'rgba(46, 230, 166, 0.95)', 20, 0, () => {
        ctx.strokeStyle = '#2ee6a6'
        ctx.lineWidth = 10
        ctx.lineCap = ctx.lineJoin = 'round'
        for (const [x, y, sx, sy] of [[x0 - 28, y0 - 28, 1, 1], [x1 + 28, y0 - 28, -1, 1], [x0 - 28, y1 + 28, 1, -1], [x1 + 28, y1 + 28, -1, -1]]) {
            ctx.beginPath()
            ctx.moveTo(x, y + sy * 130)
            ctx.lineTo(x, y + sy * 34)
            ctx.quadraticCurveTo(x, y, x + sx * 34, y)
            ctx.lineTo(x + sx * 130, y)
            ctx.stroke()
        }
    })
    stub(ctx, a, id, t, card + 40, { ink: '#03261d', soft: '#48655c', accent: '#0b7a57' })
    return ctx.canvas
}
