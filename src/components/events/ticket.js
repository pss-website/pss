// The ticket people keep after registering: a QR code with their code, and a picture of the
// ticket to save on the phone (it works at the door without internet).
import QRCode from 'qrcode'
import { qrText } from '@/services/checkinApi'
import logoUrl from '@/assets/images/pss_logo.png'

/** The QR code of a registration code, as an image address. */
export const qrImage = (code, size = 320) =>
    QRCode.toDataURL(qrText(code), { width: size, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0f172a', light: '#ffffff' } })

const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
})

/** Splits text into lines that fit `width` (by words; Khmer, which has no spaces, by word parts). */
function wrap(ctx, text, width, maxLines) {
    const seg = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null
    const parts = seg ? [...seg.segment(text)].map((s) => s.segment) : text.split(/(\s+)/)
    const lines = []
    let line = ''
    for (const p of parts) {
        const next = line + p
        if (line && ctx.measureText(next.trimEnd()).width > width) {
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

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
}

/**
 * Draws the ticket (1080 × 1600, phone-shaped) and returns it as a PNG.
 * t: { label, title, date, place, name, codeLabel, hint, waitlist }
 */
export async function ticketPng(code, t) {
    const W = 1080
    const H = 1600
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')
    const font = getComputedStyle(document.body).fontFamily || 'sans-serif'
    await document.fonts?.ready

    // Background and card
    ctx.fillStyle = '#e2e8f0'
    ctx.fillRect(0, 0, W, H)
    const X = 60
    const CW = W - 120
    ctx.save()
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)'
    ctx.shadowBlur = 40
    ctx.shadowOffsetY = 12
    roundRect(ctx, X, 60, CW, H - 120, 48)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.restore()

    // Header band
    ctx.save()
    roundRect(ctx, X, 60, CW, 230, 48)
    ctx.clip()
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(X, 60, CW, 260)
    const glow = ctx.createRadialGradient(X + CW - 80, 80, 10, X + CW - 80, 80, 380)
    glow.addColorStop(0, 'rgba(0, 174, 239, 0.45)')
    glow.addColorStop(1, 'rgba(0, 174, 239, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(X, 60, CW, 260)
    ctx.restore()
    try {
        const logo = await loadImage(logoUrl)
        ctx.save()
        ctx.beginPath()
        ctx.arc(X + 110, 175, 62, 0, Math.PI * 2)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.clip()
        ctx.drawImage(logo, X + 52, 117, 116, 116)
        ctx.restore()
    } catch { /* no logo: the text is enough */ }
    ctx.fillStyle = '#ffffff'
    ctx.font = `800 44px ${font}`
    ctx.fillText('Promoting Skills for Success', X + 200, 168)
    ctx.fillStyle = 'rgba(255,255,255,0.65)'
    ctx.font = `500 28px ${font}`
    ctx.fillText('A Gateway for Life', X + 200, 212)

    // Ticket label and event
    let y = 370
    ctx.fillStyle = t.waitlist ? '#ea580c' : '#00AEEF'
    ctx.font = `800 30px ${font}`
    ctx.fillText(t.label.toUpperCase(), X + 70, y)
    y += 70
    ctx.fillStyle = '#0f172a'
    ctx.font = `800 56px ${font}`
    for (const line of wrap(ctx, t.title, CW - 140, 3)) {
        ctx.fillText(line, X + 70, y)
        y += 70
    }
    y += 10
    ctx.font = `500 34px ${font}`
    ctx.fillStyle = '#475569'
    for (const line of [t.date, t.place].filter(Boolean)) {
        for (const l of wrap(ctx, line, CW - 140, 2)) {
            ctx.fillText(l, X + 70, y)
            y += 50
        }
    }
    if (t.name) {
        ctx.fillStyle = '#0f172a'
        ctx.font = `700 38px ${font}`
        ctx.fillText(wrap(ctx, t.name, CW - 140, 1)[0], X + 70, y + 6)
        y += 56
    }

    // Tear line
    y = Math.max(y + 30, 780)
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 4
    ctx.setLineDash([18, 14])
    ctx.beginPath()
    ctx.moveTo(X + 50, y)
    ctx.lineTo(X + CW - 50, y)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = '#e2e8f0'
    for (const cx of [X, X + CW]) {
        ctx.beginPath()
        ctx.arc(cx, y, 34, 0, Math.PI * 2)
        ctx.fill()
    }

    // QR code and code
    const qrSize = 460
    const qr = await loadImage(await qrImage(code, qrSize))
    const qx = (W - qrSize) / 2
    const qy = y + 60
    ctx.drawImage(qr, qx, qy, qrSize, qrSize)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#94a3b8'
    ctx.font = `800 26px ${font}`
    ctx.fillText(t.codeLabel.toUpperCase(), W / 2, qy + qrSize + 70)
    ctx.fillStyle = '#0f172a'
    ctx.font = `800 84px ui-monospace, Menlo, Consolas, monospace`
    ctx.fillText(code.split('').join(' '), W / 2, qy + qrSize + 160)
    ctx.fillStyle = '#64748b'
    ctx.font = `500 30px ${font}`
    ctx.fillText(t.hint, W / 2, qy + qrSize + 225)
    ctx.textAlign = 'left'

    return new Promise((resolve) => c.toBlob(resolve, 'image/png'))
}

/** Saves the ticket: the share sheet on phones (Save image), a download elsewhere. */
export async function saveTicket(code, t) {
    const blob = await ticketPng(code, t)
    const file = new File([blob], `PSS-ticket-${code}.png`, { type: 'image/png' })
    const touch = matchMedia('(pointer: coarse)').matches
    if (touch && navigator.canShare?.({ files: [file] })) {
        try {
            await navigator.share({ files: [file], title: t.title })
            return
        } catch (e) {
            if (e?.name === 'AbortError') return
        }
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
