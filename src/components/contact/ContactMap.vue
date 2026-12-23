<template>
    <div class="relative h-full min-h-[440px] bg-slate-100 overflow-hidden">
        <!-- Google's embed opens with a large place box in its top-left corner. The map is taller
             than its frame and shifted up, so that box stays out of view; Google's credits at
             the bottom remain visible. -->
        <iframe :title="t('contact.map.title')" class="absolute inset-x-0 bottom-0 w-full h-[calc(100%+220px)]"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3909.0136760852574!2d104.88050537452678!3d11.55087644443277!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x310951a275fc97d7%3A0x36a59bb7a8283904!2sPromoting%20Skills%20For%20Success%20(PSS)!5e0!3m2!1sen!2skh!4v1786955460635!5m2!1sen!2skh"
            style="border:0" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>

        <!-- Address card over the map (kept above Google's credits line) -->
        <div class="absolute inset-x-4 bottom-9 sm:inset-x-auto sm:left-5 sm:right-5 xl:right-auto xl:max-w-sm rounded-2xl bg-white/95 backdrop-blur shadow-[0_12px_30px_-12px_rgba(15,23,42,0.35)] ring-1 ring-slate-900/5 p-4 sm:p-5">
            <div class="flex items-start gap-3">
                <span class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0"><MapPin class="w-[18px] h-[18px]" /></span>
                <div class="min-w-0">
                    <p class="text-xs font-bold uppercase tracking-wider text-slate-400">{{ t('contact.map.title') }}</p>
                    <p class="mt-1 text-sm font-semibold text-slate-800 leading-snug">{{ address }}</p>
                </div>
            </div>
            <div class="mt-4 flex gap-2">
                <a :href="DIRECTIONS_URL" target="_blank" rel="noopener noreferrer"
                    class="flex-1 inline-flex items-center justify-center gap-2 px-3 h-10 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-700 transition whitespace-nowrap">
                    <Navigation class="w-4 h-4" /> {{ t('contact.methods.visit_action') }}
                </a>
                <a :href="MAP_URL" target="_blank" rel="noopener noreferrer" :aria-label="t('contact.map.open')" :title="t('contact.map.open')"
                    class="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition flex-shrink-0">
                    <ExternalLink class="w-4 h-4" />
                </a>
            </div>
        </div>
    </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { ExternalLink, MapPin, Navigation } from 'lucide-vue-next'
import { DIRECTIONS_URL, MAP_URL, useContact } from './contact'

const { t } = useI18n()
const { address } = useContact()
</script>
