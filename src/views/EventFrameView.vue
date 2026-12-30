<template>
    <div class="bg-slate-50 text-slate-800 font-sans">
        <PreviewBanner v-if="draft" text="This event is a draft: only you can see it." admin-route="admin-events" />
        <main class="px-4 sm:px-6 pt-28 md:pt-32 pb-16 md:pb-24 max-w-6xl mx-auto min-h-[70vh]">
            <router-link :to="`/events/${route.params.slug}`" class="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-[#0083b8] transition mb-6">
                <span class="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center"><ArrowLeft class="w-4 h-4" /></span>
                {{ t('events.frame.back') }}
            </router-link>

            <div v-if="loading" class="h-96 rounded-[2rem] bg-slate-100 animate-pulse" aria-busy="true"></div>

            <div v-else-if="!ev || !frames.length" class="max-w-xl mx-auto bg-white border border-slate-100 rounded-[2rem] p-10 text-center">
                <span class="mx-auto mb-5 w-16 h-16 rounded-3xl bg-slate-50 text-slate-400 flex items-center justify-center"><ImageOff class="w-7 h-7" /></span>
                <p class="text-slate-600">{{ t(problem || 'events.frame.none') }}</p>
            </div>

            <template v-else>
                <h1 class="text-3xl md:text-4xl font-black text-slate-900 leading-tight">{{ t('events.frame.card_title') }}</h1>
                <p class="mt-2 font-bold text-slate-700">{{ text.title }}</p>
                <p class="mt-1 text-slate-600 max-w-2xl leading-relaxed">{{ t('events.frame.subtitle') }}</p>

                <div class="mt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_23rem] gap-6 lg:gap-10 items-start">
                    <!-- Picture -->
                    <section class="lg:sticky lg:top-28" @dragover.prevent @drop.prevent="onDrop">
                        <div class="relative mx-auto w-full overflow-hidden rounded-3xl bg-slate-200 shadow-panel" :style="{ maxWidth: `min(100%, ${70 / ratio}vh)`, aspectRatio: 1 / ratio }">
                            <canvas ref="canvas" :width="W" :height="size.h" tabindex="0" role="img" :aria-label="t('events.frame.canvas')"
                                class="w-full h-full block focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#00AEEF]"
                                :class="photo && (dragging ? 'cursor-grabbing touch-none' : 'cursor-grab touch-none')"
                                @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @wheel="onWheel" @keydown="onKey"></canvas>
                            <label v-if="!photo" class="absolute inset-0 flex items-center justify-center cursor-pointer has-[input:focus-visible]:ring-4 has-[input:focus-visible]:ring-inset has-[input:focus-visible]:ring-[#00AEEF]">
                                <input type="file" accept="image/*" class="sr-only" @change="onFile" />
                                <span class="inline-flex items-center gap-2.5 px-6 py-4 rounded-2xl bg-[#F6A240] text-white font-black shadow-btn"><ImagePlus class="w-5 h-5" /> {{ t('events.frame.add') }}</span>
                            </label>
                        </div>
                        <p v-if="message" class="mt-4 mx-auto max-w-xl rounded-2xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700" role="alert">{{ message }}</p>
                    </section>

                    <!-- Choices -->
                    <section class="space-y-7">
                        <div v-if="photo" class="space-y-4">
                            <div>
                                <label for="frame-zoom" :class="heading">{{ t('events.frame.zoom') }}</label>
                                <input id="frame-zoom" v-model.number="view.zoom" type="range" min="1" :max="MAX_ZOOM" step="0.01" class="w-full accent-[#00AEEF]" />
                                <p class="mt-1 text-xs text-slate-500 leading-relaxed">{{ t('events.frame.hint') }}</p>
                            </div>
                            <div class="rounded-2xl bg-white border border-slate-200 px-4 py-3">
                                <div class="flex items-center justify-between gap-4 text-sm">
                                    <label for="frame-skin" class="font-black text-slate-900">{{ t('events.frame.skin') }}</label>
                                    <span class="font-bold text-slate-500 tabular-nums" aria-hidden="true">{{ skin }}%</span>
                                </div>
                                <input id="frame-skin" v-model.number="skin" type="range" min="0" max="100" step="5" class="mt-2 w-full accent-[#00AEEF]" />
                                <p class="text-xs text-slate-500">{{ t('events.frame.skin_hint') }}</p>
                            </div>
                            <label v-if="overlay?.grade" class="flex items-center justify-between gap-4 rounded-2xl bg-white border border-slate-200 px-4 py-3 cursor-pointer has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-[#00AEEF]">
                                <span class="text-sm">
                                    <span class="block font-black text-slate-900">{{ t('events.frame.match') }}</span>
                                    <span class="block text-xs text-slate-500 mt-0.5">{{ t('events.frame.match_hint') }}</span>
                                </span>
                                <input id="frame-match" v-model="match" type="checkbox" role="switch" class="peer sr-only" />
                                <span class="relative w-11 h-6 flex-shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-[#00AEEF] after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" aria-hidden="true"></span>
                            </label>
                            <label class="inline-flex items-center gap-2 text-sm font-bold text-[#0083b8] cursor-pointer hover:underline has-[input:focus-visible]:ring-2 rounded">
                                <input type="file" accept="image/*" class="sr-only" @change="onFile" /><RefreshCw class="w-4 h-4" /> {{ t('events.frame.change') }}
                            </label>
                        </div>

                        <fieldset v-if="frames.length > 1">
                            <legend :class="heading">{{ t('events.frame.frames') }}</legend>
                            <div class="grid grid-cols-4 lg:grid-cols-3 gap-2.5">
                                <label v-for="(f, i) in frames" :key="f" class="relative aspect-square cursor-pointer rounded-2xl overflow-hidden bg-slate-200 ring-offset-2 ring-offset-slate-50 transition has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-4 has-[input:focus-visible]:outline-[#00AEEF]"
                                    :class="frame === f ? 'ring-[3px] ring-[#00AEEF]' : 'hover:opacity-85'">
                                    <input v-model="frame" type="radio" name="frame" :value="f" class="sr-only" :aria-label="t('events.frame.frame_n', { n: i + 1 })" />
                                    <img v-if="thumbs[f]" :src="thumbs[f]" alt="" class="w-full h-full object-cover" />
                                </label>
                            </div>
                        </fieldset>

                        <fieldset v-if="!isOwnFrame(frame)">
                            <legend :class="heading">{{ t('events.frame.format') }}</legend>
                            <div class="grid grid-cols-3 gap-2">
                                <label v-for="(d, id) in FORMATS" :key="id" class="cursor-pointer rounded-2xl border bg-white px-2 py-3 flex flex-col items-center justify-end gap-2 text-sm font-bold transition has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-[#00AEEF]"
                                    :class="format === id ? 'border-[#00AEEF] text-slate-900 ring-1 ring-[#00AEEF]' : 'border-slate-200 text-slate-500 hover:border-slate-300'">
                                    <input v-model="format" type="radio" name="format" :value="id" class="sr-only" />
                                    <span class="w-6 rounded border-2 border-current" :style="{ aspectRatio: d[0] / d[1] }" aria-hidden="true"></span>
                                    {{ t(`events.frame.${id}`) }}
                                </label>
                            </div>
                        </fieldset>

                        <div class="space-y-3">
                            <button v-if="canShare" type="button" :disabled="!ready" :class="[mainBtn, 'bg-[#F6A240] text-white']" @click="share"><Share2 class="w-5 h-5" /> {{ t('events.frame.share') }}</button>
                            <button type="button" :disabled="!ready" :class="[mainBtn, canShare ? 'bg-white border-2 border-slate-200 text-slate-800' : 'bg-[#F6A240] text-white']" @click="save"><Download class="w-5 h-5" /> {{ t('events.frame.save') }}</button>
                            <p v-if="saved" class="text-sm font-bold text-emerald-700 flex items-center gap-2" role="status"><Check class="w-4 h-4 flex-shrink-0" /> {{ t('events.frame.saved') }}</p>
                            <p class="flex items-start gap-2 text-xs text-slate-500 leading-relaxed"><ShieldCheck class="w-4 h-4 text-emerald-600 flex-shrink-0" /> {{ t('events.frame.private') }}</p>
                        </div>
                    </section>
                </div>
            </template>
        </main>
        <Footer />
    </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowLeft, Check, Download, ImageOff, ImagePlus, RefreshCw, Share2, ShieldCheck } from 'lucide-vue-next'
