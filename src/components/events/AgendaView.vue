<template>
    <section aria-labelledby="agenda-title">
        <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 mb-6">
            <h2 id="agenda-title" class="text-2xl md:text-3xl font-black text-slate-900 flex items-center gap-3">
                <ListChecks class="w-7 h-7 text-[#00AEEF]" /> {{ t('events.detail.agenda') }}
            </h2>
            <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
                <p class="text-sm font-bold text-slate-400">
                    <template v-if="days.length > 1">{{ days.length }} {{ t('events.detail.days') }} · </template>{{ sessionCount }} {{ t('events.detail.sessions') }}
                </p>
                <router-link :to="{ name: 'event-agenda', params: { slug: event.slug }, query: { print: '1' } }" target="_blank"
                    class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:border-[#00AEEF] hover:text-[#00AEEF] transition">
                    <FileDown class="w-4 h-4" /> {{ t('events.detail.download_pdf') }}
                </router-link>
            </div>
        </div>

        <!-- Day tabs -->
        <div v-if="days.length > 1" class="-mx-1 px-1 mb-8 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" :aria-label="t('events.detail.agenda')">
            <button v-for="d in days" :id="`agenda-tab-${d.n}`" :key="d.n" type="button" role="tab" :aria-selected="day === d.n" :aria-controls="`agenda-day-${d.n}`"
                :tabindex="day === d.n ? 0 : -1"
                class="flex-shrink-0 text-left rounded-2xl border px-5 py-3 transition min-w-[8.5rem]"
                :class="day === d.n ? 'bg-slate-900 border-slate-900 text-white shadow-lg shadow-slate-300/50' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'"
                @click="day = d.n" @keydown="onTabKey">
                <span class="block text-xs font-black uppercase tracking-widest" :class="day === d.n ? 'text-[#F6A240]' : 'text-[#00AEEF]'">{{ t('events.detail.day') }} {{ d.n }}</span>
                <span class="block font-bold mt-0.5 first-letter:uppercase">{{ dayLabel(d.date, locale) }}</span>
            </button>
        </div>
        <p v-else-if="totalDays > 1" class="mb-6 inline-flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-1.5 text-sm font-bold text-sky-800">
            {{ t('events.detail.day') }} {{ current.n }} · <span class="first-letter:uppercase">{{ dayLabel(current.date, locale) }}</span>
        </p>

        <div :id="`agenda-day-${current.n}`" :role="days.length > 1 ? 'tabpanel' : undefined" :aria-labelledby="days.length > 1 ? `agenda-tab-${current.n}` : undefined" class="space-y-8">
            <div v-for="(g, gi) in periods" :key="gi">
                <!-- Part of the day -->
                <div v-if="g.period" class="flex items-center gap-3 mb-4">
                    <span class="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" :class="PERIOD[g.period].tone">
                        <component :is="PERIOD[g.period].icon" class="w-[18px] h-[18px]" />
                    </span>
                    <h3 class="text-sm font-black uppercase tracking-widest text-slate-900">{{ t(`events.detail.${g.period}`) }}</h3>
                    <span v-if="g.from" class="text-sm font-bold text-slate-400 tabular-nums">{{ g.from }}<template v-if="g.to && g.to !== g.from"> – {{ g.to }}</template></span>
                    <span class="flex-1 h-px bg-slate-200" aria-hidden="true"></span>
                </div>

                <ol>
                    <li v-for="(a, i) in g.items" :key="i" class="relative grid grid-cols-[4rem_1fr] sm:grid-cols-[5.5rem_1fr] gap-3 sm:gap-5"
                        :class="i < g.items.length - 1 && (a.kind === 'break' ? 'pb-3' : 'pb-4')">
                        <div class="text-right" :class="a.kind === 'break' ? 'pt-2.5' : 'pt-4'">
                            <p class="font-black tabular-nums" :class="a.kind === 'break' ? 'text-sm text-slate-400' : 'text-slate-900'">{{ a.time }}</p>
                            <p v-if="a.end && a.kind !== 'break'" class="text-xs font-bold text-slate-400 tabular-nums">{{ a.end }}</p>
                        </div>
                        <div class="relative pl-6 sm:pl-7">
                            <span class="absolute left-0 w-px bg-slate-200" :class="[i === 0 ? 'top-4' : 'top-0', i === g.items.length - 1 ? 'h-6' : 'bottom-0']" aria-hidden="true"></span>
                            <!-- Break: a quiet row -->
                            <template v-if="a.kind === 'break'">
                                <span class="absolute -left-[11px] top-2 w-[23px] h-[23px] rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400" aria-hidden="true">
                                    <Coffee class="w-3 h-3" />
                                </span>
                                <div class="rounded-xl border border-dashed border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-500 flex flex-wrap items-center gap-x-3">
                                    <span>{{ pick(a.title, locale) }}</span>
                                    <span v-if="a.end" class="text-xs text-slate-400 tabular-nums">{{ a.time }} – {{ a.end }}</span>
                                </div>
                            </template>
                            <!-- Session -->
                            <template v-else>
                                <span class="absolute -left-[7px] top-5 w-[15px] h-[15px] rounded-full border-[3px] border-white shadow ring-1"
                                    :class="g.period ? PERIOD[g.period].dot : 'bg-[#00AEEF] ring-sky-200'" aria-hidden="true"></span>
                                <div class="rounded-2xl bg-slate-50 hover:bg-sky-50/60 transition border border-slate-100 px-5 py-4">
                                    <p class="font-bold text-slate-900 text-lg leading-snug">{{ pick(a.title, locale) }}</p>
                                    <p v-if="pick(a.details, locale)" class="mt-1 text-slate-600 leading-relaxed">{{ pick(a.details, locale) }}</p>
                                    <div v-if="objectivesOf(a, locale).length" class="mt-3 rounded-xl bg-white border border-slate-100 px-4 py-3">
                                        <p class="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-[#00AEEF] mb-2">
                                            <Target class="w-3.5 h-3.5" /> {{ t('events.detail.objectives') }}
                                        </p>
                                        <ul class="space-y-1.5">
                                            <li v-for="(o, oi) in objectivesOf(a, locale)" :key="oi" class="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                                                <CheckCircle2 class="w-4 h-4 mt-0.5 text-emerald-500 flex-shrink-0" />{{ o }}
                                            </li>
                                        </ul>
                                    </div>
                                    <p v-if="a.speaker || a.place" class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                                        <span v-if="a.speaker" class="inline-flex items-center gap-1.5"><UserRound class="w-3.5 h-3.5" />{{ a.speaker }}</span>
                                        <span v-if="a.place" class="inline-flex items-center gap-1.5"><MapPin class="w-3.5 h-3.5" />{{ a.place }}</span>
                                    </p>
                                </div>
                            </template>
                        </div>
                    </li>
                </ol>
            </div>
        </div>
    </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { CheckCircle2, Coffee, FileDown, ListChecks, MapPin, Moon, Sun, Sunrise, Target, UserRound } from 'lucide-vue-next'
import { agendaPeriods, dayCount, dayDate, dayLabel, objectivesOf, pick, todayYmd } from './events'

const props = defineProps({
    event: { type: Object, required: true },
})
const { t, locale } = useI18n()

const PERIOD = {
    morning: { icon: Sunrise, tone: 'bg-amber-50 text-amber-500', dot: 'bg-amber-400 ring-amber-200' },
    afternoon: { icon: Sun, tone: 'bg-orange-50 text-[#F6A240]', dot: 'bg-[#F6A240] ring-orange-200' },
    evening: { icon: Moon, tone: 'bg-indigo-50 text-indigo-500', dot: 'bg-indigo-500 ring-indigo-200' },
}

const totalDays = computed(() => dayCount(props.event))
const items = computed(() => (props.event.agenda || []).map((a) => ({ ...a, day: Math.min(a.day || 1, totalDays.value), kind: a.kind || 'session' })))
const sessionCount = computed(() => items.value.filter((a) => a.kind !== 'break').length)

// Only days that have something on the agenda get a tab.
const days = computed(() =>
    [...new Set(items.value.map((a) => a.day))].sort((a, b) => a - b).map((n) => ({ n, date: dayDate(props.event.startDate, n) })),
)
// Start on today's day while the event is on, otherwise on the first day.
const day = ref(days.value.find((d) => d.date === todayYmd())?.n ?? days.value[0]?.n ?? 1)
const current = computed(() => days.value.find((d) => d.n === day.value) || days.value[0] || { n: 1, date: props.event.startDate })
const periods = computed(() => agendaPeriods(items.value.filter((a) => a.day === current.value.n)))

function onTabKey(e) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const list = days.value
    const i = list.findIndex((d) => d.n === day.value)
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length
    day.value = list[next].n
    document.getElementById(`agenda-tab-${day.value}`)?.focus()
}
</script>
