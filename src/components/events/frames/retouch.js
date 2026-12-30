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

/**
 * Finds what must change: returns pixels where 128 means "leave as it is".
 * The smoothing is a guided filter: small marks go away, strong edges stay.
 */
export function skinChange(data, w, h) {
    const n = w * h
    const light = new Float32Array(n)
    const parts = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]
    let skin = new Float32Array(n)
    for (let i = 0; i < n; i++) {
        const r = data[i * 4]
        const g = data[i * 4 + 1]
        const b = data[i * 4 + 2]
        const y = 0.299 * r + 0.587 * g + 0.114 * b
        light[i] = y / 255
        parts[0][i] = r / 255
        parts[1][i] = g / 255
        parts[2][i] = b / 255
        // Every skin tone has nearly the same hue; only the lightness differs.
        const cb = 128 + 0.564 * (b - y)
        const cr = 128 + 0.713 * (r - y)
        skin[i] = soft(130, 138, cr) * (1 - soft(172, 182, cr)) * soft(72, 84, cb) * (1 - soft(122, 129, cb)) * soft(22, 48, y)
    }
    const size = Math.max(w, h)
    skin = boxBlur(boxBlur(skin, w, h, Math.round(size * 0.003)), w, h, Math.round(size * 0.003))

    const radius = Math.max(3, Math.round(size * 0.011))
    const eps = 0.0019 // about 4% of contrast: spots are below; eyes, lips and the line of the jaw above
    const mean = boxBlur(light, w, h, radius)
    const square = new Float32Array(n)
    for (let i = 0; i < n; i++) square[i] = light[i] * light[i]
    const spread = boxBlur(square, w, h, radius)
    for (let i = 0; i < n; i++) spread[i] = Math.max(0, spread[i] - mean[i] * mean[i])

    const out = new Uint8ClampedArray(n * 4).fill(255)
    const product = new Float32Array(n)
    for (let c = 0; c < 3; c++) {
        const p = parts[c]
        for (let i = 0; i < n; i++) product[i] = light[i] * p[i]
        const pMean = boxBlur(p, w, h, radius)
        const slope = boxBlur(product, w, h, radius)
        const base = new Float32Array(n)
        for (let i = 0; i < n; i++) {
            slope[i] = (slope[i] - mean[i] * pMean[i]) / (spread[i] + eps)
            base[i] = pMean[i] - slope[i] * mean[i]
        }
        const a = boxBlur(slope, w, h, radius)
        const b = boxBlur(base, w, h, radius)
        for (let i = 0; i < n; i++) out[i * 4 + c] = 128 + 255 * skin[i] * (a[i] * light[i] + b[i] - p[i])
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