import Footer from '@/components/common/Footer.vue'
import PreviewBanner from '@/components/blog/PreviewBanner.vue'
import { dateRange, pick } from '@/components/events/events'
import { gradePhoto, lightOf } from '@/components/events/frames/grade'
import { retouch } from '@/components/events/frames/retouch'
import { FORMATS, drawFrame, isOwnFrame, placePhoto } from '@/components/events/frames'
import { downloadFile, imageFile } from '@/components/events/ticket'
import { getEvent } from '@/services/eventsApi'

const W = 1080
const MAX_ZOOM = 4
const MAX_SIDE = 2400 // larger photos are made smaller first, so moving them stays smooth on phones

const { t, locale } = useI18n()
const route = useRoute()

const heading = 'block text-sm font-black text-slate-900 mb-3'
const mainBtn = 'w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl font-black transition hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-4 focus-visible:ring-[#00AEEF]/40'

const ev = ref(null)
const draft = ref(false)
const loading = ref(true)
const problem = ref('')
const message = ref('')
const saved = ref(false)

const frames = computed(() => ev.value?.frames || [])
const frame = ref('')
const format = ref('square')
const text = computed(() => ({
    phrase: t(ev.value.past ? 'events.frame.was_there' : 'events.frame.joining'),
    title: pick(ev.value.title, ev.value.title?.[locale.value] ? locale.value : 'en'),
    date: dateRange(ev.value, locale.value),
    place: ev.value.location,
}))

