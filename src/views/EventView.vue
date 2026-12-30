<template>
    <NotFound v-if="off" />
    <div v-else class="bg-white text-slate-800 font-sans selection:bg-sky-100 selection:text-sky-900 overflow-x-clip">
        <PreviewBanner v-if="previewText" :text="previewText" admin-route="admin-events" />

        <template v-if="ev && !loading">
            <!-- ============ Header ============ -->
            <header class="relative isolate overflow-hidden bg-slate-900 text-white">
                <img v-if="ev.cover" :src="imageUrl(ev.cover)" alt="" class="absolute inset-0 -z-10 w-full h-full object-cover" />
                <div v-else class="absolute inset-0 -z-10 bg-gradient-to-br from-[#F6A240] via-orange-500 to-[#00AEEF]"></div>
                <div class="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-slate-950/30"></div>

                <div class="px-6 pt-28 md:pt-36 pb-10 md:pb-16 max-w-7xl mx-auto">
                    <router-link to="/events" class="inline-flex items-center gap-2 text-sm font-bold text-white/80 hover:text-white transition mb-8 md:mb-12">
                        <span class="w-8 h-8 rounded-full bg-white/15 backdrop-blur flex items-center justify-center"><ArrowLeft class="w-4 h-4" /></span>
                        {{ t('events.detail.back') }}
                    </router-link>
                    <div class="flex flex-col md:flex-row md:items-end gap-6 md:gap-10">
                        <div class="w-24 flex-shrink-0 rounded-3xl bg-white text-center overflow-hidden shadow-float">
                            <p class="bg-[#F6A240] text-white text-xs font-black uppercase tracking-widest py-1.5">{{ tile.month }}</p>
                            <p class="text-4xl font-black text-slate-900 leading-none pt-3">{{ tile.day }}</p>
                            <p class="text-xs font-bold text-slate-400 uppercase pb-3 pt-1">{{ tile.weekday }}</p>
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="flex flex-wrap items-center gap-2 mb-4">
                                <span v-if="category" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-xs font-bold">
                                    <span class="w-1.5 h-1.5 rounded-full" :class="colorOf(category).dot"></span>{{ pick(category.name, locale) }}
                                </span>
                                <span class="px-3 py-1 rounded-full border text-xs font-bold" :class="badge.cls">{{ badge.label }}</span>
                            </div>
                            <h1 class="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-extrabold leading-[1.1] tracking-tight max-w-4xl">{{ title }}</h1>
                            <p v-if="summary" class="mt-4 text-white/80 md:text-lg leading-relaxed max-w-3xl">{{ summary }}</p>
                        </div>
                    </div>
                </div>
            </header>

            <!-- ============ Body ============ -->
            <div class="px-6 py-10 md:py-16 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] gap-10 lg:gap-14 items-start">
                <!-- Key facts (first on phones) -->
                <aside class="lg:order-2 lg:sticky lg:top-28 space-y-4">
                    <div class="rounded-[1.75rem] border border-slate-100 bg-white shadow-panel overflow-hidden">
                        <dl class="p-6 space-y-5">
                            <div class="flex gap-4">
                                <span :class="factIcon"><CalendarDays class="w-5 h-5" /></span>
                                <div>
                                    <dt :class="factLabel">{{ t('events.detail.when') }}</dt>
                                    <dd class="font-bold text-slate-900 first-letter:uppercase">{{ dateRange(ev, locale) }}</dd>
                                </div>
                            </div>
                            <div class="flex gap-4">
                                <span :class="factIcon"><Clock class="w-5 h-5" /></span>
                                <div>
                                    <dt :class="factLabel">{{ t('events.detail.time') }}</dt>
                                    <dd class="font-bold text-slate-900">{{ timeRange(ev) || t('events.detail.time_tbc') }}</dd>
                                </div>
                            </div>
                            <div v-if="ev.location" class="flex gap-4">
                                <span :class="factIcon"><MapPin class="w-5 h-5" /></span>
                                <div class="min-w-0">
                                    <dt :class="factLabel">{{ t('events.detail.where') }}</dt>
                                    <dd class="font-bold text-slate-900">{{ ev.location }}</dd>
                                    <a v-if="ev.mapUrl" :href="ev.mapUrl" target="_blank" rel="noopener noreferrer"
                                        class="mt-1 inline-flex items-center gap-1 text-sm font-bold text-[#00AEEF] hover:underline">{{ t('events.detail.map') }} <ExternalLink class="w-3.5 h-3.5" /></a>
                                </div>
                            </div>
                            <div v-if="reg.capacity && reg.state !== 'none'" class="flex gap-4">
                                <span :class="factIcon"><Users class="w-5 h-5" /></span>
                                <div class="flex-1">
                                    <dt :class="factLabel">{{ t('events.detail.seats') }}</dt>
                                    <dd class="font-bold text-slate-900">{{ badge.label }}</dd>
                                    <div class="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                                        <div class="h-full rounded-full bg-gradient-to-r from-[#00AEEF] to-[#F6A240]" :style="{ width: `${Math.max(4, (fillOf(reg) || 0) * 100)}%` }"></div>
                                    </div>
                                </div>
                            </div>
                            <div v-if="reg.deadline && ['open', 'waitlist'].includes(reg.state)" class="flex gap-4">
                                <span :class="factIcon"><Hourglass class="w-5 h-5" /></span>
                                <div>
                                    <dt :class="factLabel">{{ t('events.detail.deadline') }}</dt>
                                    <dd class="font-bold text-slate-900">{{ shortDate(reg.deadline, locale) }}</dd>
                                </div>
                            </div>
                        </dl>
                        <div class="px-6 pb-6 space-y-3">
                            <a v-if="['open', 'waitlist'].includes(reg.state)" href="#register" @click.prevent="toRegister"
                                class="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#F6A240] text-white font-black shadow-btn hover:shadow-btn-hover hover:-translate-y-0.5 transition">
                                <Ticket class="w-5 h-5" /> {{ reg.state === 'waitlist' ? t('events.register.submit_waitlist') : t('events.list.register') }}
                            </a>
                            <div v-if="!ev.past" class="relative" data-cal-menu>
                                <button type="button" :aria-expanded="calOpen" aria-haspopup="true"
                                    class="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl border-2 border-slate-200 font-bold text-slate-700 hover:border-[#00AEEF] hover:text-[#00AEEF] transition"
                                    @click="calOpen = !calOpen">
                                    <CalendarPlus class="w-4 h-4" /> {{ t('events.detail.add_calendar') }}
                                    <ChevronDown class="w-4 h-4 transition" :class="calOpen && 'rotate-180'" />
                                </button>
                                <div v-if="calOpen" class="mt-2 rounded-2xl bg-slate-50 border border-slate-100 p-1.5">
                                    <a :href="calendar.google" target="_blank" rel="noopener noreferrer" class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-700 hover:bg-white" @click="calOpen = false">
                                        <CalendarPlus class="w-4 h-4 text-[#00AEEF]" /> {{ t('events.detail.google') }}
                                    </a>
                                    <button type="button" class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-700 hover:bg-white" @click="calendar.ics(); calOpen = false">
                                        <Download class="w-4 h-4 text-[#00AEEF]" /> {{ t('events.detail.ics') }}
                                    </button>
                                </div>
                            </div>
                            <button type="button" class="w-full inline-flex items-center justify-center gap-2 py-2 text-sm font-bold text-slate-500 hover:text-[#00AEEF] transition" @click="copyLink">
                                <component :is="copied ? Check : Link2" class="w-4 h-4" /> {{ copied ? t('events.detail.copied') : t('events.detail.copy_link') }}
                            </button>
                        </div>
                    </div>
                    <router-link v-if="ev.frames?.length" :to="`/events/${ev.slug}/frame`"
                        class="group flex items-center gap-4 rounded-[1.75rem] bg-slate-900 text-white p-5 shadow-panel hover:-translate-y-0.5 transition">
                        <span class="w-12 h-12 rounded-2xl bg-[#F6A240] flex items-center justify-center flex-shrink-0"><Camera class="w-6 h-6" /></span>
                        <span class="min-w-0 flex-1">
                            <span class="block font-black leading-snug">{{ t('events.frame.card_title') }}</span>
                            <span class="block text-sm text-white/70 mt-1 leading-relaxed">{{ t('events.frame.card_text') }}</span>
                            <span class="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#7fd6f7]">{{ t('events.frame.open') }} <ArrowRight class="w-4 h-4 group-hover:translate-x-0.5 transition" /></span>
                        </span>
                    </router-link>
                </aside>

                <!-- Main column -->
                <div class="lg:order-1 min-w-0 space-y-14 md:space-y-16">
                    <section v-if="bodyHtml" aria-labelledby="about-title">
                        <h2 id="about-title" class="text-2xl md:text-3xl font-black text-slate-900 mb-6">{{ t('events.detail.about') }}</h2>
                        <div class="rich-text rich-article" v-html="bodyHtml"></div>
                    </section>

                    <AgendaView v-if="ev.agenda?.length" :key="`agenda-${ev.slug}`" :event="ev" />

                    <RegisterForm :key="ev.slug" :event="ev" :calendar="calendar" :disabled="draft" @refresh="load(true)" @registered="load(true)" />
                </div>
            </div>

            <!-- ============ Related events ============ -->
            <RelatedEvents :key="`related-${ev.slug}`" :event="ev" />
        </template>

        <!-- ============ Loading / not found / error ============ -->
        <section v-else class="relative bg-gradient-to-b from-orange-50/60 to-white">
            <div class="relative px-6 pt-28 md:pt-32 pb-16 md:pb-24 max-w-7xl mx-auto min-h-[60vh]">
                <router-link to="/events" class="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-[#00AEEF] transition mb-8 md:mb-10">
                    <span class="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center"><ArrowLeft class="w-4 h-4" /></span>
                    {{ t('events.detail.back') }}
                </router-link>
                <div v-if="loading" class="space-y-5 animate-pulse" aria-busy="true">
                    <div class="h-6 w-40 rounded-full bg-slate-100"></div>
                    <div class="h-14 w-3/4 rounded-xl bg-slate-100"></div>
                    <div class="h-80 w-full rounded-[2rem] bg-slate-100 !mt-10"></div>
                </div>
                <div v-else-if="notFound" class="max-w-2xl mx-auto bg-slate-50 border border-slate-100 rounded-[2rem] p-10 md:p-14 text-center">
                    <span class="mx-auto mb-5 w-16 h-16 rounded-3xl bg-white text-slate-400 flex items-center justify-center shadow-sm"><CalendarX class="w-7 h-7" /></span>
                    <h1 class="text-2xl font-black text-slate-800 mb-2">{{ t('events.detail.not_found_title') }}</h1>
                    <p class="text-slate-600 mb-6">{{ t('events.detail.not_found_text') }}</p>
                    <router-link to="/events" class="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-primary text-white font-bold hover:bg-primary-light transition">
                        {{ t('events.detail.back') }} <ArrowRight class="w-4 h-4" />
                    </router-link>
                </div>
                <div v-else class="max-w-2xl mx-auto bg-slate-50 border border-slate-100 rounded-[2rem] p-10 text-center">
                    <span class="mx-auto mb-5 w-16 h-16 rounded-3xl bg-white text-slate-400 flex items-center justify-center shadow-sm"><WifiOff class="w-7 h-7" /></span>
                    <p class="text-slate-600 mb-6">{{ t('events.list.error') }}</p>
                    <button type="button" class="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-primary text-white font-bold hover:bg-primary-light transition" @click="load()">
                        <RotateCw class="w-4 h-4" /> {{ t('events.list.retry') }}
                    </button>
                </div>
            </div>
        </section>

        <Footer />
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
    ArrowLeft, ArrowRight, CalendarDays, Camera, CalendarPlus, CalendarX, Check, ChevronDown, Clock, Download, ExternalLink, Hourglass, Link2,
    MapPin, RotateCw, Ticket, Users, WifiOff,
} from 'lucide-vue-next'
import Footer from '@/components/common/Footer.vue'
import NotFound from '@/views/NotFound.vue'
import PreviewBanner from '@/components/blog/PreviewBanner.vue'
import RegisterForm from '@/components/events/RegisterForm.vue'
import AgendaView from '@/components/events/AgendaView.vue'
import RelatedEvents from '@/components/events/RelatedEvents.vue'
import {
    colorOf, dateRange, dateTile, downloadIcs, fillOf, googleCalendarUrl, pick, regBadge, shortDate, timeRange,
} from '@/components/events/events'
import { renderRichText } from '@/services/richText'
import { getEvent, imageUrl } from '@/services/eventsApi'

