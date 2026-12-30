// Portrait retouch: smoother skin, as in a photo studio. Eyes, lips, hair and clothes stay sharp,
// and the shape of the face and the colour of the skin don't change. It runs in the browser only.

const SIDE = 1100 // the size at which the skin is studied; the finest texture of the photo is kept

/** Mean of the square around every pixel (radius r), in two passes. */
function boxBlur(src, w, h, r) {
    const tmp = new Float32Array(src.length)
    const out = new Float32Array(src.length)
    for (let y = 0; y < h; y++) {
        const row = y * w
        let sum = 0
        for (let x = 0; x < Math.min(r, w); x++) sum += src[row + x]
        for (let x = 0; x < w; x++) {
            if (x + r < w) sum += src[row + x + r]
            if (x - r - 1 >= 0) sum -= src[row + x - r - 1]
            tmp[row + x] = sum / (Math.min(w - 1, x + r) - Math.max(0, x - r) + 1)
        }
    }
    const sums = new Float32Array(w)
    for (let y = 0; y < Math.min(r, h); y++) for (let x = 0; x < w; x++) sums[x] += tmp[y * w + x]
    for (let y = 0; y < h; y++) {
        const add = y + r < h ? (y + r) * w : -1
        const drop = y - r - 1 >= 0 ? (y - r - 1) * w : -1
        const n = Math.min(h - 1, y + r) - Math.max(0, y - r) + 1
        for (let x = 0; x < w; x++) {
            if (add >= 0) sums[x] += tmp[add + x]
            if (drop >= 0) sums[x] -= tmp[drop + x]
            out[y * w + x] = sums[x] / n
        }
    }
    return out
}

const soft = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
}

/** Edge-aware smoothing of several planes at once (a recursive filter, in rows and in columns).
 *  steps: how far every pixel is from the next one, along x and y; a face line is a long way. */
function flow(planes, w, h, stepX, stepY, sigma) {
    const n = w * h
    const vx = new Float32Array(n)
    const vy = new Float32Array(n)
    const ROUNDS = 3
    for (let round = 0; round < ROUNDS; round++) {
        const s = (sigma * Math.sqrt(3) * 2 ** (ROUNDS - round - 1)) / Math.sqrt(4 ** ROUNDS - 1)
        const k = -Math.SQRT2 / s
        for (let i = 0; i < n; i++) {
            vx[i] = Math.exp(k * stepX[i])
            vy[i] = Math.exp(k * stepY[i])
        }
        for (const p of planes) {
            for (let y = 0; y < h; y++) {
                const row = y * w
                for (let i = row + 1; i < row + w; i++) p[i] += vx[i] * (p[i - 1] - p[i])
                for (let i = row + w - 2; i >= row; i--) p[i] += vx[i + 1] * (p[i + 1] - p[i])
            }
            for (let i = w; i < n; i++) p[i] += vy[i] * (p[i - w] - p[i])
            for (let i = n - w - 1; i >= 0; i--) p[i] += vy[i + w] * (p[i + w] - p[i])
        }
    }
}

/**
 * Finds what must change: returns pixels where 128 means "leave as it is".
 * Skin is only mixed with skin near it, never with hair, clothes or the wall, so no line gets blurred.
 */