// ---------- picture ----------

const canvas = ref(null)
const photo = shallowRef(null) // canvas with the visitor's photo
const overlay = shallowRef(null) // { canvas, hole, grade } of the chosen frame
const match = ref(true) // the colours of the photo follow the frame
const START_Y = 0.6 // 1 = top of the photo, 0 = middle
const view = reactive({ zoom: 1, x: 0, y: START_Y })
const smooth = shallowRef(null) // the same photo with smooth skin; made a moment after the photo opens
const skin = ref(80) // how much of it is shown, 0 to 100
let daylight = null // the colour of the light in the photo (see grade.js)
let retouching = Promise.resolve()
const size = reactive({ h: W })
const ratio = computed(() => size.h / W)
const ready = computed(() => !!photo.value && !!overlay.value)

function paint() {
    const ctx = canvas.value?.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingQuality = 'high'
    const back = ctx.createLinearGradient(0, 0, 0, size.h)
    back.addColorStop(0, '#c9d6e2')
    back.addColorStop(1, '#a3b5c6')
    ctx.fillStyle = back
    ctx.fillRect(0, 0, W, size.h)
    if (photo.value && overlay.value) {
        const p = placePhoto(photo.value, overlay.value.hole, view)
        ctx.drawImage(photo.value, p.x, p.y, p.w, p.h)
        if (smooth.value && skin.value) {
            ctx.globalAlpha = skin.value / 100
            ctx.drawImage(smooth.value, p.x, p.y, p.w, p.h)
            ctx.globalAlpha = 1
        }
        if (match.value) gradePhoto(ctx, overlay.value.grade, overlay.value.hole.y + overlay.value.hole.h, daylight)
    }
    if (overlay.value) ctx.drawImage(overlay.value.canvas, 0, 0)
}
let waiting = 0
function repaint() {
    cancelAnimationFrame(waiting)
    waiting = requestAnimationFrame(paint)
}

let run = 0
async function loadFrame() {
    if (!frame.value) return
    const mine = ++run
    try {
        const next = await drawFrame(frame.value, format.value, text.value)
        if (mine !== run) return
        overlay.value = next
        size.h = next.canvas.height
        message.value = ''
        await nextTick() // changing the height clears the canvas
        paint()
    } catch {
        if (mine === run) message.value = t('events.frame.failed')
    }
}
watch([frame, format, locale], loadFrame)
watch([view, photo, match, skin], () => { saved.value = false; repaint() })

