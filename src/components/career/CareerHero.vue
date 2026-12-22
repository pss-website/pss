<template>
    <section class="relative overflow-hidden">
        <!-- Soft background shapes -->
        <div class="absolute -top-32 -right-32 w-[32rem] h-[32rem] rounded-full bg-sky-50 -z-10" aria-hidden="true"></div>
        <div class="absolute top-1/2 -left-40 w-80 h-80 rounded-full bg-orange-50/70 -z-10" aria-hidden="true"></div>

        <div class="px-6 pt-28 pb-16 md:pt-36 md:pb-24 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div class="text-center lg:text-left animate-fade-in-up">
                <span class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-50 text-[#00AEEF] font-bold uppercase tracking-[0.25em] text-[10px] md:text-xs mb-6">
                    <Sparkles class="w-3.5 h-3.5" /> {{ t('career.hero.eye_catching_title') }}
                </span>
                <h1 class="text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-extrabold leading-tight mb-6 text-slate-900">
                    {{ t('career.hero.title_line1') }} <br />
                    <span class="text-[#00AEEF]">{{ t('career.hero.title_line2') }}</span>
                </h1>
                <p class="text-base md:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0 mb-8">
                    {{ t('career.hero.subtitle') }}
                </p>
                <a href="#open-positions" @click.prevent="scrollToJobs"
                    class="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-secondary text-white font-bold shadow-lg shadow-orange-200 hover:bg-secondary-light hover:-translate-y-0.5 transition">
                    {{ t('career.hero.cta') }} <ArrowDown class="w-4 h-4" />
                </a>
            </div>

            <div class="relative max-w-xl mx-auto w-full lg:pl-6">
                <img :src="$asset(mainImage)" alt="" class="w-full aspect-[4/3] object-cover rounded-[2rem] md:rounded-[2.5rem] shadow-2xl shadow-slate-200" />
                <img :src="$asset(sideImage)" alt=""
                    class="hidden sm:block absolute -bottom-10 -left-4 lg:-left-6 w-44 md:w-52 aspect-[4/3] object-cover rounded-3xl border-[6px] border-white shadow-xl" />

                <div v-if="count !== null"
                    class="absolute -top-6 right-4 md:-right-4 bg-white rounded-3xl shadow-xl shadow-slate-200/70 px-5 py-4 flex items-center gap-3">
                    <span class="w-11 h-11 rounded-2xl bg-sky-50 text-[#00AEEF] flex items-center justify-center">
                        <Briefcase class="w-5 h-5" />
                    </span>
                    <span>
                        <span class="block text-2xl font-black text-slate-900 leading-none">{{ count }}</span>
                        <span class="block text-xs font-bold text-slate-500 mt-1">{{ t('career.hero.open_label') }}</span>
                    </span>
                </div>
            </div>
        </div>
    </section>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { ArrowDown, Briefcase, Sparkles } from 'lucide-vue-next'
import mainImage from '@/assets/images/support_program/MENTORING.png'
import sideImage from '@/assets/images/impact/IMPACT (2).png'

defineProps({
    count: { type: Number, default: null }, // open positions, once loaded
})
const { t } = useI18n()

function scrollToJobs() {
    document.getElementById('open-positions')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>
