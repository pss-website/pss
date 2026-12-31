// Colours of the visitor's photo: a gentle grade that makes it match the frame, as in a film.
// Only blend modes are used, because the canvas "filter" is missing on many iPhones.

/** light: colour of the bright side (top); shade: colour of the shadows (bottom);
 *  power: how strong; calm: how much of the photo's own colour is taken away. */
export const GRADES = {
    khmer: { light: '#ffcf87', shade: '#6b1424', power: 0.62, calm: 0.16 },
    newyear: { light: '#ffd58a', shade: '#a3123a', power: 0.52, calm: 0.06 },
    water: { light: '#ffd9a0', shade: '#0c2a5e', power: 0.62, calm: 0.12 },
    party: { light: '#ffd3cf', shade: '#4b1280', power: 0.58, calm: 0.06 },
    modern: { light: '#bfeaff', shade: '#0a55b0', power: 0.52, calm: 0.1 },
    career: { light: '#ffe0bd', shade: '#0d2350', power: 0.56, calm: 0.12 },
    workshop: { light: '#e9fff3', shade: '#0a5a55', power: 0.52, calm: 0.12 },
    gradsky: { light: '#fff1cc', shade: '#1c4fa0', power: 0.52, calm: 0.07 },
    gradgold: { light: '#ffdf9e', shade: '#2a1c0c', power: 0.58, calm: 0.14 },
    gradlotus: { light: '#ffe0b8', shade: '#5f1f6c', power: 0.54, calm: 0.1 },
    gradclass: { light: '#ffecd0', shade: '#8a1426', power: 0.52, calm: 0.08 },
    ceremony: { light: '#ffe3a6', shade: '#16285a', power: 0.6, calm: 0.14 },
    code: { light: '#d5e6ff', shade: '#122a52', power: 0.56, calm: 0.16 },
    network: { light: '#c8f2ff', shade: '#0a3f78', power: 0.58, calm: 0.16 },
    ai: { light: '#ecdcff', shade: '#3a1690', power: 0.56, calm: 0.12 },
    cyber: { light: '#d8ffee', shade: '#06483e', power: 0.56, calm: 0.18 },
    sunset: { light: '#ffb070', shade: '#6b2350', power: 0.7, calm: 0.12 },
    mountain: { light: '#eaf5cf', shade: '#1d4a38', power: 0.58, calm: 0.16 },
    sky: { light: '#e2f3ff', shade: '#4d9bd8', power: 0.5, calm: 0.08 },
    summer: { light: '#ffe08f', shade: '#e39a4a', power: 0.52, calm: 0 },
    winter: { light: '#e6f3ff', shade: '#3c78ad', power: 0.6, calm: 0.3 },
    sea: { light: '#d2fbff', shade: '#0c6680', power: 0.58, calm: 0.12 },
    rice: { light: '#f4ffbf', shade: '#2f6b22', power: 0.54, calm: 0.06 },
    harvest: { light: '#ffd48a', shade: '#7a430c', power: 0.66, calm: 0.16 },
}

const rgba = (hex, alpha) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${alpha})`

/** Measures the light of a photo: the gains that take away a yellow, red or blue cast, and a little light
 *  for underexposed photos. Nobody's skin is made paler: a photo only counts as underexposed when even its
 *  brightest parts are dim, not when the person in it has dark skin. */
export function lightOf(photo) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(photo, 0, 0, 64, 64)
    const { data } = ctx.getImageData(0, 0, 64, 64)
    const sum = [0, 0, 0]
    const grays = []
    for (let i = 0; i < data.length; i += 4) {
        for (let k = 0; k < 3; k++) sum[k] += (data[i + k] / 255) ** 5 // the bright parts show the colour of the light
        grays.push((0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255)
    }
    const seen = sum.map((s) => Math.max(0.05, (s / (data.length / 4)) ** 0.2))
    const grey = 0.299 * seen[0] + 0.587 * seen[1] + 0.114 * seen[2]
    const bright = grays.sort((a, b) => a - b)[Math.floor(grays.length * 0.97)]
    const brighter = Math.min(1.14, Math.max(1, 0.66 / Math.max(0.1, bright)))
    return seen.map((s) => Math.min(1.24, Math.max(0.9, (grey / s) ** 0.42)) * brighter)
}

/** The same colour in a middle lightness: as soft light it tints a photo without making it lighter or darker. */
function even(color) {
    const n = parseInt(color.slice(1), 16)
    const c = [n >> 16, (n >> 8) & 255, n & 255]
    const y = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
    return `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v + 128 - y))).toString(16).padStart(2, '0')).join('')}`
}

/** Colours the photo that was just drawn. bottom: the line where the photo ends; light: see lightOf. */
export function gradePhoto(ctx, grade, bottom, light) {
    if (!grade) return
    const { width: w, height: h } = ctx.canvas
    const fill = (mode, style) => {
        ctx.globalCompositeOperation = mode
        ctx.fillStyle = style
        ctx.fillRect(0, 0, w, h)
    }
    /** A layer that changes from one strength to another without any visible step. */
    const layer = (mode, color, from, to, start, end) => {
        const g = ctx.createLinearGradient(0, 0, 0, bottom)
        for (let i = 0; i <= 12; i++) {
            const t = i / 12
            g.addColorStop(start + (end - start) * t, rgba(color, (from + (to - from) * t * t * (3 - 2 * t)).toFixed(4)))
        }
        fill(mode, g)
    }
    ctx.save()
    if (light) {
        const part = (f) => `rgb(${light.map((g) => Math.round(255 * f(g))).join(', ')})`
        if (light.some((g) => g < 1)) fill('multiply', part((g) => Math.min(1, g)))
        if (light.some((g) => g > 1)) fill('color-dodge', part((g) => 1 - 1 / Math.max(1, g))) // x / (1 - c): a clean gain
    }
    const { light: sun, shade, power, calm } = grade
    if (calm) fill('saturation', `rgba(128, 128, 128, ${calm * 0.25})`)
    layer('soft-light', even(sun), power * 0.42, power * 0.2, 0, 1)
    layer('color', sun, power * 0.1, power * 0.05, 0, 1)
    // The colour of the panel comes in below the face only
    layer('soft-light', shade, 0, power * 0.55, 0.6, 1)
    layer('color', shade, 0, power * 0.34, 0.6, 1)
    layer('multiply', shade, 0, power * 0.34, 0.72, 1)
    ctx.restore()
}

/** A grade made from the colours of an admin's own frame. */
export function gradeOf(img) {
    const c = document.createElement('canvas')
    c.width = c.height = 48
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(img, 0, 0, 48, 48)
    const { data } = ctx.getImageData(0, 0, 48, 48)
    const sum = [0, 0, 0]
    let total = 0
    for (let i = 0; i < data.length; i += 4) {
        const rgb = [data[i], data[i + 1], data[i + 2]]
        const weight = (data[i + 3] / 255) * (Math.max(...rgb) - Math.min(...rgb)) // strong colours count, grey and white don't
        rgb.forEach((v, k) => { sum[k] += v * weight })
        total += weight
    }
    if (total < 6000) return null // a black, white or grey frame: the photo keeps its colours
    const main = sum.map((v) => v / total)
    const mix = (to, part) => `#${main.map((v) => Math.round(v + (to - v) * part).toString(16).padStart(2, '0')).join('')}`
    return { light: mix(255, 0.72), shade: mix(0, 0.35), power: 0.52, calm: 0.08 }
}
