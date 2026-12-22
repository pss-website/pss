<template>
    <div class="bg-white text-slate-800 font-sans selection:bg-sky-100 selection:text-sky-900 overflow-x-hidden">
        <!-- ============ Header ============ -->
        <section class="relative bg-gradient-to-b from-sky-50/80 to-white">
            <div class="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sky-100/40" aria-hidden="true"></div>
            <div class="relative px-6 pt-28 md:pt-32 pb-10 md:pb-14 max-w-7xl mx-auto">
                <router-link to="/careers"
                    class="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-[#00AEEF] transition mb-8">
                    <span class="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center"><ArrowLeft class="w-4 h-4" /></span>
                    {{ t('career.detail.back') }}
                </router-link>

                <div v-if="loading" class="space-y-4 animate-pulse" aria-busy="true" :aria-label="t('career.list.loading')">
                    <div class="h-6 w-24 rounded-full bg-slate-100"></div>
                    <div class="h-12 w-2/3 rounded-xl bg-slate-100"></div>
                    <div class="h-5 w-1/2 rounded bg-slate-100"></div>
                </div>

                <header v-else-if="job" class="max-w-4xl space-y-5">
                    <h1 class="text-3xl md:text-5xl font-extrabold leading-tight text-slate-900">{{ job.title }}</h1>
                    <JobMeta :job="job" />
                    <p v-if="job.summary" class="text-lg text-slate-600 leading-relaxed">{{ job.summary }}</p>
                    <a href="#apply" @click.prevent="scrollToForm"
                        class="lg:hidden inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-secondary text-white font-bold shadow-lg shadow-orange-200">
                        <Send class="w-4 h-4" /> {{ t('career.detail.apply_now') }}
                    </a>
                </header>
            </div>
        </section>

        <section class="px-6 pb-16 md:pb-24 max-w-7xl mx-auto min-h-[40vh]">
            <div v-if="notFound" class="bg-slate-50 border border-slate-100 rounded-[2rem] p-10 md:p-14 text-center">
                <span class="mx-auto mb-5 w-16 h-16 rounded-3xl bg-white text-slate-400 flex items-center justify-center shadow-sm">
                    <SearchX class="w-7 h-7" />
                </span>
                <p class="text-slate-600 text-lg mb-6">{{ t('career.detail.not_found') }}</p>
                <router-link to="/careers"
                    class="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-primary text-white font-bold hover:bg-primary-light transition">
                    {{ t('career.list.title') }} <ArrowRight class="w-4 h-4" />
                </router-link>
            </div>

            <div v-else-if="error" class="bg-slate-50 border border-slate-100 rounded-[2rem] p-10 text-center">
                <p class="text-slate-600 mb-5">{{ t('career.list.error') }}</p>
                <button type="button" @click="load"
                    class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white font-bold hover:bg-primary-light transition">
                    <RotateCw class="w-4 h-4" /> {{ t('career.list.retry') }}
                </button>
            </div>

            <div v-else-if="job" class="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12 items-start">
                <!-- Content -->
                <div class="lg:col-span-2 space-y-6">
                    <div v-if="job.description" :class="cardClass">
                        <h2 :class="headingClass">
                            <span :class="[iconClass, 'bg-sky-50 text-[#00AEEF]']"><FileText class="w-5 h-5" /></span>
                            {{ t('career.detail.about_role') }}
                        </h2>
                        <p class="text-slate-600 leading-relaxed whitespace-pre-line">{{ job.description }}</p>
                    </div>

                    <div v-if="responsibilities.length" :class="cardClass">
                        <h2 :class="headingClass">
                            <span :class="[iconClass, 'bg-sky-50 text-[#00AEEF]']"><ListChecks class="w-5 h-5" /></span>
                            {{ t('career.detail.responsibilities') }}
                        </h2>
                        <ul class="space-y-3">
                            <li v-for="(line, i) in responsibilities" :key="i" class="flex gap-3 text-slate-600 leading-relaxed">
                                <CheckCircle2 class="w-5 h-5 text-[#00AEEF] flex-shrink-0 mt-0.5" /> {{ line }}
                            </li>
                        </ul>
                    </div>

                    <div v-if="requirements.length" :class="cardClass">
                        <h2 :class="headingClass">
                            <span :class="[iconClass, 'bg-orange-50 text-[#F6A240]']"><GraduationCap class="w-5 h-5" /></span>
                            {{ t('career.detail.requirements') }}
                        </h2>
                        <ul class="space-y-3">
                            <li v-for="(line, i) in requirements" :key="i" class="flex gap-3 text-slate-600 leading-relaxed">
                                <CheckCircle2 class="w-5 h-5 text-[#F6A240] flex-shrink-0 mt-0.5" /> {{ line }}
                            </li>
                        </ul>
                    </div>

                    <div id="apply" class="scroll-mt-28">
                        <ApplyForm :job-id="job.id" :job-title="job.title" />
                    </div>
                </div>

                <!-- Overview -->
                <aside class="lg:sticky lg:top-28 order-first lg:order-none">
                    <div class="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 p-6 md:p-7">
                        <h2 class="text-lg font-black text-slate-900 mb-5">{{ t('career.detail.overview') }}</h2>
                        <dl class="space-y-4">
                            <div v-for="row in overview" :key="row.label" class="flex items-start gap-3">
                                <span class="w-10 h-10 rounded-xl bg-slate-50 text-slate-500 flex items-center justify-center flex-shrink-0">
                                    <component :is="row.icon" class="w-4 h-4" />
                                </span>
                                <div class="min-w-0">
                                    <dt class="text-[10px] font-black uppercase tracking-widest text-slate-400">{{ row.label }}</dt>
                                    <dd class="font-bold text-slate-800 break-words" :class="row.tone">{{ row.value }}</dd>
                                </div>
                            </div>
                        </dl>
                        <a href="#apply" @click.prevent="scrollToForm"
                            class="hidden lg:flex mt-7 w-full items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-secondary text-white font-bold shadow-lg shadow-orange-200 hover:bg-secondary-light hover:-translate-y-0.5 transition">
                            <Send class="w-4 h-4" /> {{ t('career.detail.apply_now') }}
                        </a>

                        <!-- Apply by email instead of the form -->
                        <div class="mt-6 pt-6 border-t border-slate-100 lg:mt-4 lg:pt-0 lg:border-0">
                            <p class="hidden lg:flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-slate-300 mb-4">
                                <span class="flex-1 h-px bg-slate-100"></span>{{ t('career.list.or') }}<span class="flex-1 h-px bg-slate-100"></span>
                            </p>
                            <p class="text-sm font-bold text-slate-800">{{ t('career.detail.or_email') }}</p>
                            <p class="text-sm text-slate-500 mt-1 leading-relaxed">
                                {{ t('career.detail.email_text') }}
                                <a :href="mailto" class="font-bold text-[#00AEEF] hover:underline break-all">{{ email }}</a>
                            </p>
                            <a :href="mailto"
                                class="mt-4 w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl border-2 border-slate-200 font-bold text-slate-700 hover:border-[#00AEEF] hover:text-[#00AEEF] transition">
                                <Mail class="w-4 h-4" /> {{ t('career.detail.email_button') }}
                            </a>
                        </div>
                    </div>
                </aside>
            </div>
        </section>

        <Footer />
    </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
    ArrowLeft, ArrowRight, Briefcase, Building2, CalendarClock, CalendarDays, CheckCircle2, FileText, GraduationCap,
    ListChecks, Mail, MapPin, RotateCw, SearchX, Send,
} from 'lucide-vue-next'
import Footer from '@/components/common/Footer.vue'
import JobMeta from '@/components/career/JobMeta.vue'
import ApplyForm from '@/components/career/ApplyForm.vue'
import { daysLeft, formatDay, formatTimestamp } from '@/components/career/dates'
import { getJob, toLines, ApiError } from '@/services/careerApi'

