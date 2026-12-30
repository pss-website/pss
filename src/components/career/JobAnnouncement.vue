<template>
    <!-- Announcement description: a card with a border in the PSS colours -->
    <section class="announcement relative overflow-hidden rounded-3xl p-6 md:p-9 shadow-panel" aria-labelledby="announcement-title">
        <!-- Decoration: soft rings behind the corner -->
        <svg class="pointer-events-none absolute -top-16 -right-16 w-36 h-36 md:-top-20 md:-right-20 md:w-56 md:h-56 text-[#00AEEF]" viewBox="0 0 200 200" fill="none" stroke="currentColor" aria-hidden="true">
            <circle cx="100" cy="100" r="40" stroke-opacity="0.22" />
            <circle cx="100" cy="100" r="62" stroke-opacity="0.15" />
            <circle cx="100" cy="100" r="84" stroke-opacity="0.09" />
        </svg>

        <header class="relative flex items-center gap-4 mb-6">
            <span class="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#00AEEF] to-sky-700 text-white shadow-lg shadow-sky-500/25 flex items-center justify-center flex-shrink-0">
                <Megaphone class="w-[22px] h-[22px]" aria-hidden="true" />
            </span>
            <div class="min-w-0">
                <h2 id="announcement-title" class="text-lg md:text-xl font-black leading-snug text-slate-900">{{ t('career.detail.announcement') }}</h2>
                <span class="mt-2 flex gap-1" aria-hidden="true">
                    <span class="h-1 w-10 rounded-full bg-[#00AEEF]"></span><span class="h-1 w-3 rounded-full bg-[#F6A240]"></span>
                </span>
            </div>
        </header>

        <JobContent :groups="groups" accent="#00AEEF" class="relative" :class="{ 'has-lead': !groups[0].title }" />
    </section>
</template>

<script setup>
import { Megaphone } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import JobContent from './JobContent.vue'

defineProps({ groups: { type: Array, required: true } })
const { t } = useI18n()
</script>

<style scoped>
.announcement {
    border: 1.5px solid transparent;
    background:
        linear-gradient(135deg, #f0f9ff 0%, #ffffff 45%, #fffaf3 100%) padding-box,
        linear-gradient(135deg, #00aeef 0%, #bae6fd 45%, #f6a240 100%) border-box;
}
/* The opening paragraph is a little larger and darker, when the text has more than one */
.has-lead :deep(.job-group:first-child .job-body > p:first-child:not(:last-child)) {
    font-size: 1.0625rem;
    line-height: 1.75;
    color: #334155;
}
</style>
