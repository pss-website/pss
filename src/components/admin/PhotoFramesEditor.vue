<template>
    <div>
        <h3 class="text-xl font-black text-slate-900">Photo frames</h3>
        <p class="text-sm text-slate-500 mt-1 max-w-2xl">Visitors put their own photo in a frame of this event, then post it on Facebook, Telegram or Instagram. Choose one or more frames. Without a frame, the event page shows nothing about it.</p>

        <div class="mt-4 rounded-2xl bg-slate-50 border border-slate-100 px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span class="font-bold text-slate-900" role="status">{{ frames.length === 1 ? '1 frame chosen' : `${frames.length} frames chosen` }}</span>
            <template v-if="event.slug && event.id && frames.length">
                <a :href="link" target="_blank" rel="noopener" class="font-bold text-primary-dark hover:underline inline-flex items-center gap-1.5"><ExternalLink class="w-4 h-4" /> Open the saved page</a>
                <button type="button" class="font-bold text-primary-dark hover:underline inline-flex items-center gap-1.5" @click="copy"><component :is="copied ? Check : Copy" class="w-4 h-4" /> {{ copied ? 'Copied' : 'Copy link to share' }}</button>
            </template>
            <span v-else-if="frames.length" class="text-slate-500">Save the event to get the link.</span>
        </div>

        <section class="mt-7" aria-labelledby="own-frames">
            <h4 id="own-frames" class="text-sm font-black text-slate-900">Your own frames</h4>
            <p class="text-sm text-slate-500 mt-1 mb-3">A PNG picture with a see-through middle, for example from Canva. Best size: 1080 × 1080 px (square), or 1080 × 1350 px (portrait).</p>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                <div v-for="f in own" :key="f" class="relative rounded-2xl border border-primary ring-2 ring-primary/20 bg-sky-50/60 p-2">
                    <span class="block aspect-square rounded-xl overflow-hidden bg-slate-300"><img :src="imageUrl(f)" alt="Your frame" class="w-full h-full object-contain" /></span>
                    <button type="button" class="mt-2 w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-sm font-bold text-red-600 hover:bg-red-50" @click="frames = frames.filter((x) => x !== f)"><Trash2 class="w-4 h-4" /> Remove</button>
                </div>
                <label class="aspect-square rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-2 text-sm font-bold text-slate-500 cursor-pointer hover:border-primary hover:text-primary hover:bg-sky-50/50 transition has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-primary/50"
                    :class="busy && 'opacity-60 pointer-events-none'">
                    <input type="file" accept="image/png,image/webp" class="sr-only" :disabled="busy" @change="onFile" />
                    <Upload class="w-5 h-5" /> {{ busy ? 'Uploading...' : 'Add your frame' }}
                </label>
            </div>
            <p v-if="error" class="mt-2 text-sm text-red-600" role="alert">{{ error }}</p>
        </section>

        <section v-for="g in GROUPS" :key="g.name" class="mt-8" :aria-label="g.name">
            <h4 class="text-sm font-black text-slate-900 mb-3">{{ g.name }}</h4>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                <label v-for="f in FRAMES.filter((x) => x.group === g.id)" :key="f.id"
                    class="relative cursor-pointer rounded-2xl border p-2 transition has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-primary/50"
                    :class="frames.includes(f.id) ? 'border-primary bg-sky-50/60 ring-2 ring-primary/20' : 'border-slate-200 hover:bg-slate-50'">
                    <input v-model="frames" type="checkbox" name="photo-frame" :value="f.id" class="sr-only" />
                    <span class="block aspect-square rounded-xl overflow-hidden bg-slate-100"><img v-if="previews[f.id]" :src="previews[f.id]" alt="" class="w-full h-full object-cover" /></span>
                    <span class="block mt-2 px-1 pb-0.5 text-sm font-bold text-slate-900">{{ f.name }}</span>
                    <span v-if="frames.includes(f.id)" class="absolute top-3.5 right-3.5 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center shadow"><Check class="w-4 h-4" stroke-width="3" /></span>
                </label>
            </div>
        </section>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Check, Copy, ExternalLink, Trash2, Upload } from 'lucide-vue-next'
import { dateRange } from '@/components/events/events'
import { FRAMES, drawFrame, isOwnFrame } from '@/components/events/frames'
import { imageUrl } from '@/services/eventsApi'

