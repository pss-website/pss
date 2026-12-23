<template>
    <NotFound v-if="off" />
    <div v-else class="bg-white text-slate-800 font-sans selection:bg-sky-100 selection:text-sky-900 overflow-x-clip">
        <PreviewBanner v-if="preview && !enabled" admin-route="admin-events" />

        <!-- ============ Hero ============ -->
        <section class="relative isolate overflow-hidden bg-gradient-to-b from-orange-50/80 via-sky-50/40 to-white">
            <div class="absolute inset-0 -z-10 opacity-60 [background-image:radial-gradient(#fed7aa_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden="true"></div>
            <div class="absolute -top-40 -right-32 -z-10 w-[34rem] h-[34rem] rounded-full bg-orange-100/70 blur-3xl" aria-hidden="true"></div>
            <div class="absolute top-24 -left-40 -z-10 w-96 h-96 rounded-full bg-sky-100/60 blur-3xl" aria-hidden="true"></div>

            <div class="px-6 pt-28 md:pt-36 pb-12 md:pb-16 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-8 lg:gap-16 items-end">
                <div class="animate-fade-in-up">
                    <span class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-orange-100 shadow-sm text-[#F6A240] font-bold uppercase tracking-[0.25em] text-[10px] md:text-xs mb-5">
                        <CalendarDays class="w-3.5 h-3.5" /> {{ t('events.hero.badge') }}
                    </span>
                    <h1 class="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold leading-[1.1] tracking-tight pb-1 bg-gradient-to-r from-slate-900 via-slate-900 to-[#F6A240] bg-clip-text text-transparent">
                        {{ t('events.hero.title') }}
                    </h1>
                    <p class="mt-5 text-base md:text-lg text-slate-600 leading-relaxed max-w-2xl">{{ t('events.hero.subtitle') }}</p>
                </div>

                <dl v-if="!loading && !error && events.length" class="grid grid-cols-2 gap-3 w-full lg:w-auto">
                    <div class="bg-white/80 backdrop-blur rounded-2xl border border-slate-100 shadow-sm px-5 py-4 lg:min-w-[8rem]">
                        <dd class="text-3xl font-black leading-none text-[#F6A240]">{{ upcoming.length }}</dd>
                        <dt class="mt-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">{{ t('events.hero.upcoming') }}</dt>
                    </div>
                    <div class="bg-white/80 backdrop-blur rounded-2xl border border-slate-100 shadow-sm px-5 py-4 lg:min-w-[8rem]">
                        <dd class="text-3xl font-black leading-none text-slate-900">{{ past.length }}</dd>
                        <dt class="mt-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">{{ t('events.hero.past') }}</dt>
                    </div>
                </dl>
            </div>
        </section>

        <main class="px-6 pb-20 md:pb-28 max-w-7xl mx-auto">
            <!-- Loading -->
            <div v-if="loading" class="space-y-6 animate-pulse" aria-busy="true">
                <div class="h-8 w-64 rounded-xl bg-slate-100"></div>
                <div class="h-80 rounded-[2rem] bg-slate-100"></div>
                <div class="h-28 rounded-[1.5rem] bg-slate-100"></div>
            </div>

            <!-- Error -->
            <div v-else-if="error" class="max-w-2xl mx-auto bg-slate-50 border border-slate-100 rounded-[2rem] p-10 text-center">
                <span class="mx-auto mb-5 w-16 h-16 rounded-3xl bg-white text-slate-400 flex items-center justify-center shadow-sm"><WifiOff class="w-7 h-7" /></span>
                <p class="text-slate-600 mb-6">{{ t('events.list.error') }}</p>
                <button type="button" class="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-primary text-white font-bold hover:bg-primary-light transition" @click="load">
                    <RotateCw class="w-4 h-4" /> {{ t('events.list.retry') }}
                </button>
            </div>

            <template v-else>
                <!-- ============ Upcoming ============ -->
                <section aria-labelledby="upcoming-title">
                    <div class="mb-8">
                        <h2 id="upcoming-title" class="text-3xl md:text-4xl font-black text-slate-900">{{ t('events.list.upcoming_title') }}</h2>
                        <p class="mt-2 text-slate-500 md:text-lg">{{ t('events.list.upcoming_subtitle') }}</p>
                    </div>

                    <div v-if="!upcoming.length" class="rounded-[2rem] border-2 border-dashed border-slate-200 p-10 md:p-14 text-center">
                        <span class="mx-auto mb-5 w-16 h-16 rounded-3xl bg-orange-50 text-[#F6A240] flex items-center justify-center"><CalendarX class="w-7 h-7" /></span>
                        <h3 class="text-xl font-black text-slate-900">{{ t('events.list.empty_title') }}</h3>
                        <p class="mt-2 text-slate-600 max-w-md mx-auto">{{ t('events.list.empty_text') }}</p>
                        <a :href="facebook.url.value" target="_blank" rel="noopener noreferrer"
                            class="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#1877F2] text-white font-bold hover:brightness-110 transition">
                            <FacebookIcon class="w-5 h-5" /> {{ t('events.list.follow') }}
                        </a>
                    </div>

                    <template v-else>
                        <!-- Next event: big card -->
                        <article class="group relative grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] rounded-[2rem] overflow-hidden bg-white border border-slate-100 shadow-xl shadow-slate-200/60">
                            <div class="relative min-h-[16rem] lg:min-h-[26rem] bg-slate-900 overflow-hidden">
                                <img v-if="next.cover" :src="imageUrl(next.cover)" alt="" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-700" />
                                <div v-else class="absolute inset-0 bg-gradient-to-br from-[#F6A240] via-orange-400 to-[#00AEEF]"></div>
                                <div class="absolute inset-0 bg-gradient-to-t from-slate-950/40 to-transparent"></div>
                                <div class="absolute top-5 left-5 w-20 rounded-2xl bg-white shadow-xl text-center overflow-hidden">
                                    <p class="bg-[#F6A240] text-white text-[11px] font-black uppercase tracking-widest py-1">{{ tileOf(next).month }}</p>
                                    <p class="text-3xl font-black text-slate-900 leading-none pt-2">{{ tileOf(next).day }}</p>
                                    <p class="text-[11px] font-bold text-slate-400 uppercase pb-2 pt-1">{{ tileOf(next).weekday }}</p>
                                </div>
                            </div>
                            <div class="p-6 sm:p-8 lg:p-10 flex flex-col">
                                <div class="flex flex-wrap items-center gap-2 mb-4">
                                    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-black">
                                        <Sparkles class="w-3.5 h-3.5 text-[#F6A240]" /> {{ t('events.list.next') }}
                                    </span>
                                    <span v-if="categoryOf(next)" class="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider" :class="colorOf(categoryOf(next)).text">
                                        <span class="w-1.5 h-1.5 rounded-full" :class="colorOf(categoryOf(next)).dot"></span>{{ pick(categoryOf(next).name, locale) }}
                                    </span>
                                </div>
                                <h3 class="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                                    <router-link :to="`/events/${next.slug}`" class="hover:text-[#00AEEF] transition focus:outline-none focus-visible:underline">{{ titleOf(next) }}</router-link>
                                </h3>
                                <p v-if="summaryOf(next)" class="mt-3 text-slate-600 leading-relaxed line-clamp-3">{{ summaryOf(next) }}</p>
                                <ul class="mt-5 space-y-2.5 text-sm text-slate-700">
                                    <li class="flex items-start gap-3"><CalendarDays class="w-4 h-4 mt-0.5 text-[#00AEEF] flex-shrink-0" />{{ dateRange(next, locale) }}</li>
                                    <li v-if="timeRange(next)" class="flex items-start gap-3"><Clock class="w-4 h-4 mt-0.5 text-[#00AEEF] flex-shrink-0" />{{ timeRange(next) }}</li>
                                    <li v-if="next.location" class="flex items-start gap-3"><MapPin class="w-4 h-4 mt-0.5 text-[#00AEEF] flex-shrink-0" />{{ next.location }}</li>
                                </ul>
                                <div v-if="fillOf(next.registration) !== null && next.registration.state !== 'none'" class="mt-5">
                                    <div class="flex justify-between text-xs font-bold mb-1.5">
                                        <span :class="regBadge(next.registration, t).cls.split(' ')[1]">{{ regBadge(next.registration, t).label }}</span>
                                        <span class="text-slate-400">{{ next.registration.capacity }} {{ t('events.detail.seats').toLowerCase() }}</span>
                                    </div>
                                    <div class="h-2 rounded-full bg-slate-100 overflow-hidden">
                                        <div class="h-full rounded-full bg-gradient-to-r from-[#00AEEF] to-[#F6A240]" :style="{ width: `${Math.max(4, fillOf(next.registration) * 100)}%` }"></div>
                                    </div>
                                </div>
                                <span v-else class="mt-5 self-start px-3 py-1 rounded-full border text-xs font-bold" :class="regBadge(next.registration, t).cls">{{ regBadge(next.registration, t).label }}</span>
                                <div class="mt-auto pt-7 flex flex-wrap gap-3">
                                    <router-link v-if="canRegister(next)" :to="{ path: `/events/${next.slug}`, hash: '#register' }"
                                        class="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#F6A240] text-white font-bold shadow-lg shadow-orange-200 hover:-translate-y-0.5 transition">
                                        <Ticket class="w-4 h-4" /> {{ next.registration.state === 'waitlist' ? t('events.register.submit_waitlist') : t('events.list.register') }}
                                    </router-link>
                                    <router-link :to="`/events/${next.slug}`"
                                        class="inline-flex items-center gap-2 px-6 py-3 rounded-2xl border-2 border-slate-200 font-bold text-slate-700 hover:border-[#00AEEF] hover:text-[#00AEEF] transition">
                                        {{ t('events.list.details') }} <ArrowRight class="w-4 h-4" />
                                    </router-link>
                                </div>
                            </div>
                        </article>

                        <!-- Other upcoming events -->
                        <ul v-if="upcoming.length > 1" class="mt-6 space-y-4">
                            <li v-for="ev in upcoming.slice(1)" :key="ev.id">
                                <article class="group relative flex items-center gap-4 sm:gap-6 p-4 sm:p-5 rounded-[1.5rem] bg-white border border-slate-100 hover:border-sky-100 hover:shadow-lg hover:shadow-slate-200/60 transition">
                                    <div class="w-16 sm:w-20 flex-shrink-0 rounded-2xl bg-sky-50 text-center py-2.5">
                                        <p class="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-[#00AEEF]">{{ tileOf(ev).month }}</p>
                                        <p class="text-2xl sm:text-3xl font-black text-slate-900 leading-none my-0.5">{{ tileOf(ev).day }}</p>
                                        <p class="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase">{{ tileOf(ev).weekday }}</p>
                                    </div>
                                    <div class="min-w-0 flex-1">
                                        <span v-if="categoryOf(ev)" class="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider" :class="colorOf(categoryOf(ev)).text">
                                            <span class="w-1.5 h-1.5 rounded-full" :class="colorOf(categoryOf(ev)).dot"></span>{{ pick(categoryOf(ev).name, locale) }}
                                        </span>
                                        <h3 class="mt-0.5 text-lg sm:text-xl font-black text-slate-900 leading-snug group-hover:text-[#00AEEF] transition">
                                            <router-link :to="`/events/${ev.slug}`" class="after:absolute after:inset-0 focus:outline-none">{{ titleOf(ev) }}</router-link>
                                        </h3>
                                        <p class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                                            <span v-if="timeRange(ev) || ev.endDate" class="inline-flex items-center gap-1.5"><Clock class="w-3.5 h-3.5" />{{ ev.endDate ? dateRange(ev, locale) : timeRange(ev) }}</span>
                                            <span v-if="ev.location" class="inline-flex items-center gap-1.5"><MapPin class="w-3.5 h-3.5" />{{ ev.location }}</span>
                                        </p>
                                    </div>
                                    <span class="hidden sm:inline-flex px-3 py-1 rounded-full border text-xs font-bold whitespace-nowrap" :class="regBadge(ev.registration, t).cls">{{ regBadge(ev.registration, t).label }}</span>
                                    <div v-if="ev.cover" class="hidden md:block w-36 aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 flex-shrink-0">
                                        <img :src="imageUrl(ev.cover)" alt="" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                                    </div>
                                    <ArrowRight class="w-5 h-5 text-slate-300 group-hover:text-[#00AEEF] group-hover:translate-x-1 transition flex-shrink-0" />
                                </article>
                            </li>
                        </ul>
                    </template>
                </section>

                <!-- ============ Past ============ -->
                <section v-if="past.length" class="mt-20 md:mt-28" aria-labelledby="past-title">
                    <div class="mb-8 flex items-end justify-between gap-4">
                        <div>
                            <h2 id="past-title" class="text-2xl md:text-3xl font-black text-slate-900">{{ t('events.list.past_title') }}</h2>
                            <p class="mt-2 text-slate-500">{{ t('events.list.past_subtitle') }}</p>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        <article v-for="ev in past.slice(0, shownPast)" :key="ev.id" class="group relative flex flex-col">
                            <div class="relative aspect-[16/10] rounded-[1.5rem] overflow-hidden bg-slate-100">
                                <img v-if="ev.cover" :src="imageUrl(ev.cover)" alt="" loading="lazy"
                                    class="absolute inset-0 w-full h-full object-cover grayscale-[60%] group-hover:grayscale-0 group-hover:scale-105 transition duration-700" />
                                <CalendarCheck v-else class="absolute inset-0 m-auto w-10 h-10 text-slate-300" />
                                <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-slate-600 text-[11px] font-black shadow-sm">{{ t('events.list.state_past') }}</span>
                            </div>
                            <p class="mt-4 text-xs font-bold text-slate-400 uppercase tracking-wider">{{ shortDate(ev.startDate, locale) }}</p>
                            <h3 class="mt-1.5 text-lg font-black text-slate-900 leading-snug group-hover:text-[#00AEEF] transition">
                                <router-link :to="`/events/${ev.slug}`" class="after:absolute after:inset-0 focus:outline-none">{{ titleOf(ev) }}</router-link>
                            </h3>
                            <p v-if="ev.location" class="mt-1 text-sm text-slate-500 inline-flex items-center gap-1.5"><MapPin class="w-3.5 h-3.5" />{{ ev.location }}</p>
                        </article>
                    </div>
                    <div v-if="past.length > shownPast" class="mt-10 text-center">
                        <button type="button" class="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl border-2 border-slate-200 font-bold text-slate-700 hover:border-[#00AEEF] hover:text-[#00AEEF] transition"
                            @click="shownPast += 6">{{ t('blog.list.load_more') }} <ChevronDown class="w-4 h-4" /></button>
                    </div>
                </section>
            </template>
        </main>

        <Footer />
    </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    ArrowRight, CalendarCheck, CalendarDays, CalendarX, ChevronDown, Clock, MapPin, RotateCw, Sparkles, Ticket, WifiOff,
} from 'lucide-vue-next'
import Footer from '@/components/common/Footer.vue'
import FacebookIcon from '@/components/common/FacebookIcon.vue'
import NotFound from '@/views/NotFound.vue'
import PreviewBanner from '@/components/blog/PreviewBanner.vue'
import { colorOf, dateRange, dateTile, fillOf, pick, regBadge, shortDate, timeRange } from '@/components/events/events'
import { useFacebook } from '@/composables/useFacebook'
import { getEvents, imageUrl } from '@/services/eventsApi'

const { t, locale } = useI18n()
const facebook = useFacebook()

const events = ref([])
const categories = ref([])
const loading = ref(true)
const error = ref(false)
const off = ref(false)
const enabled = ref(true)
const preview = ref(false)
const shownPast = ref(6)

const upcoming = computed(() => events.value.filter((e) => !e.past))
const past = computed(() => events.value.filter((e) => e.past))
const next = computed(() => upcoming.value[0])

const categoryOf = (ev) => categories.value.find((c) => c.id === ev.categoryId) || null
const langOf = (ev) => (ev.title?.[locale.value] ? locale.value : 'en')
const titleOf = (ev) => pick(ev.title, langOf(ev))
const summaryOf = (ev) => ev.summary?.[langOf(ev)] || ev.summary?.en || ''
const tileOf = (ev) => dateTile(ev.startDate, locale.value)
const canRegister = (ev) => ['open', 'waitlist'].includes(ev.registration?.state)

async function load() {
    loading.value = true
    error.value = false
    try {
        const data = await getEvents()
        events.value = data.events
        categories.value = data.categories
        enabled.value = data.enabled
        preview.value = !!data.preview
    } catch (e) {
        if (e.status === 404) off.value = true
        else error.value = true
    } finally {
        loading.value = false
    }
}
onMounted(load)
</script>
