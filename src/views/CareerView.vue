<template>
    <div class="bg-white text-slate-800 font-sans selection:bg-sky-100 selection:text-sky-900 overflow-x-hidden">
        <CareerHero :count="loading || error ? null : jobs.length" />

        <!-- ============ Open positions ============ -->
        <section id="open-positions" class="scroll-mt-28 px-6 max-w-7xl mx-auto py-12 md:py-16 min-h-[30vh]">
            <div class="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
                <div>
                    <h2 class="text-3xl md:text-4xl font-black text-slate-900">{{ t('career.list.title') }}</h2>
                    <p class="text-slate-600 mt-2">{{ t('career.list.subtitle') }}</p>
                </div>
                <div v-if="types.length > 1" class="flex flex-wrap gap-2" role="tablist">
                    <button v-for="type in ['all', ...types]" :key="type" type="button" role="tab" :aria-selected="typeFilter === type"
                        class="px-4 py-2 rounded-full text-sm font-bold border transition"
                        :class="typeFilter === type ? 'bg-[#00AEEF] border-[#00AEEF] text-white shadow-md shadow-sky-100' : 'bg-white border-slate-200 text-slate-600 hover:border-[#00AEEF] hover:text-[#00AEEF]'"
                        @click="typeFilter = type">
                        {{ type === 'all' ? t('career.list.all') : t(`career.types.${type}`) }}
                        <span class="ml-1 font-medium opacity-70">{{ type === 'all' ? jobs.length : jobs.filter((j) => j.employment_type === type).length }}</span>
                    </button>
                </div>
            </div>

            <!-- Loading -->
            <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 gap-6" :aria-label="t('career.list.loading')" aria-busy="true">
                <div v-for="n in 2" :key="n" class="rounded-[2rem] border border-slate-100 p-7 space-y-4 animate-pulse">
                    <div class="flex justify-between"><div class="w-12 h-12 rounded-2xl bg-slate-100"></div><div class="w-20 h-6 rounded-full bg-slate-100"></div></div>
                    <div class="h-6 w-2/3 rounded-lg bg-slate-100"></div>
                    <div class="h-4 w-full rounded bg-slate-100"></div>
                    <div class="h-4 w-4/5 rounded bg-slate-100"></div>
                </div>
            </div>

            <!-- Error -->
            <div v-else-if="error" class="bg-slate-50 border border-slate-100 rounded-[2rem] p-10 text-center">
                <span class="mx-auto mb-4 w-14 h-14 rounded-2xl bg-white text-slate-400 flex items-center justify-center shadow-sm">
                    <WifiOff class="w-6 h-6" />
                </span>
                <p class="text-slate-600 mb-5">{{ t('career.list.error') }}</p>
                <button type="button" @click="load"
                    class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white font-bold hover:bg-primary-light transition">
                    <RotateCw class="w-4 h-4" /> {{ t('career.list.retry') }}
                </button>
            </div>

            <!-- No jobs -->
            <div v-else-if="!jobs.length" class="bg-slate-50 border border-slate-100 rounded-[2rem] md:rounded-[3rem] p-10 md:p-14 text-center">
                <span class="mx-auto mb-5 w-16 h-16 rounded-3xl bg-white text-[#00AEEF] flex items-center justify-center shadow-sm">
                    <SearchX class="w-7 h-7" />
                </span>
                <h3 class="text-xl md:text-2xl font-black text-slate-800 mb-2">{{ t('career.list.empty_title') }}</h3>
                <p class="text-slate-600 mb-7 max-w-lg mx-auto">{{ t('career.list.empty_text') }}</p>
                <router-link to="/contact"
                    class="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-secondary text-white font-bold hover:bg-secondary-light transition">
                    {{ t('common.navbar.contact') }} <ArrowRight class="w-4 h-4" />
                </router-link>
            </div>

            <!-- Jobs -->
            <ul v-else class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <li v-for="job in visibleJobs" :key="job.id">
                    <router-link :to="{ name: 'career-detail', params: { id: job.id } }"
                        class="group h-full flex flex-col bg-white border border-slate-100 rounded-[2rem] p-6 md:p-7 shadow-sm hover:shadow-xl hover:shadow-sky-100/60 hover:-translate-y-1 hover:border-sky-100 transition-all duration-300">
                        <div class="flex items-start justify-between gap-4">
                            <span class="w-12 h-12 rounded-2xl bg-sky-50 text-[#00AEEF] flex items-center justify-center group-hover:bg-[#00AEEF] group-hover:text-white transition-colors">
                                <Briefcase class="w-5 h-5" />
                            </span>
                            <span class="px-3 py-1 rounded-full bg-sky-50 text-[#00AEEF] text-xs font-bold">
                                {{ t(`career.types.${job.employment_type}`) }}
                            </span>
                        </div>

                        <h3 class="mt-5 text-xl md:text-2xl font-black text-slate-900 group-hover:text-[#00AEEF] transition-colors">
                            {{ job.title }}
                        </h3>
                        <p v-if="job.summary" class="mt-2 text-slate-600 leading-relaxed line-clamp-2">{{ job.summary }}</p>

                        <div class="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
                            <span v-if="job.department" class="inline-flex items-center gap-1.5"><Building2 class="w-4 h-4" /> {{ job.department }}</span>
                            <span v-if="job.location" class="inline-flex items-center gap-1.5"><MapPin class="w-4 h-4" /> {{ job.location }}</span>
                        </div>

                        <div class="mt-auto pt-6">
                            <div class="pt-5 border-t border-slate-100 flex items-center justify-between gap-4">
                                <span class="inline-flex items-center gap-1.5 text-sm" :class="isUrgent(job) ? 'text-[#F6A240] font-bold' : 'text-slate-500'">
                                    <CalendarDays class="w-4 h-4" /> {{ deadlineLabel(job) }}
                                </span>
                                <span class="inline-flex items-center gap-2 text-[#00AEEF] font-bold whitespace-nowrap text-sm">
                                    {{ t('career.list.view_details') }}
                                    <ArrowRight class="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </span>
                            </div>
                        </div>
                    </router-link>
                </li>
            </ul>
        </section>

        <!-- ============ Why PSS ============ -->
        <section class="bg-slate-50 py-16 md:py-24">
            <div class="px-6 max-w-7xl mx-auto">
                <div class="text-center max-w-2xl mx-auto mb-12">
                    <span class="text-[#00AEEF] font-bold uppercase tracking-[0.3em] text-[10px] md:text-xs mb-3 block">{{ t('career.why.eyebrow') }}</span>
                    <h2 class="text-3xl md:text-4xl font-black text-slate-900">{{ t('career.why.title') }}</h2>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div v-for="item in WHY" :key="item.id" class="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm">
                        <span class="w-14 h-14 rounded-2xl flex items-center justify-center mb-6" :class="item.tone">
                            <component :is="item.icon" class="w-6 h-6" />
                        </span>
                        <h3 class="text-xl font-black text-slate-900 mb-2">{{ t(`career.why.${item.id}_title`) }}</h3>
                        <p class="text-slate-600 leading-relaxed">{{ t(`career.why.${item.id}_text`) }}</p>
                    </div>
                </div>
            </div>
        </section>

        <!-- ============ Contact call to action ============ -->
        <section class="px-6 max-w-7xl mx-auto py-16 md:py-24">
            <div class="relative overflow-hidden rounded-[2rem] md:rounded-[3rem] bg-gradient-to-br from-[#00AEEF] to-sky-700 px-8 py-12 md:px-16 md:py-16 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-8">
                <span class="absolute -top-20 -right-10 w-64 h-64 rounded-full bg-white/10" aria-hidden="true"></span>
                <span class="absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-white/5" aria-hidden="true"></span>
                <div class="relative max-w-2xl">
                    <h2 class="text-2xl md:text-4xl font-black mb-3">{{ t('career.cta.title') }}</h2>
                    <p class="text-white/85 text-base md:text-lg leading-relaxed">{{ t('career.cta.text') }}</p>
                    <p class="text-white/85 text-sm md:text-base leading-relaxed mt-3"><Mail class="inline w-4 h-4 mr-1 -mt-0.5" />{{ t('career.detail.email_text') }}
                        <a :href="`mailto:${email}?subject=${encodeURIComponent(t('career.detail.email_subject'))}`" class="font-bold text-white underline underline-offset-4 decoration-white/40 hover:decoration-white break-all">{{ email }}</a></p>
                </div>
                <router-link to="/contact"
                    class="relative inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white text-[#00AEEF] font-bold shadow-lg hover:-translate-y-0.5 transition whitespace-nowrap">
                    <MessageCircle class="w-4 h-4" /> {{ t('common.navbar.contact') }}
                </router-link>
            </div>
        </section>

        <Footer />
    </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    ArrowRight, Briefcase, Building2, CalendarDays, HeartHandshake, Mail, MapPin, MessageCircle, RotateCw, SearchX, TrendingUp, Users, WifiOff,
} from 'lucide-vue-next'
import Footer from '@/components/common/Footer.vue'
import CareerHero from '@/components/career/CareerHero.vue'
import { daysLeft, formatDay } from '@/components/career/dates'
import { listJobs } from '@/services/careerApi'