const props = defineProps({
    event: { type: Object, required: true }, // the event being edited
    lang: { type: String, default: 'en' },
    upload: { type: Function, required: true }, // (file) => address of the saved picture
})
const frames = defineModel({ type: Array, required: true })
const { t } = useI18n()
const router = useRouter()

const GROUPS = [{ id: undefined, name: 'Events and celebrations' }, { id: 'tech', name: 'Technology' }, { id: 'nature', name: 'Nature and seasons' }]
const own = computed(() => frames.value.filter(isOwnFrame))
const link = computed(() => new URL(router.resolve(`/events/${props.event.slug}/frame`).href, location.origin).href)

const copied = ref(false)
async function copy() {
    try {
        await navigator.clipboard.writeText(link.value)
        copied.value = true
        setTimeout(() => (copied.value = false), 2000)
    } catch { /* clipboard blocked */ }
}

// ---------- own frames ----------

const busy = ref(false)
const error = ref('')

/** Returns what is wrong with a frame picture, or ''. */
async function checkFrame(file) {
    if (!['image/png', 'image/webp'].includes(file.type)) return 'Choose a PNG picture with a see-through middle. JPG pictures cannot be see-through.'
    const url = URL.createObjectURL(file)
    try {
        const img = new Image()
        img.src = url
        await img.decode()
        if (img.naturalWidth < 600 || img.naturalHeight < 600) return `This picture is too small (${img.naturalWidth} × ${img.naturalHeight} px). Use at least 1080 × 1080 px.`
        const shape = img.naturalHeight / img.naturalWidth
        if (shape < 0.5 || shape > 2) return 'This picture is too long. Use a square, portrait or story size.'
        const c = document.createElement('canvas')
        c.width = c.height = 100
        const ctx = c.getContext('2d')
        ctx.drawImage(img, 0, 0, 100, 100)
        const { data } = ctx.getImageData(0, 0, 100, 100)
        let clear = 0
        for (let i = 3; i < data.length; i += 4) if (data[i] < 40) clear++
        if (clear < 1500) return 'This picture has no see-through part, so the photo would be hidden. In Canva, download it as PNG with "Transparent background".'
        return ''
    } catch {
        return 'This picture could not be opened.'
    } finally {
        URL.revokeObjectURL(url)
    }
}
async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    busy.value = true
    try {
        error.value = await checkFrame(file)
        if (!error.value) frames.value = [...frames.value, await props.upload(file)]
    } catch (err) {
        error.value = err.message
    } finally {
        busy.value = false
    }
}

// ---------- previews ----------

const previews = reactive({})
const sample = computed(() => {
    const e = props.event
    return {
        phrase: t(`events.frame.${e.past ? 'was_there' : 'joining'}`, {}, { locale: props.lang }),
        title: e.title[props.lang] || e.title.en || 'Event title',
        date: e.startDate ? dateRange(e, props.lang) : '',
        place: e.location,
    }
})

/** A simple person, to show where the photo goes. */
function person(ctx, w, h, y) {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#dbe5ee')
    g.addColorStop(1, '#b4c4d3')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#8fa3b6'
    ctx.beginPath()
    ctx.arc(w / 2, y, w * 0.12, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(w / 2, y + w * 0.36, w * 0.26, w * 0.2, 0, 0, Math.PI * 2)
    ctx.fill()
}

let run = 0
let timer
async function drawAll() {
    const mine = ++run
    for (const f of FRAMES) {
        try {
            const { canvas, hole } = await drawFrame(f.id, 'square', sample.value)
            if (mine !== run) return
            const c = document.createElement('canvas')
            c.width = c.height = 400
            const ctx = c.getContext('2d')
            ctx.imageSmoothingQuality = 'high'
            person(ctx, 400, 400, (hole.y + hole.h * 0.42) * (400 / canvas.width))
            ctx.drawImage(canvas, 0, 0, 400, 400)
            previews[f.id] = c.toDataURL('image/jpeg', 0.88)
        } catch { if (mine !== run) return }
    }
}
watch(() => JSON.stringify(sample.value), (_, old) => {
    clearTimeout(timer)
    timer = setTimeout(drawAll, old ? 400 : 0)
}, { immediate: true })
onBeforeUnmount(() => { run++; clearTimeout(timer) })
</script>
