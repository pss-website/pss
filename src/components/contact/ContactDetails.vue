<template>
    <!-- Four ways to reach PSS in one panel, each section a one-tap action. -->
    <section class="relative px-6 -mt-10 md:-mt-14 max-w-7xl mx-auto" :aria-label="t('contact.methods.title')">
        <div class="rounded-3xl bg-white border border-slate-200/70 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.28)] overflow-hidden
                    grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[0.85fr_1.3fr_1.45fr_1fr]
                    divide-y divide-slate-100 sm:divide-y-0 xl:divide-x">
            <a v-for="(m, i) in methods" :key="m.id" :href="m.href" :target="m.external ? '_blank' : undefined"
                :rel="m.external ? 'noopener noreferrer' : undefined" :title="m.value"
                class="group relative flex flex-col p-6 xl:p-7 hover:bg-slate-50/80 transition focus:outline-none focus-visible:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00AEEF]/40"
                :class="cellBorder(i)">
                <span class="flex items-center gap-3">
                    <span class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition" :class="m.tone">
                        <component :is="m.icon" class="w-[18px] h-[18px]" />
                    </span>
                    <span class="text-xs font-bold uppercase tracking-wider text-slate-400">{{ m.title }}</span>
                </span>
                <span class="mt-4 text-[15px] font-semibold text-slate-900 leading-relaxed [overflow-wrap:anywhere]">{{ m.value }}</span>
                <span class="mt-auto pt-4 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 group-hover:text-[#00AEEF] transition">
                    {{ m.action }}
                    <ArrowRight class="w-4 h-4 transition group-hover:translate-x-1" />
                </span>
            </a>
        </div>
    </section>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-vue-next'
import FacebookIcon from '@/components/common/FacebookIcon.vue'
import { DIRECTIONS_URL, telHref, useContact } from './contact'

const { t } = useI18n()
const { email, phone, address, facebookUrl, facebookLabel } = useContact()

// Lines between sections in the 2-column (tablet) layout; on wide screens "divide-x" draws them.
const cellBorder = (i) => [
    i % 2 === 1 && 'sm:border-l sm:border-slate-100 xl:border-l-0',
    i > 1 && 'sm:border-t sm:border-slate-100 xl:border-t-0',
]

const methods = computed(() => [
    { id: 'phone', icon: Phone, title: t('contact.methods.call'), value: phone.value, action: t('contact.methods.call_action'), href: telHref(phone.value), tone: 'bg-sky-50 text-[#00AEEF] group-hover:bg-[#00AEEF] group-hover:text-white' },
    { id: 'email', icon: Mail, title: t('contact.methods.email'), value: email.value, action: t('contact.methods.email_action'), href: `mailto:${email.value}`, tone: 'bg-orange-50 text-orange-500 group-hover:bg-orange-500 group-hover:text-white' },
    { id: 'visit', icon: MapPin, title: t('contact.methods.visit'), value: address.value, action: t('contact.methods.visit_action'), href: DIRECTIONS_URL, external: true, tone: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white' },
    { id: 'facebook', icon: FacebookIcon, title: t('contact.methods.facebook'), value: facebookLabel.value, action: t('contact.methods.facebook_action'), href: facebookUrl.value, external: true, tone: 'bg-blue-50 text-[#1877F2] group-hover:bg-[#1877F2] group-hover:text-white' },
])
</script>