const { t, locale } = useI18n()

// Same address as the footer (editable in Page text → Navigation & footer).
const email = computed(() => t('common.footer.contact.email').trim())

const WHY = [
    { id: 'impact', icon: HeartHandshake, tone: 'bg-orange-50 text-[#F6A240]' },
    { id: 'growth', icon: TrendingUp, tone: 'bg-sky-50 text-[#00AEEF]' },
    { id: 'team', icon: Users, tone: 'bg-green-50 text-green-600' },
]

const jobs = ref([])
const loading = ref(true)
const error = ref(false)
const typeFilter = ref('all')

const types = computed(() => [...new Set(jobs.value.map((j) => j.employment_type))])
const visibleJobs = computed(() => jobs.value.filter((j) => typeFilter.value === 'all' || j.employment_type === typeFilter.value))

const isUrgent = (job) => { const d = daysLeft(job.deadline); return d !== null && d >= 0 && d <= 14 }
function deadlineLabel(job) {
    if (!job.deadline) return t('career.list.no_deadline')
    const d = daysLeft(job.deadline)
    if (d === 0) return t('career.list.last_day')
    if (isUrgent(job)) return `${d} ${t('career.list.days_left')}`
    return `${t('career.list.deadline')}: ${formatDay(job.deadline, locale.value)}`
}

async function load() {
    loading.value = true
    error.value = false
    try {
        jobs.value = await listJobs()
    } catch {
        error.value = true
    } finally {
        loading.value = false
    }
}

onMounted(load)
</script>
