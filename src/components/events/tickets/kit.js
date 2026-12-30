// Tools shared by the ticket designs: text that fits, logos, icons, QR code.
import QRCode from 'qrcode'
import { qrText } from '@/services/checkinApi'
import pssLogo from '@/assets/images/pss_logo.png'
import pnLogo from '@/assets/images/pn_logo.png'
import cinzelUrl from '@/assets/fonts/cinzel-latin-bold.woff2'
import moulUrl from '@/assets/fonts/moul-khmer.woff2'
import { ICONS } from './icons'

export const W = 1080 // every ticket is this wide; the height follows the text

export const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
})

/** The QR code of a registration code, as an image address. */
export const qrImage = (code, size = 320, dark = '#0f172a') =>
    QRCode.toDataURL(qrText(code), { width: size, margin: 1, errorCorrectionLevel: 'M', color: { dark, light: '#ffffff' } })

// Title fonts, loaded only when a ticket is drawn: Cinzel for Latin letters, Moul for Khmer.
let titleFonts
const loadTitleFonts = () => (titleFonts ||= Promise.all([['Ticket Cinzel', cinzelUrl], ['Ticket Moul', moulUrl]].map(async ([name, url]) => {
    try {
        document.fonts.add(await new FontFace(name, `url("${url}")`).load())
    } catch { titleFonts = null /* the page's own font is used; try again next time */ }
})))

const optional = (src) => loadImage(src).catch(() => null)

/** Everything a design needs: logos, QR code, its pictures ({ name: address }) and the fonts. */
export async function prepare(code, t, { ink = '#0f172a', pictures = {} } = {}) {
    const body = getComputedStyle(document.body).fontFamily || 'sans-serif'
    const names = Object.keys(pictures)
    const [pss, pn, qr, , , , ...images] = await Promise.all([
        optional(pssLogo),
        optional(pnLogo),
        code ? qrImage(code, QR, ink).then(loadImage) : null, // photo frames have no code
        loadTitleFonts(),
        // The weights used below: a canvas doesn't load a web font by itself.
        ...[500, 700].map((w) => document.fonts?.load(`${w} 30px ${body}`, Object.values(t).join(' ')).catch(() => null)),
        ...names.map((n) => optional(pictures[n])),
    ])
    return { pss, pn, qr, body, display: `"Ticket Cinzel", "Ticket Moul", ${body}`, ...Object.fromEntries(names.map((n, i) => [n, images[i]])) }
}

export const newCanvas = () => {
    const canvas = document.createElement('canvas')
    canvas.width = W
    return canvas
}
/** Sets the height once the text is measured. This also clears the canvas. */
export function setHeight(ctx, h) {
    ctx.canvas.height = Math.round(h)
    ctx.imageSmoothingQuality = 'high'
    ctx.textBaseline = 'alphabetic'
}

/** Splits text into lines that fit `width` (by words; Khmer, which has no spaces, by word parts). */
export function wrap(ctx, text, width, maxLines = 99) {
    const seg = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null
    const parts = seg ? [...seg.segment(text)].map((s) => s.segment) : text.split(/(\s+)/)
    const lines = []
    let line = ''
    for (const p of parts) {
        const next = line + p
        if (line && ctx.measureText(next.trimEnd()).width > width && !/^[\p{P}]+$/u.test(p)) {
            lines.push(line.trim())
            line = p.trimStart()
        } else line = next
    }
    if (line.trim()) lines.push(line.trim())
    if (lines.length > maxLines) {
        lines.length = maxLines
        lines[maxLines - 1] = `${lines[maxLines - 1].replace(/.{2}$/u, '')}…`
    }
    return lines
}

const isKhmer = (text) => /[\u1780-\u17ff]/.test(text || '')

/**
 * Text in a column: measured first, drawn later.
 * add(text, { size: 40 or [68, 58, 50], font, weight, color, lines, before, lineH })
 * With several sizes, the first that fits on two lines is used.
 */
export class TextBlock {
    constructor(ctx, width) {
        this.ctx = ctx
        this.width = width
        this.rows = []
        this.height = 0
    }

    add(text, { size, font, weight = 500, color, lines = 2, before = 0, lineH, width = this.width, icon }) {
        if (!text) return this
        const { ctx } = this
        const sizes = [].concat(size)
        const fontOf = (s) => `${weight} ${s}px ${font}`
        const fits = (s) => { ctx.font = fontOf(s); return wrap(ctx, text, width).length <= 2 }
        const px = sizes.find(fits) || sizes.at(-1)
        ctx.font = fontOf(px)
        // Khmer letters stack, so they need higher lines.
        const high = px * (lineH || (isKhmer(text) ? 1.65 : px > 44 ? 1.18 : 1.42))
        wrap(ctx, text, width, lines).forEach((line, i) => {
            const row = { line, font: ctx.font, color, high, px, before: i ? 0 : before, icon: i ? null : icon }
            this.rows.push(row)
            this.height += high + row.before
        })
        return this
    }

