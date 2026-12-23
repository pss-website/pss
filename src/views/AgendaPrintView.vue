<template>
    <div class="agenda-print min-h-screen bg-slate-200/70 text-slate-900">
        <!-- Toolbar (not printed) -->
        <div class="no-print sticky top-0 z-20 bg-slate-900 text-white shadow-lg">
            <div class="max-w-[210mm] mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
                <router-link :to="{ name: 'event', params: { slug: route.params.slug } }" class="inline-flex items-center gap-1.5 text-sm font-bold text-white/80 hover:text-white">
                    <ArrowLeft class="w-4 h-4" /> {{ tl('events.pdf.back') }}
                </router-link>
                <div class="ml-auto flex items-center gap-2">
                    <span class="text-xs font-bold text-white/60">{{ tl('events.pdf.language') }}</span>
                    <div class="flex rounded-xl bg-white/10 p-1" role="group" :aria-label="tl('events.pdf.language')">
                        <button v-for="l in LANGS" :key="l.id" type="button" class="px-3 py-1 rounded-lg text-xs font-black transition"
                            :class="lang === l.id ? 'bg-white text-slate-900' : 'text-white/70 hover:text-white'" :aria-pressed="lang === l.id" @click="lang = l.id">{{ l.label }}</button>
                    </div>
                    <button type="button" :disabled="!ev" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F6A240] text-white text-sm font-black hover:brightness-105 disabled:opacity-50" @click="printNow">
                        <FileDown class="w-4 h-4" /> {{ tl('events.pdf.save') }}
                    </button>
                </div>
                <p class="basis-full text-xs text-white/60">{{ tl('events.pdf.hint') }}</p>
            </div>
        </div>

        <p v-if="loading" class="no-print py-24 text-center text-slate-500 font-bold">…</p>
        <p v-else-if="!ev" class="no-print py-24 text-center text-slate-600 font-bold">{{ t('events.detail.not_found_title') }}</p>

        <!-- The document -->
        <article v-else class="sheet mx-auto my-8 bg-white shadow-2xl" :lang="lang === 'kh' ? 'km' : lang">
            <!-- Letterhead -->
            <header class="flex items-center gap-4 pb-4">
                <img :src="logo" alt="" class="w-14 h-14 object-contain" />
                <div class="flex-1 min-w-0">
                    <p class="text-[15pt] font-black leading-tight text-slate-900">Promoting Skills for Success</p>
                    <p class="text-[9pt] font-semibold text-slate-500">A Gateway for Life · www.promotingskillsforsuccess.org</p>
                </div>
                <p class="text-[10pt] font-black uppercase tracking-[0.3em] text-[#00AEEF]">{{ tl('events.pdf.title') }}</p>
            </header>
            <div class="brand-bar h-[3px] rounded-full mb-6"></div>

            <!-- Event -->
            <h1 class="text-[22pt] font-black leading-tight text-slate-900">{{ text(ev.title) }}</h1>
            <p v-if="text(ev.summary)" class="mt-2 text-[10.5pt] leading-relaxed text-slate-600">{{ text(ev.summary) }}</p>

            <dl class="facts mt-5 grid gap-px rounded-lg overflow-hidden border border-slate-200 bg-slate-200 text-[9.5pt]"
                :class="ev.location ? 'grid-cols-3' : 'grid-cols-2'">
                <div class="bg-slate-50 px-4 py-2.5">
                    <dt class="text-[7.5pt] font-black uppercase tracking-widest text-slate-400">{{ tl('events.pdf.date') }}</dt>
                    <dd class="font-bold first-letter:uppercase">{{ dateRange(ev, lang) }}</dd>
                </div>
                <div class="bg-slate-50 px-4 py-2.5">
                    <dt class="text-[7.5pt] font-black uppercase tracking-widest text-slate-400">{{ tl('events.pdf.time') }}</dt>
                    <dd class="font-bold tabular-nums">{{ timeRange(ev) || tl('events.detail.time_tbc') }}</dd>
                </div>
                <div v-if="ev.location" class="bg-slate-50 px-4 py-2.5">
                    <dt class="text-[7.5pt] font-black uppercase tracking-widest text-slate-400">{{ tl('events.pdf.venue') }}</dt>
                    <dd class="font-bold">{{ ev.location }}</dd>
                </div>
            </dl>

            <!-- Days -->
            <section v-for="d in days" :key="d.n" class="day mt-7" :aria-label="`${tl('events.detail.day')} ${d.n}`">
                <!-- The day band is part of the table header: it stays with the first sessions and repeats on the next page. -->
                <table class="w-full text-[9.5pt] border-collapse">
                    <thead>
                        <tr>
                            <th colspan="3" class="p-0 pb-2 text-left font-normal">
                                <h2 class="day-head flex items-baseline gap-3 rounded-md bg-slate-900 text-white px-4 py-2">
                                    <span v-if="days.length > 1 || totalDays > 1" class="text-[8pt] font-black uppercase tracking-[0.2em] text-[#F6A240]">{{ tl('events.detail.day') }} {{ d.n }}</span>
                                    <span class="text-[11pt] font-bold first-letter:uppercase">{{ longDay(d.date) }}</span>
                                </h2>
                            </th>
                        </tr>
                        <tr class="text-left text-[7.5pt] font-black uppercase tracking-widest text-slate-500 border-b-2 border-slate-300">
                            <th class="py-2 pr-3 w-[23mm]">{{ tl('events.pdf.time') }}</th>
                            <th class="py-2 pr-3">{{ tl('events.pdf.session') }}</th>
                            <th class="py-2 w-[40mm]">{{ tl('events.pdf.who') }}</th>
                        </tr>
                    </thead>
                    <tbody v-for="(g, gi) in d.periods" :key="gi">
                        <tr v-if="g.period && d.periods.length > 1" class="period">
                            <td colspan="3" class="pt-3 pb-1 text-[7.5pt] font-black uppercase tracking-[0.2em]" :class="PERIOD_TONE[g.period]">
                                {{ tl(`events.detail.${g.period}`) }}
                            </td>
                        </tr>
                        <tr v-for="(a, i) in g.items" :key="i" class="row align-top border-b border-slate-200" :class="a.kind === 'break' && 'brk'">
                            <td class="py-2.5 pr-3 font-bold tabular-nums whitespace-nowrap" :class="a.kind === 'break' ? 'text-slate-500' : 'text-slate-900'">
                                {{ a.time }}<template v-if="a.end"> – {{ a.end }}</template>
                            </td>
                            <template v-if="a.kind === 'break'">
                                <td colspan="2" class="py-2.5 italic text-slate-500">{{ text(a.title) }}</td>
                            </template>
                            <template v-else>
                                <td class="py-2.5 pr-3">
                                    <p class="font-bold text-[10.5pt] leading-snug text-slate-900">{{ text(a.title) }}</p>
                                    <p v-if="text(a.details)" class="mt-1 leading-relaxed text-slate-600">{{ text(a.details) }}</p>
                                    <div v-if="objectivesOf(a, lang).length" class="mt-2">
                                        <p class="text-[7.5pt] font-black uppercase tracking-widest text-[#0090c7]">{{ tl('events.detail.objectives') }}</p>
                                        <ul class="mt-1 space-y-0.5">
                                            <li v-for="(o, oi) in objectivesOf(a, lang)" :key="oi" class="flex gap-2 leading-snug text-slate-700">
                                                <span class="mt-[0.45em] w-1.5 h-1.5 rounded-full bg-[#00AEEF] flex-shrink-0"></span>{{ o }}
                                            </li>
                                        </ul>
                                    </div>
                                </td>
                                <td class="py-2.5 text-slate-600 leading-snug">
                                    <p v-if="a.speaker" class="font-semibold text-slate-800">{{ a.speaker }}</p>
                                    <p v-if="a.place">{{ a.place }}</p>
                                </td>
                            </template>
                        </tr>
                    </tbody>
                </table>
            </section>

            <p v-if="!days.length" class="mt-8 text-slate-500">—</p>

            <!-- Footer -->
            <footer class="doc-footer mt-10">
                <div class="brand-bar h-[2px] rounded-full mb-4"></div>
                <div class="flex items-stretch gap-5">
                    <!-- Event online -->
                    <div class="flex-1 min-w-0 flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                        <img v-if="qr" :src="qr" alt="" class="w-[20mm] h-[20mm] flex-shrink-0 rounded-md bg-white p-1 border border-slate-200" />
                        <div class="min-w-0">
                            <p class="text-[7.5pt] font-black uppercase tracking-[0.18em] text-[#00AEEF]">{{ tl('events.pdf.online_title') }}</p>
                            <p class="mt-1 text-[9pt] font-semibold text-slate-700 leading-snug">{{ tl('events.pdf.online_text') }}</p>
                            <p class="mt-1 text-[8pt] text-slate-500 break-all leading-snug">{{ shortUrl }}</p>
                        </div>
                    </div>
                    <!-- Contact -->
                    <div class="w-[62mm] flex-shrink-0 flex flex-col justify-center">
                        <div class="flex items-center gap-2 mb-2">
                            <img :src="logo" alt="" class="w-6 h-6 object-contain" />
                            <p class="text-[9pt] font-black text-slate-900 leading-tight">Promoting Skills for Success</p>
                        </div>
                        <ul class="space-y-1 text-[8pt] text-slate-600">
                            <li class="flex items-center gap-2"><Mail class="w-3 h-3 text-[#00AEEF] flex-shrink-0" />info@promotingskillsforsuccess.org</li>
                            <li class="flex items-center gap-2"><Globe class="w-3 h-3 text-[#00AEEF] flex-shrink-0" />www.promotingskillsforsuccess.org</li>
                            <li class="flex items-center gap-2"><FacebookIcon class="w-3 h-3 text-[#00AEEF] flex-shrink-0" />facebook.com/pss.cam</li>
                        </ul>
                    </div>
                </div>
            </footer>
        </article>
    </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import QRCode from 'qrcode'
