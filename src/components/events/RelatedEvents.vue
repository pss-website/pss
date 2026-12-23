<template>
    <section v-if="items.length" class="bg-slate-50 border-t border-slate-100" aria-labelledby="related-title">
        <div class="px-6 py-14 md:py-20 max-w-7xl mx-auto">
            <div class="mb-8 flex items-end justify-between gap-4">
                <div>
                    <h2 id="related-title" class="text-2xl md:text-3xl font-black text-slate-900">{{ t('events.detail.related_title') }}</h2>
                    <p class="mt-2 text-slate-500">{{ t('events.detail.related_subtitle') }}</p>
                </div>
                <router-link to="/events"
                    class="hidden sm:inline-flex flex-shrink-0 items-center gap-1.5 text-sm font-bold text-[#00AEEF] hover:gap-2.5 transition-all">
                    {{ t('events.detail.related_all') }} <ArrowRight class="w-4 h-4" />
                </router-link>
            </div>

            <ul class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
                <li v-for="ev in items" :key="ev.id">
                    <article class="group relative h-full flex sm:flex-col rounded-2xl sm:rounded-3xl bg-white border border-slate-200/70 overflow-hidden shadow-card hover:shadow-card-hover hover:-translate-y-1 transition duration-300">
                        <div class="relative w-28 sm:w-auto flex-shrink-0 sm:aspect-[16/9] bg-slate-100 overflow-hidden">
                            <img v-if="ev.cover" :src="imageUrl(ev.cover)" alt="" loading="lazy"
                                class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-700"
                                :class="ev.past && 'grayscale-[60%] group-hover:grayscale-0'" />
                            <div v-else class="absolute inset-0 bg-gradient-to-br from-orange-100 via-orange-50 to-sky-100"></div>
                            <div class="hidden sm:block absolute top-3 left-3 w-14 rounded-xl bg-white text-center overflow-hidden shadow-float">
                                <p class="bg-[#F6A240] text-white text-[10px] font-black uppercase tracking-widest py-0.5">{{ tileOf(ev).month }}</p>
                                <p class="text-xl font-black text-slate-900 leading-none pt-1.5 pb-1.5">{{ tileOf(ev).day }}</p>
                            </div>
                            <span class="hidden sm:inline-flex absolute top-3 right-3 px-2.5 py-1 rounded-full border text-[11px] font-bold shadow-sm" :class="badgeOf(ev).cls">{{ badgeOf(ev).label }}</span>
                        </div>

                        <div class="min-w-0 flex-1 flex flex-col p-4 sm:p-5">
                            <span v-if="categoryOf(ev)" class="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider" :class="colorOf(categoryOf(ev)).text">
                                <span class="w-1.5 h-1.5 rounded-full" :class="colorOf(categoryOf(ev)).dot"></span>{{ pick(categoryOf(ev).name, locale) }}
                            </span>
                            <h3 class="mt-1 sm:mt-1.5 text-base sm:text-lg font-black text-slate-900 leading-snug line-clamp-2 group-hover:text-[#00AEEF] transition">
                                <router-link :to="`/events/${ev.slug}`" class="after:absolute after:inset-0 focus:outline-none">{{ titleOf(ev) }}</router-link>
                            </h3>
                            <div class="mt-auto pt-2 sm:pt-4 space-y-1 sm:space-y-1.5 text-[13px] sm:text-sm text-slate-500">
                                <p class="flex items-center gap-2 first-letter:uppercase"><CalendarDays class="w-4 h-4 text-slate-400 flex-shrink-0" /><span class="truncate">{{ dateRange(ev, locale) }}</span></p>
                                <p v-if="ev.location" class="flex items-center gap-2"><MapPin class="w-4 h-4 text-slate-400 flex-shrink-0" /><span class="truncate">{{ ev.location }}</span></p>
                            </div>
                        </div>
                    </article>
                </li>
            </ul>

            <router-link to="/events"
                class="sm:hidden mt-6 w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl border-2 border-slate-200 font-bold text-slate-700 hover:border-[#00AEEF] hover:text-[#00AEEF] transition">
                {{ t('events.detail.related_all') }} <ArrowRight class="w-4 h-4" />
            </router-link>
        </div>
    </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowRight, CalendarDays, MapPin } from 'lucide-vue-next'
import { colorOf, dateRange, dateTile, pick, regBadge } from '@/components/events/events'
import { getEvents, imageUrl } from '@/services/eventsApi'

const props = defineProps({ event: { type: Object, required: true } })
const { t, locale } = useI18n()

const all = ref([])
const categories = ref([])

// Up to 3 other events: upcoming before past, same category first, then the nearest date.
const items = computed(() => {
    const cur = props.event
    const day = (ymd) => new Date(`${ymd}T00:00:00`).getTime()
    const score = (e) => (e.past ? 2 : 0) + (e.categoryId && e.categoryId === cur.categoryId ? 0 : 1)
    return all.value
        .filter((e) => e.slug !== cur.slug)
        .sort((a, b) => score(a) - score(b) || Math.abs(day(a.startDate) - day(cur.startDate)) - Math.abs(day(b.startDate) - day(cur.startDate)))
        .slice(0, 3)
})

const categoryOf = (ev) => categories.value.find((c) => c.id === ev.categoryId) || null
const titleOf = (ev) => pick(ev.title, ev.title?.[locale.value] ? locale.value : 'en')
const badgeOf = (ev) => regBadge(ev.past ? { state: 'past' } : ev.registration, t)
const tileOf = (ev) => dateTile(ev.startDate, locale.value)

onMounted(async () => {
    try {
        const data = await getEvents()
        all.value = data.events || []
        categories.value = data.categories || []
    } catch { /* section simply stays hidden */ }
})
</script>
