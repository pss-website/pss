<template>
    <div class="bg-slate-50/60 text-slate-800 font-sans selection:bg-sky-100 selection:text-sky-900 overflow-x-hidden">
        <!-- ============ Header ============ -->
        <section class="relative overflow-hidden bg-white border-b border-slate-100">
            <div class="pointer-events-none absolute inset-0" aria-hidden="true">
                <div class="absolute -top-40 -right-32 w-[30rem] h-[30rem] rounded-full bg-sky-100/50 blur-3xl"></div>
                <div class="absolute inset-0 opacity-40 [background-image:radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_80%)]"></div>
            </div>
            <div class="relative px-6 pt-28 md:pt-32 pb-10 md:pb-12 max-w-7xl mx-auto">
                <nav class="flex items-center gap-2 text-sm text-slate-500 mb-7" aria-label="Breadcrumb">
                    <router-link to="/careers" class="inline-flex items-center gap-1.5 font-semibold hover:text-[#00AEEF] transition">
                        <ArrowLeft class="w-4 h-4" /> {{ t('career.detail.back') }}
                    </router-link>
                </nav>

                <div v-if="loading" class="space-y-4 animate-pulse" aria-busy="true" :aria-label="t('career.list.loading')">
                    <div class="h-5 w-28 rounded-full bg-slate-100"></div>
                    <div class="h-11 w-2/3 rounded-xl bg-slate-100"></div>
                    <div class="h-5 w-1/2 rounded bg-slate-100"></div>
                </div>

                <header v-else-if="job" class="max-w-4xl">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="px-3 py-1 rounded-full bg-[#00AEEF] text-white text-xs font-bold">{{ t(`career.types.${job.employment_type}`) }}</span>
                        <span v-if="deadlineState" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                            :class="deadlineState.urgent ? 'bg-orange-50 text-orange-600' : 'bg-slate-100 text-slate-600'">
                            <Clock class="w-3.5 h-3.5" /> {{ deadlineState.short }}
                        </span>
                    </div>
                    <h1 class="mt-4 text-3xl md:text-5xl font-extrabold leading-tight text-slate-900">{{ job.title }}</h1>
                    <ul class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-slate-600">
                        <li v-if="job.department" class="inline-flex items-center gap-1.5"><Building2 class="w-4 h-4 text-slate-400" /> {{ job.department }}</li>
                        <li v-if="job.location" class="inline-flex items-center gap-1.5"><MapPin class="w-4 h-4 text-slate-400" /> {{ job.location }}</li>
                        <li v-if="job.created_at" class="inline-flex items-center gap-1.5"><CalendarClock class="w-4 h-4 text-slate-400" /> {{ t('career.detail.posted') }} {{ formatTimestamp(job.created_at, locale) }}</li>
                    </ul>
                    <p v-if="job.summary" class="mt-5 text-lg text-slate-600 leading-relaxed">{{ job.summary }}</p>
                </header>
            </div>
        </section>

        <section class="px-6 py-10 md:py-14 max-w-7xl mx-auto min-h-[40vh]">
            <div v-if="notFound" class="bg-white border border-slate-200/70 rounded-3xl p-10 md:p-14 text-center">
                <span class="mx-auto mb-5 w-16 h-16 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center">
                    <SearchX class="w-7 h-7" />
                </span>
                <p class="text-slate-600 text-lg mb-6">{{ t('career.detail.not_found') }}</p>
                <router-link to="/careers"
                    class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primary-light transition">
                    {{ t('career.list.title') }} <ArrowRight class="w-4 h-4" />
                </router-link>
            </div>

            <div v-else-if="error" class="bg-white border border-slate-200/70 rounded-3xl p-10 text-center">
                <p class="text-slate-600 mb-5">{{ t('career.list.error') }}</p>
                <button type="button" @click="load"
                    class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white font-bold hover:bg-primary-light transition">
                    <RotateCw class="w-4 h-4" /> {{ t('career.list.retry') }}
                </button>
            </div>

            <div v-else-if="job" class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_22rem] gap-8 xl:gap-10 items-start">
                <!-- ============ Job description ============ -->
                <div class="space-y-8 min-w-0">
                    <!-- Same look as the event agenda: a heading per part, points on a line with dots -->
                    <article class="rounded-3xl bg-white border border-slate-200/70 shadow-panel p-6 md:p-9 space-y-10"
                        :aria-label="t('career.detail.job_details')">
                        <section v-for="s in sections" :key="s.id">
                            <h2 class="flex items-center gap-3 mb-5">
                                <span class="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" :class="s.tone">
                                    <component :is="s.icon" class="w-[18px] h-[18px]" />
                                </span>
                                <span class="text-sm font-black uppercase tracking-widest text-slate-900">{{ s.title }}</span>
                            </h2>
                            <div class="rich-text job-timeline text-[15px] leading-relaxed text-slate-700 md:ml-1" :class="s.list ? 'is-list' : 'is-text'"
                                :style="{ '--dot': s.dot, '--ring': s.ring }" v-html="s.html"></div>
                        </section>
                    </article>

                    <div id="apply" ref="applyEl" class="scroll-mt-28">
                        <ApplyForm :job-id="job.id" :job-title="job.title" />
                    </div>
                </div>

                <!-- ============ Side panel ============ -->
                <aside class="lg:sticky lg:top-28 space-y-5 order-first lg:order-none">
                    <div class="rounded-3xl bg-white border border-slate-200/70 shadow-panel overflow-hidden">
                        <!-- Deadline -->
                        <div class="px-6 pt-6">
                            <p class="text-xs font-bold uppercase tracking-wider text-slate-400">{{ t('career.detail.apply_before') }}</p>
                            <p class="mt-1 text-xl font-bold text-slate-900">{{ job.deadline ? formatDay(job.deadline, locale) : t('career.list.no_deadline') }}</p>
                            <p v-if="deadlineState" class="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold"
                                :class="deadlineState.urgent ? 'text-orange-600' : 'text-emerald-600'">
                                <span class="w-2 h-2 rounded-full" :class="deadlineState.urgent ? 'bg-orange-500 animate-pulse' : 'bg-emerald-500'"></span>
                                {{ deadlineState.long }}
                            </p>
                            <a href="#apply" @click.prevent="scrollToForm"
                                class="mt-5 w-full inline-flex items-center justify-center gap-2 px-6 h-12 rounded-xl bg-secondary text-white font-bold shadow-btn hover:shadow-btn-hover hover:bg-secondary-dark transition">
                                <Send class="w-4 h-4" /> {{ t('career.detail.apply_now') }}
                            </a>
                        </div>

                        <!-- Facts -->
                        <dl class="mt-6 border-t border-slate-100 divide-y divide-slate-100">
                            <div v-for="row in overview" :key="row.label" class="px-6 py-3.5 flex items-center justify-between gap-4 text-sm">
                                <dt class="inline-flex items-center gap-2 text-slate-500"><component :is="row.icon" class="w-4 h-4 text-slate-400" /> {{ row.label }}</dt>
                                <dd class="font-semibold text-slate-900 text-right break-words min-w-0">{{ row.value }}</dd>
                            </div>
                        </dl>

                        <!-- Apply by email -->
                        <div class="px-6 py-5 bg-slate-50/70 border-t border-slate-100">
                            <p class="text-sm font-bold text-slate-800">{{ t('career.detail.or_email') }}</p>
                            <p class="text-sm text-slate-500 mt-1 leading-relaxed">{{ t('career.detail.email_text') }}</p>
                            <a :href="mailto" class="mt-3 flex items-center gap-2 text-sm font-semibold text-[#00AEEF] hover:underline underline-offset-4 break-all">
                                <Mail class="w-4 h-4 flex-shrink-0" /> {{ email }}
                            </a>
                        </div>
                    </div>

                    <!-- Share -->
                    <div class="rounded-3xl bg-white border border-slate-200/70 p-5 flex items-center justify-between gap-3">
                        <p class="text-sm font-bold text-slate-800">{{ t('career.detail.share') }}</p>
                        <div class="flex items-center gap-2">
                            <a v-for="s in shareLinks" :key="s.name" :href="s.href" target="_blank" rel="noopener noreferrer" :aria-label="s.name" :title="s.name"
                                class="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:text-white hover:border-transparent transition" :class="s.hover">
                                <component :is="s.icon" class="w-4 h-4" />
                            </a>
                            <button type="button" :aria-label="t('career.detail.copy_link')" :title="copied ? t('career.detail.link_copied') : t('career.detail.copy_link')"
                                class="w-10 h-10 rounded-xl border flex items-center justify-center transition"
                                :class="copied ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-200 text-slate-500 hover:bg-slate-900 hover:border-slate-900 hover:text-white'"
                                @click="copyLink">
                                <component :is="copied ? Check : LinkIcon" class="w-4 h-4" />
                            </button>
                        </div>
                        <span class="sr-only" aria-live="polite">{{ copied ? t('career.detail.link_copied') : '' }}</span>
                    </div>
                </aside>
            </div>
        </section>

        <!-- Phones: "Apply now" stays at the bottom until the form is on screen -->
        <Transition name="slide-up">
            <div v-if="job && showApplyBar" class="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-4 py-3 flex items-center gap-3 shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.25)]">
                <div class="min-w-0 flex-1">
                    <p class="text-sm font-bold text-slate-900 truncate">{{ job.title }}</p>
                    <p v-if="deadlineState" class="text-xs font-semibold truncate" :class="deadlineState.urgent ? 'text-orange-600' : 'text-slate-500'">{{ deadlineState.short }}</p>
                </div>
                <a href="#apply" @click.prevent="scrollToForm" class="flex-shrink-0 inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-secondary text-white text-sm font-bold">
                    <Send class="w-4 h-4" /> {{ t('career.detail.apply_now') }}
                </a>
            </div>
        </Transition>

        <Footer />
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
    ArrowLeft, ArrowRight, Briefcase, Building2, CalendarClock, Check, Clock, FileText, GraduationCap,
    Link as LinkIcon, ListChecks, Mail, MapPin, RotateCw, SearchX, Send,
} from 'lucide-vue-next'
import Footer from '@/components/common/Footer.vue'
import FacebookIcon from '@/components/common/FacebookIcon.vue'
import ApplyForm from '@/components/career/ApplyForm.vue'
import { daysLeft, formatDay, formatTimestamp } from '@/components/career/dates'
import { getJob, ApiError } from '@/services/careerApi'
import { renderRichText } from '@/services/richText'