import { ArrowLeft, FileDown, Globe, Mail } from 'lucide-vue-next'
import FacebookIcon from '@/components/common/FacebookIcon.vue'
import { getEvent } from '@/services/eventsApi'
import { agendaPeriods, dateRange, dayCount, dayDate, objectivesOf, timeRange } from '@/components/events/events'
import logo from '@/assets/images/pss_logo.png'

const route = useRoute()
const { t, locale } = useI18n()

const LANGS = [{ id: 'en', label: 'EN' }, { id: 'kh', label: 'ខ្មែរ' }, { id: 'fr', label: 'FR' }]
const DATE_LOCALES = { en: 'en-GB', kh: 'km-KH', fr: 'fr-FR' }
const PERIOD_TONE = { morning: 'text-amber-600', afternoon: 'text-orange-600', evening: 'text-indigo-600' }

// The document has its own language switch, so a PDF can be made in any language.
const lang = ref(['en', 'kh', 'fr'].includes(locale.value) ? locale.value : 'en')
const tl = (key) => t(key, {}, { locale: lang.value })
const text = (field) => (field ? field[lang.value] || field.en || '' : '')

const ev = ref(null)
const loading = ref(true)
const pageUrl = computed(() => `${window.location.origin}${import.meta.env.BASE_URL}events/${route.params.slug}`.replace(/([^:])\/\//g, '$1/'))

const shortUrl = computed(() => pageUrl.value.replace(/^https?:\/\//, ''))
const qr = ref('')
watch(pageUrl, async (url) => {
    try { qr.value = await QRCode.toDataURL(url, { width: 240, margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0f172a', light: '#ffffff' } }) } catch { qr.value = '' }
}, { immediate: true })

const totalDays = computed(() => (ev.value ? dayCount(ev.value) : 1))
const days = computed(() => {
    if (!ev.value) return []
    const items = (ev.value.agenda || []).map((a) => ({ ...a, day: Math.min(a.day || 1, totalDays.value), kind: a.kind || 'session' }))
    return [...new Set(items.map((a) => a.day))].sort((a, b) => a - b).map((n) => ({
        n,
        date: dayDate(ev.value.startDate, n),
        periods: agendaPeriods(items.filter((a) => a.day === n)),
    }))
})
const longDay = (ymd) => new Date(`${ymd}T00:00:00`).toLocaleDateString(DATE_LOCALES[lang.value], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

// The PDF is named after the page title: "Agenda - <event>".
watch([ev, lang], () => {
    if (ev.value) document.title = `${tl('events.pdf.title')} - ${text(ev.value.title)}`
})

async function printNow() {
    await nextTick()
    try { await document.fonts?.ready } catch { /* old browsers */ }
    window.print()
}

const oldTitle = document.title
onMounted(async () => {
    try {
        ev.value = (await getEvent(route.params.slug)).event
    } catch {
        ev.value = null
    } finally {
        loading.value = false
    }
    if (ev.value && route.query.print) setTimeout(printNow, 400)
})
onBeforeUnmount(() => { document.title = oldTitle })
</script>

<style scoped>
.sheet {
    width: 210mm;
    min-height: 297mm;
    padding: 16mm 15mm 14mm;
}
.brand-bar {
    background: linear-gradient(90deg, #00aeef 0%, #00aeef 55%, #f6a240 55%, #f6a240 100%);
}
.brk td {
    background: #f8fafc;
}
/* Letter spacing splits Khmer letters apart: none in Khmer. */
.sheet:lang(km) [class*='tracking-'] {
    letter-spacing: 0 !important;
}
@media screen and (max-width: 820px) {
    .sheet {
        width: 100%;
        min-height: 0;
        margin: 0;
        padding: 8mm 6mm;
    }
}
</style>

<style>
/* A named page, so other printable pages (e.g. the landscape attendance sheet) keep their own size. */
@page agenda {
    size: A4 portrait;
    margin: 14mm 14mm 16mm;
    @bottom-right {
        content: counter(page) ' / ' counter(pages);
        font-size: 8pt;
        color: #94a3b8;
    }
}
@media print {
    html, body {
        background: #fff !important;
    }
    /* the site wrapper is a screen tall: without this the PDF gets an empty last page */
    body:has(.agenda-print) .min-h-screen {
        min-height: 0 !important;
    }
    /* everything prints on this page size, so no stray default-size page is added */
    body:has(.agenda-print) {
        page: agenda;
    }
    .no-print {
        display: none !important;
    }
    .agenda-print {
        background: #fff !important;
        min-height: 0 !important;
    }
    .agenda-print .sheet {
        page: agenda;
        width: auto;
        min-height: 0;
        margin: 0;
        padding: 0;
        box-shadow: none;
    }
    .agenda-print * {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }
    .agenda-print .row,
    .agenda-print .facts,
    .agenda-print .doc-footer {
        break-inside: avoid;
    }
    .agenda-print tr.period {
        break-after: avoid;
        page-break-after: avoid;
    }
    .agenda-print thead {
        display: table-header-group;
    }
}
</style>