    /** color may be a function (x, y) => fill; onRow(row, top, baseline) runs before each line. */
    draw(x, top, { align = 'left', onRow } = {}) {
        const { ctx } = this
        let y = top
        ctx.save()
        ctx.textAlign = align
        for (const r of this.rows) {
            y += r.before
            const base = y + r.high / 2 + r.px * 0.35
            onRow?.(r, y, base)
            ctx.font = r.font
            ctx.fillStyle = typeof r.color === 'function' ? r.color(x, base) : r.color
            ctx.fillText(r.line, x, base)
            y += r.high
        }
        ctx.restore()
    }
}

/** Date, place and name, each with an icon: rows that fill themselves. Returns { height, draw(x, y) }. */
export function infoList(ctx, items, { width, font, color, iconColor, iconBg, box = 68, gap = 20, radius = 20 }) {
    const rows = items.filter((i) => i.text).map((i) => {
        const block = new TextBlock(ctx, width - box - 24).add(i.text, { size: i.size || 33, weight: i.weight || 500, font, color: i.color || color, lines: 3, lineH: 1.3 * (isKhmer(i.text) ? 1.2 : 1) })
        return { icon: i.icon, block, h: Math.max(box, block.height) }
    })
    return {
        height: rows.reduce((h, r) => h + r.h + gap, -gap),
        draw(x, y) {
            for (const r of rows) {
                if (iconBg) {
                    roundRect(ctx, x, y + (r.h - box) / 2, box, box, radius)
                    ctx.fillStyle = iconBg
                    ctx.fill()
                }
                icon(ctx, r.icon, x + box * 0.22, y + r.h / 2 - box * 0.28, box * 0.56, iconColor)
                r.block.draw(x + box + 24, y + (r.h - r.block.height) / 2)
                y += r.h + gap
            }
        },
    }
}

export function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
}

/** Runs draw() around (x, y), then puts the canvas back. Paths made in it are kept, so filling
 *  them afterwards uses the colours of the whole picture (one sheet of gold, not one per leaf). */
export function at(ctx, x, y, draw, angle = 0) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    draw()
    ctx.restore()
}

export function icon(ctx, name, x, y, size, color, width = 2) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size / 24, size / 24)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke(new Path2D(ICONS[name]))
    ctx.restore()
}

export function circle(ctx, x, y, r, fill) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    if (fill) {
        ctx.fillStyle = fill
        ctx.fill()
    }
}

export function shadowed(ctx, color, blur, dy, draw) {
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = blur
    ctx.shadowOffsetY = dy
    draw()
    ctx.restore()
}

/** Both logos in one row, centred on cx (about 760 wide, 116 high). For light backgrounds. */
export function logos(ctx, a, cx, y, { ink = '#0f172a', rule = '#cbd5e1' } = {}) {
    const h = 112
    const pnW = a.pn ? h * (a.pn.width / a.pn.height) : 0
    ctx.save()
    ctx.textAlign = 'left'
    ctx.font = `700 29px ${a.body}`
    const nameW = ctx.measureText('Promoting Skills').width
    const total = h + 18 + nameW + 40 + 40 + pnW
    let x = cx - total / 2
    if (a.pss) ctx.drawImage(a.pss, x, y, h, h)
    x += h + 18
    ctx.fillStyle = ink
    ctx.fillText('Promoting Skills', x, y + 50)
    ctx.fillText('for Success', x, y + 87)
    x += nameW + 40
    ctx.fillStyle = rule
    ctx.fillRect(x - 1, y + 8, 2, h - 16)
    x += 40
    if (a.pn) ctx.drawImage(a.pn, x, y, pnW, h)
    ctx.restore()
}

/** The code to read out, each letter in its own space so none is misread. */
export function codeText(ctx, code, cx, y, { color, size = 72, step = 74 }) {
    ctx.save()
    ctx.textAlign = 'center'
    ctx.fillStyle = color
    ctx.font = `700 ${size}px ui-monospace, Menlo, Consolas, monospace`
    ;[...code].forEach((ch, i, all) => ctx.fillText(ch, cx + (i - (all.length - 1) / 2) * step, y))
    ctx.restore()
}

/** Side of the QR code on every ticket: more than half the width, so a phone at the door reads it easily.
 *  The code is 23 squares wide with its white edge: 23 x 26 pixels keeps every square sharp. */
export const QR = 598

/** Draws the QR code on whole pixels (a blurred edge makes it harder to read). */
export function drawQr(ctx, a, y) {
    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(a.qr, Math.round(W / 2 - QR / 2), Math.round(y), QR, QR)
    ctx.restore()
}
/** Height of the QR code with its code and hint below. */
export const STUB_H = QR + 190

/** The QR code, large and centred, with the code and the hint below. */
export function stub(ctx, a, code, t, y, { ink, soft, accent }) {
    const cx = W / 2
    drawQr(ctx, a, y)
    ctx.save()
    ctx.textAlign = 'center'
    ctx.fillStyle = accent
    ctx.font = `700 25px ${a.body}`
    ctx.fillText(t.codeLabel.toUpperCase(), cx, y + QR + 42)
    codeText(ctx, code, cx, y + QR + 118, { color: ink, size: 78, step: 80 })
    ctx.fillStyle = soft
    ctx.font = `500 29px ${a.body}`
    ctx.fillText(t.hint, cx, y + QR + 172)
    ctx.restore()
}