const { t, locale } = useI18n()
const route = useRoute()

const job = ref(null)
const loading = ref(true)
const notFound = ref(false)
const error = ref(false)

// Formatted text, cleaned before display (older plain-text jobs are converted).
const sections = computed(() => {
    const j = job.value
    if (!j) return []
    return [
        { id: 'about', title: t('career.detail.about_role'), icon: FileText, tone: 'bg-sky-50 text-[#00AEEF]', dot: '#00AEEF', ring: '#bae6fd', html: renderRichText(j.description), list: false },
        { id: 'resp', title: t('career.detail.responsibilities'), icon: ListChecks, tone: 'bg-orange-50 text-[#F6A240]', dot: '#F6A240', ring: '#fed7aa', html: renderRichText(j.responsibilities, true), list: true },
        { id: 'req', title: t('career.detail.requirements'), icon: GraduationCap, tone: 'bg-emerald-50 text-emerald-600', dot: '#10b981', ring: '#a7f3d0', html: renderRichText(j.requirements, true), list: true },
    ].filter((s) => s.html)
})

// "23 days left to apply" (orange during the last two weeks).
const deadlineState = computed(() => {
    const days = daysLeft(job.value?.deadline)
    if (days === null || days < 0) return null
    if (days === 0) return { urgent: true, short: t('career.detail.closes_today'), long: t('career.detail.closes_today') }
    return { urgent: days <= 14, short: `${days} ${t('career.list.days_left')}`, long: `${days} ${t('career.detail.days_to_apply')}` }
})

