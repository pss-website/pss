<template>
    <fieldset>
        <legend class="text-sm font-black text-slate-900 mb-1">Ticket design</legend>
        <p class="text-sm text-slate-500 mb-4">The picture people save after they register. The preview uses this event's title, date and place, with a sample name and code.</p>
        <div class="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_17rem] gap-5 items-start">
            <div class="grid grid-cols-1 gap-2">
                <label v-for="s in TICKET_STYLES" :key="s.id"
                    class="cursor-pointer rounded-2xl border p-2.5 flex items-center gap-4 transition has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-primary/50"
                    :class="style === s.id ? 'border-primary bg-sky-50/60 ring-2 ring-primary/20' : 'border-slate-200 hover:bg-slate-50'">
                    <input v-model="style" type="radio" name="ticket-style" :value="s.id" class="sr-only" />
                    <span class="w-16 h-20 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-200/70">
                        <img v-if="previews[s.id]" :src="previews[s.id]" alt="" class="w-full h-full object-cover object-top" />
                    </span>
                    <span class="flex-1 min-w-0">
                        <span class="block font-bold text-slate-900">{{ s.name }}</span>
                        <span class="block text-xs text-slate-500 mt-0.5">{{ s.hint }}</span>
                    </span>
                    <Check v-if="style === s.id" class="w-5 h-5 mr-2 text-primary flex-shrink-0" stroke-width="3" />
                </label>
            </div>
            <figure class="md:sticky md:top-4">
                <img v-if="previews[style]" :src="previews[style]" :alt="`Preview of the ${chosen.name} ticket`" class="w-full max-w-[17rem] mx-auto rounded-2xl shadow-lg" />
                <p v-else class="rounded-2xl bg-slate-100 h-96 flex items-center justify-center text-center text-sm text-slate-500 px-6" role="status">
                    {{ failed ? 'The preview could not be drawn. You can still choose a design.' : 'Drawing the preview...' }}
                </p>
                <figcaption class="mt-2 text-center text-xs text-slate-400">Preview · {{ chosen.name }}</figcaption>
            </figure>
        </div>
    </fieldset>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Check } from 'lucide-vue-next'
import { dateRange } from '@/components/events/events'
import { TICKET_STYLES, drawTicket } from '@/components/events/ticket'

const props = defineProps({
    event: { type: Object, required: true }, // the event being edited
    lang: { type: String, default: 'en' },
})
const style = defineModel({ type: String, required: true })
const { t } = useI18n()

const chosen = computed(() => TICKET_STYLES.find((s) => s.id === style.value) || TICKET_STYLES[0])
const previews = reactive({}) // design id → small picture
const failed = ref(false)

const sample = computed(() => {
    const say = (key) => t(`events.register.${key}`, {}, { locale: props.lang })
    const e = props.event
    return {
        label: say('ticket'),
        title: e.title[props.lang] || e.title.en || 'Event title',
        date: e.startDate ? dateRange(e, props.lang) : '',
        place: e.location,
        name: props.lang === 'kh' ? 'សុខ ដារ៉ា' : 'Sok Dara',
        codeLabel: say('code'),
        hint: say('ticket_hint'),
    }
})

let run = 0
let timer
async function drawAll() {
    const mine = ++run
    failed.value = false
    // The chosen design first; the others follow one by one.
    for (const s of [...TICKET_STYLES].sort((a, b) => (b.id === style.value) - (a.id === style.value))) {
        try {
            const full = await drawTicket(s.id, 'K7Q2MX', sample.value)
            if (mine !== run) return
            const small = document.createElement('canvas')
            small.width = 540
            small.height = Math.round((full.height * 540) / full.width)
            const ctx = small.getContext('2d')
            ctx.imageSmoothingQuality = 'high'
            ctx.drawImage(full, 0, 0, small.width, small.height)
            previews[s.id] = small.toDataURL('image/jpeg', 0.88)
        } catch {
            if (mine !== run) return
            failed.value = true
        }
    }
}
watch(() => JSON.stringify(sample.value), (_, old) => {
    clearTimeout(timer)
    timer = setTimeout(drawAll, old ? 400 : 0)
}, { immediate: true })
onBeforeUnmount(() => { run++; clearTimeout(timer) })
</script>