async function openPhoto(file) {
    message.value = ''
    const url = URL.createObjectURL(file)
    try {
        const img = new Image()
        img.src = url
        await img.decode()
        const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
        const c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(img.naturalWidth * k))
        c.height = Math.max(1, Math.round(img.naturalHeight * k))
        const ctx = c.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, c.width, c.height)
        // In a tall photo the face is near the top: start there, not in the middle
        Object.assign(view, { zoom: 1, x: 0, y: START_Y })
        smooth.value = null
        daylight = lightOf(c)
        photo.value = c
        retouching = retouch(c).then((result) => {
            if (photo.value !== c) return // another photo was chosen meanwhile
            smooth.value = result
            repaint()
        }).catch(() => { /* the photo stays as it is */ })
    } catch {
        message.value = t('events.frame.bad_photo')
    } finally {
        URL.revokeObjectURL(url)
    }
}
function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) openPhoto(file)
}
const onDrop = (e) => { const file = e.dataTransfer?.files?.[0]; if (file) openPhoto(file) }

// ---------- moving and zooming ----------

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const setZoom = (z) => { view.zoom = clamp(z, 1, MAX_ZOOM) }
/** Moves the photo by picture pixels. */
function moveBy(dx, dy) {
    const { hole } = overlay.value
    const p = placePhoto(photo.value, hole, view)
    if (p.w - hole.w > 1) view.x = clamp(view.x + (2 * dx) / (p.w - hole.w), -1, 1)
    if (p.h - hole.h > 1) view.y = clamp(view.y + (2 * dy) / (p.h - hole.h), -1, 1)
}

const fingers = new Map()
const dragging = ref(false)
const distance = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
function onDown(e) {
    if (!ready.value) return
    e.currentTarget.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    dragging.value = true
}
function onMove(e) {
    const last = fingers.get(e.pointerId)
    if (!last || !ready.value) return
    const before = fingers.size === 2 ? distance() : 0
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (before) setZoom(view.zoom * (distance() / before))
    const k = W / canvas.value.clientWidth / fingers.size
    moveBy((e.clientX - last.x) * k, (e.clientY - last.y) * k)
}
function onUp(e) {
    fingers.delete(e.pointerId)
    dragging.value = fingers.size > 0
}
function onWheel(e) {
    if (!ready.value) return
    e.preventDefault()
    setZoom(view.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))
}
function onKey(e) {
    if (!ready.value) return
    const step = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]
    if (step) moveBy(...step)
    else if (e.key === '+' || e.key === '=') setZoom(view.zoom * 1.1)
    else if (e.key === '-') setZoom(view.zoom / 1.1)
    else return
    e.preventDefault()
}

// ---------- saving ----------

const canShare = (() => {
    try {
        return matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] })
    } catch { return false }
})()
async function finished() {
    if (skin.value) await retouching
    paint()
    return imageFile(canvas.value, `PSS-${route.params.slug}.jpg`)
}
async function save() {
    try {
        downloadFile(await finished())
        saved.value = true
    } catch { message.value = t('events.frame.failed') }
}
async function share() {
    try {
        await navigator.share({ files: [await finished()] })
        saved.value = true
    } catch (e) {
        if (e?.name !== 'AbortError') await save()
    }
}

// ---------- small pictures of the frames ----------

const thumbs = reactive({})
let batch = 0
async function drawThumbs() {
    const mine = ++batch
    if (frames.value.length < 2) return
    for (const f of frames.value) {
        try {
            const { canvas: full } = await drawFrame(f, 'square', text.value)
            if (mine !== batch) return
            const c = document.createElement('canvas')
            c.width = 240
            c.height = Math.round((240 * full.height) / full.width)
            const ctx = c.getContext('2d')
            ctx.imageSmoothingQuality = 'high'
            ctx.fillStyle = '#b7c6d4'
            ctx.fillRect(0, 0, c.width, c.height)
            ctx.drawImage(full, 0, 0, c.width, c.height)
            thumbs[f] = c.toDataURL('image/jpeg', 0.85)
        } catch { /* the choice stays without a picture */ }
    }
}
watch(locale, drawThumbs)

onMounted(async () => {
    try {
        const data = await getEvent(route.params.slug)
        ev.value = data.event
        draft.value = !!data.draft
        frame.value = frames.value[0] || ''
    } catch (e) {
        problem.value = e.status === 404 ? 'events.detail.not_found_title' : 'events.list.error'
    } finally {
        loading.value = false
    }
    if (frames.value.length) {
        await loadFrame()
        drawThumbs()
    }
})
onBeforeUnmount(() => { run++; batch++; cancelAnimationFrame(waiting) })
</script>