const { t, locale } = useI18n()
const route = useRoute()

const ev = ref(null)
const categories = ref([])
const loading = ref(true)
const notFound = ref(false)
const error = ref(false)
const off = ref(false)
const previewText = ref('')
const draft = ref(false)

const factIcon = 'w-11 h-11 rounded-2xl bg-sky-50 text-[#00AEEF] flex items-center justify-center flex-shrink-0'
const factLabel = 'text-[11px] font-black uppercase tracking-widest text-slate-400 mb-0.5'

const lang = computed(() => (ev.value?.title?.[locale.value] ? locale.value : 'en'))
const title = computed(() => pick(ev.value?.title, lang.value))
const summary = computed(() => ev.value?.summary?.[lang.value] || ev.value?.summary?.en || '')
const category = computed(() => categories.value.find((c) => c.id === ev.value?.categoryId) || null)
const reg = computed(() => ev.value?.registration || {})
const badge = computed(() => regBadge(reg.value, t))
const tile = computed(() => dateTile(ev.value.startDate, locale.value))

const bodyHtml = computed(() => {
    const raw = ev.value?.body?.[lang.value] || ev.value?.body?.en || ''
    if (!raw.replace(/<[^>]*>/g, '').trim() && !/<img/i.test(raw)) return ''
    const tpl = document.createElement('template')
    tpl.innerHTML = renderRichText(raw, false, { allowImages: true })
    for (const img of tpl.content.querySelectorAll('img')) img.setAttribute('src', imageUrl(img.getAttribute('src')))
    return tpl.innerHTML
})