const overview = computed(() => {
    const j = job.value
    if (!j) return []
    return [
        { label: t('career.detail.type'), value: t(`career.types.${j.employment_type}`), icon: Briefcase },
        j.department && { label: t('career.detail.department'), value: j.department, icon: Building2 },
        j.location && { label: t('career.detail.location'), value: j.location, icon: MapPin },
        j.created_at && { label: t('career.detail.posted'), value: formatTimestamp(j.created_at, locale.value), icon: CalendarClock },
    ].filter(Boolean)
})

// Same address as the footer and Contact page (editable in Page text → Navigation & footer).
const email = computed(() => t('common.footer.contact.email').trim())
const mailto = computed(() => {
    const subject = `${t('career.detail.email_subject')}: ${job.value?.title || ''}`
    return `mailto:${email.value}?subject=${encodeURIComponent(subject)}`
})

// ----- share -----
const pageUrl = () => window.location.href.split(/[?#]/)[0]
const shareLinks = computed(() => [
    { name: 'Facebook', icon: FacebookIcon, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl())}`, hover: 'hover:bg-[#1877F2]' },
    { name: 'Telegram', icon: Send, href: `https://t.me/share/url?url=${encodeURIComponent(pageUrl())}&text=${encodeURIComponent(job.value?.title || '')}`, hover: 'hover:bg-[#229ED9]' },
])
const copied = ref(false)
async function copyLink() {
    try {
        await navigator.clipboard.writeText(pageUrl())
        copied.value = true
        setTimeout(() => { copied.value = false }, 2000)
    } catch {
        window.prompt(t('career.detail.copy_link'), pageUrl())
    }
}

// ----- "Apply now" bar on phones -----
const applyEl = ref(null)
const formVisible = ref(false)
const scrolled = ref(false)
const showApplyBar = computed(() => scrolled.value && !formVisible.value)
let observer = null
watch(applyEl, (el) => {
    observer?.disconnect()
    if (!el) return
    observer = new IntersectionObserver(([entry]) => { formVisible.value = entry.isIntersecting }, { rootMargin: '0px 0px -20% 0px' })
    observer.observe(el)
})
const onScroll = () => { scrolled.value = window.scrollY > 320 }
window.addEventListener('scroll', onScroll, { passive: true })
onBeforeUnmount(() => {
    observer?.disconnect()
    window.removeEventListener('scroll', onScroll)
})

function scrollToForm() {
    document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

async function load() {
    loading.value = true
    notFound.value = false
    error.value = false
    try {
        job.value = await getJob(route.params.id)
    } catch (err) {
        job.value = null
        if (err instanceof ApiError && err.status === 404) notFound.value = true
        else error.value = true
    } finally {
        loading.value = false
    }
}

watch(() => route.params.id, (id) => id && load(), { immediate: true })
</script>

<style scoped>
/* ----- Timeline (like the event agenda) ----- */
.job-timeline {
    --dot: #00aeef;
    --ring: #bae6fd;
    --gap: 2.25rem; /* space for the line and the dots */
}
/* Lists: one dot per point, joined by a thin line */
.job-timeline :deep(ul),
.job-timeline :deep(ol) {
    list-style: none;
    margin: 0;
    padding-left: 0;
}
.job-timeline :deep(ul > li),
.job-timeline :deep(ol > li) {
    position: relative;
    margin: 0;
    padding-left: var(--gap);
    padding-bottom: 1.1rem;
}
.job-timeline :deep(ul > li:last-child),
.job-timeline :deep(ol > li:last-child) {
    padding-bottom: 0;
}
.job-timeline :deep(ul > li)::before,
.job-timeline :deep(ol > li)::before,
.job-timeline.is-text::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0.3em;
    width: 15px;
    height: 15px;
    border-radius: 9999px;
    background: var(--dot);
    border: 3px solid #fff;
    box-shadow: 0 1px 3px rgb(15 23 42 / 0.18), 0 0 0 1px var(--ring);
    z-index: 1;
}
.job-timeline :deep(ul > li:not(:last-child))::after,
.job-timeline :deep(ol > li:not(:last-child))::after {
    content: '';
    position: absolute;
    left: 7px;
    top: 0.3em;
    bottom: -0.3em;
    width: 1px;
    background: #e2e8f0;
}
/* Points inside a point: small grey dots, no line */
.job-timeline :deep(li ul),
.job-timeline :deep(li ol) {
    margin-top: 0.5rem;
}
.job-timeline :deep(li li) {
    padding-left: 1.25rem;
    padding-bottom: 0.35rem;
}
.job-timeline :deep(li li)::before {
    width: 7px;
    height: 7px;
    top: 0.65em;
    left: 0.2rem;
    border: 0;
    box-shadow: none;
    background: #cbd5e1;
}
.job-timeline :deep(li li)::after {
    display: none;
}
/* Text (About the role): one dot with a line beside the paragraphs */
.job-timeline.is-text {
    position: relative;
    padding-left: var(--gap);
}
.job-timeline.is-text::after {
    content: '';
    position: absolute;
    left: 7px;
    top: 1.4em;
    bottom: 0.2em;
    width: 1px;
    background: linear-gradient(to bottom, #e2e8f0, transparent);
}
.job-timeline.is-text :deep(p:first-child) {
    margin-top: 0;
}

.slide-up-enter-active,
.slide-up-leave-active {
    transition: transform 0.3s ease, opacity 0.3s ease;
}
.slide-up-enter-from,
.slide-up-leave-to {
    transform: translateY(100%);
    opacity: 0;
}
</style>
