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

/** Colours the photo that was just drawn. bottom: the line where the photo ends. */
export function gradePhoto(ctx, grade, bottom) {
    if (!grade) return
    const { width: w, height: h } = ctx.canvas
    const layer = (mode, stops) => {
        const g = ctx.createLinearGradient(0, 0, 0, bottom)
        for (const [at, color] of stops) g.addColorStop(at, color)
        ctx.globalCompositeOperation = mode
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
    }
    const { light, shade, power, calm } = grade
    ctx.save()
    if (calm) layer('saturation', [[0, `rgba(128, 128, 128, ${calm})`], [1, `rgba(128, 128, 128, ${calm})`]])
    layer('soft-light', [[0, rgba(light, power)], [0.55, rgba(light, power * 0.6)], [1, rgba(shade, power * 0.8)]])
    layer('color', [[0, rgba(light, power * 0.16)], [0.55, rgba(light, power * 0.16)], [1, rgba(shade, power * 0.42)]])
    layer('multiply', [[0, rgba(shade, 0)], [0.55, rgba(shade, 0)], [1, rgba(shade, power * 0.6)]]) // the foot of the photo sinks into the panel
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