const pageUrl = computed(() => window.location.href.split('#')[0])
const calendar = computed(() => {
    const details = [summary.value, pageUrl.value].filter(Boolean).join('\n\n')
    return {
        google: ev.value ? googleCalendarUrl(ev.value, title.value, details) : '#',
        ics: () => downloadIcs(ev.value, title.value, details, pageUrl.value),
    }
})

const calOpen = ref(false)
const onDocClick = (e) => { if (calOpen.value && !e.target.closest('[data-cal-menu]')) calOpen.value = false }

const copied = ref(false)
async function copyLink() {
    try {
        await navigator.clipboard.writeText(pageUrl.value)
        copied.value = true
        setTimeout(() => (copied.value = false), 2000)
    } catch { /* clipboard blocked */ }
}

function toRegister() {
    document.getElementById('register')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

async function load(quiet = false) {
    if (!quiet) loading.value = true
    notFound.value = false
    error.value = false
    try {
        const data = await getEvent(route.params.slug)
        ev.value = data.event
        categories.value = data.categories
        draft.value = !!data.draft
        previewText.value = data.preview
            ? data.draft ? 'This event is a draft: only you can see it.' : !data.enabled ? 'News & Events are switched off: only you can see this page.' : ''
            : ''
        if (!quiet && route.hash === '#register') nextTick(() => setTimeout(toRegister, 50))
    } catch (e) {
        if (quiet) return
        ev.value = null
        if (e.data?.enabled === false) off.value = true
        else if (e.status === 404) notFound.value = true
        else error.value = true
    } finally {
        loading.value = false
    }
}

watch(() => route.params.slug, (slug) => { if (slug) load() })
onMounted(() => {
    load()
    document.addEventListener('click', onDocClick)
})
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>
