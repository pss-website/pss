<template>
    <section class="relative overflow-hidden bg-gradient-to-b from-sky-50 via-white to-white">
        <!-- soft background shapes -->
        <div class="pointer-events-none absolute inset-0" aria-hidden="true">
            <div class="absolute -top-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-[#00AEEF]/10 blur-3xl"></div>
            <div class="absolute top-40 -left-32 w-[22rem] h-[22rem] rounded-full bg-orange-200/30 blur-3xl"></div>
            <div class="absolute inset-0 opacity-[0.35] [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"></div>
        </div>

        <div class="relative px-6 pt-32 pb-20 md:pt-40 md:pb-28 max-w-4xl mx-auto text-center animate-fade-in-up">
            <span class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-sky-100 shadow-sm text-[#00AEEF] font-bold uppercase tracking-[0.2em] text-[11px]">
                <span class="w-1.5 h-1.5 rounded-full bg-[#00AEEF]"></span>
                {{ t('contact.hero.eye_catching_title') }}
            </span>
            <h1 class="mt-6 text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight text-slate-900">
                {{ t('contact.hero.title_line1') }}
                <span class="text-[#00AEEF]">{{ t('contact.hero.title_line2') }}</span>
            </h1>
            <p class="mt-5 text-base md:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
                {{ t('contact.hero.subtitle') }}
            </p>
        </div>
    </section>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
const { t } = useI18n()
</script>