const { t, locale } = useI18n()
const route = useRoute()

const cardClass = 'bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 shadow-sm'
const headingClass = 'flex items-center gap-3 text-xl md:text-2xl font-black text-slate-900 mb-5'
const iconClass = 'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0'

const job = ref(null)
const loading = ref(true)
const notFound = ref(false)
const error = ref(false)

const responsibilities = computed(() => toLines(job.value?.responsibilities))
const requirements = computed(() => toLines(job.value?.requirements))

const overview = computed(() => {
    const j = job.value
    if (!j) return []
    const days = daysLeft(j.deadline)
    const urgent = days !== null && days >= 0 && days <= 14
    let deadline = t('career.list.no_deadline')
    if (j.deadline) {
        deadline = formatDay(j.deadline, locale.value)
        if (urgent) deadline += ` · ${days === 0 ? t('career.list.last_day') : `${days} ${t('career.list.days_left')}`}`
    }
    return [
        { label: t('career.detail.type'), value: t(`career.types.${j.employment_type}`), icon: Briefcase },
        j.department && { label: t('career.detail.department'), value: j.department, icon: Building2 },
        j.location && { label: t('career.detail.location'), value: j.location, icon: MapPin },
        { label: t('career.list.deadline'), value: deadline, icon: CalendarDays, tone: urgent ? '!text-[#F6A240]' : '' },
        j.created_at && { label: t('career.detail.posted'), value: formatTimestamp(j.created_at, locale.value), icon: CalendarClock },
    ].filter(Boolean)
})

// Same address as the footer and Contact page (editable in Page text → Navigation & footer).
const email = computed(() => t('common.footer.contact.email').trim())
const mailto = computed(() => {
    const subject = `${t('career.detail.email_subject')}: ${job.value?.title || ''}`
    return `mailto:${email.value}?subject=${encodeURIComponent(subject)}`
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