export function skinChange(data, w, h) {
    const n = w * h
    const size = Math.max(w, h)
    const Y = new Float32Array(n)
    const B = new Float32Array(n)
    const R = new Float32Array(n)
    let skin = new Float32Array(n)
    for (let i = 0; i < n; i++) {
        const r = data[i * 4]
        const g = data[i * 4 + 1]
        const b = data[i * 4 + 2]
        const y = 0.299 * r + 0.587 * g + 0.114 * b
        Y[i] = y / 255
        // Every skin tone has nearly the same hue; only the lightness differs.
        const cb = 0.564 * (b - y)
        const cr = 0.713 * (r - y)
        B[i] = cb / 255
        R[i] = cr / 255
        skin[i] = soft(4, 12, cr) * (1 - soft(48, 58, cr)) * soft(-60, -48, cb) * (1 - soft(-6, 1, cb)) * soft(20, 44, y)
    }
    const fine = Math.max(1, Math.round(size * 0.0028))
    const twice = (p, r) => boxBlur(boxBlur(p, w, h, r), w, h, r)
    // Only the inside of the skin: its border with hair, clothes and the wall stays sharp
    skin = twice(skin, fine).map((v) => soft(0.55, 0.95, v))

    // How light this person's skin is: brown hair has the hue of skin, but it is much darker
    let sum = 0
    let count = 0.001
    for (let i = 0; i < n; i++) {
        sum += Y[i] * skin[i]
        count += skin[i]
    }
    const usual = sum / count
    for (let i = 0; i < n; i++) skin[i] *= soft(0.42, 0.62, Y[i] / usual)

    // The face without its small marks: only real lines are left in it
    const calmY = twice(Y, fine)
    const calmB = twice(B, fine)
    const calmR = twice(R, fine)
    // Eyes, eyebrows and nostrils are darker than the skin around them, lips are redder: they stay as they are
    const wide = Math.round(size * 0.03)
    const area = twice(skin, wide)
    const nearY = twice(Y.map((v, i) => v * skin[i]), wide)
    const nearR = twice(R.map((v, i) => v * skin[i]), wide)
    const keep = new Float32Array(n)
    for (let i = 0; i < n; i++) {
        const a = Math.max(0.02, area[i])
        const dark = soft(0.13, 0.27, 1 - calmY[i] / Math.max(0.05, nearY[i] / a))
        const red = soft(0.03, 0.055, calmR[i] - nearR[i] / a)
        keep[i] = skin[i] * (1 - dark) * (1 - red)
    }

    const stepX = new Float32Array(n)
    const stepY = new Float32Array(n)
    const sigma = size * 0.01
    const line = sigma / 0.055 // a difference of 0.055 is a line of the face
    for (let i = 0; i < n; i++) {
        const far = (j) => 1 + line * (Math.abs(calmY[i] - calmY[j]) + 1.6 * (Math.abs(calmB[i] - calmB[j]) + Math.abs(calmR[i] - calmR[j])))
        stepX[i] = i % w ? far(i - 1) : 1e6
        stepY[i] = i >= w ? far(i - w) : 1e6
    }
    const only = (p) => p.map((v, i) => v * keep[i])
    const y1 = only(Y)
    const w1 = keep.slice()
    flow([y1, w1], w, h, stepX, stepY, sigma)
    // The colour is evened over a larger part of the skin than the light: red patches go, the shape stays
    const b2 = only(B)
    const r2 = only(R)
    const w2 = keep.slice()
    flow([b2, r2, w2], w, h, stepX, stepY, sigma * 2.4)

    const out = new Uint8ClampedArray(n * 4).fill(255)
    for (let i = 0; i < n; i++) {
        const k = keep[i] * 255
        // Small marks go completely; a large difference is the shape of the face, or a hair, and stays
        const lift = w1[i] > 0.01 ? y1[i] / w1[i] - Y[i] : 0
        const dy = k * lift * (1 - 0.8 * soft(0.05, 0.13, Math.abs(lift)))
        const db = w2[i] > 0.01 ? k * (b2[i] / w2[i] - B[i]) : 0
        const dr = w2[i] > 0.01 ? k * (r2[i] / w2[i] - R[i]) : 0
        const red = dy + dr / 0.713
        const blue = dy + db / 0.564
        out[i * 4] = 128 + red
        out[i * 4 + 1] = 128 + (dy - 0.299 * red - 0.114 * blue) / 0.587
        out[i * 4 + 2] = 128 + blue
    }
    return out
}

function newCanvas(w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
}

/** The work is done beside the page, so that it doesn't freeze on slower phones. */
function study(image) {
    const here = () => skinChange(image.data, image.width, image.height)
    if (typeof Worker === 'undefined') return Promise.resolve(here())
    return new Promise((resolve) => {
        let worker
        const finish = (result) => { worker?.terminate(); resolve(result) }
        try {
            worker = new Worker(new URL('./retouch.worker.js', import.meta.url), { type: 'module' })
            worker.onmessage = (e) => finish(e.data)
            worker.onerror = () => finish(here())
            worker.postMessage({ data: image.data, w: image.width, h: image.height })
        } catch { finish(here()) }
    })
}

/** Returns a fully retouched copy of a photo (a canvas). Draw it over the original, more or less see-through. */
export async function retouch(photo) {
    const k = Math.min(1, SIDE / Math.max(photo.width, photo.height))
    const small = newCanvas(Math.max(1, Math.round(photo.width * k)), Math.max(1, Math.round(photo.height * k)))
    const s = small.getContext('2d', { willReadFrequently: true })
    s.imageSmoothingQuality = 'high'
    s.drawImage(photo, 0, 0, small.width, small.height)
    const change = await study(s.getImageData(0, 0, small.width, small.height))
    s.putImageData(new ImageData(change, small.width, small.height), 0, 0)

    const { width: w, height: h } = photo
    const grown = newCanvas(w, h)
    const g = grown.getContext('2d', { willReadFrequently: true })
    g.imageSmoothingQuality = 'high'
    g.drawImage(small, 0, 0, w, h)
    const diff = g.getImageData(0, 0, w, h).data
    g.drawImage(photo, 0, 0)
    const result = g.getImageData(0, 0, w, h)
    const { data } = result
    for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) data[i + c] += diff[i + c] - 128
    g.putImageData(result, 0, 0)
    return grown
}
