<template>
    <div class="flex flex-wrap items-center gap-2 text-xs md:text-sm">
        <span class="px-3 py-1 rounded-full bg-sky-50 text-[#00AEEF] font-bold">
            {{ t(`career.types.${job.employment_type}`) }}
        </span>
        <span v-if="job.department" class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
            <Briefcase class="w-3.5 h-3.5" /> {{ job.department }}
        </span>
        <span v-if="job.location" class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
            <MapPin class="w-3.5 h-3.5" /> {{ job.location }}
        </span>
        <span class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-50 text-[#F6A240]"
            :class="urgent ? 'font-bold' : 'font-medium'">
            <CalendarDays class="w-3.5 h-3.5" />
            <template v-if="job.deadline">{{ t('career.list.deadline') }}: {{ formatDay(job.deadline, locale) }}</template>
            <template v-else>{{ t('career.list.no_deadline') }}</template>
            <template v-if="urgent"> · {{ days === 0 ? t('career.list.last_day') : `${days} ${t('career.list.days_left')}` }}</template>
        </span>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Briefcase, MapPin, CalendarDays } from 'lucide-vue-next'
import { daysLeft, formatDay } from './dates'

const props = defineProps({ job: { type: Object, required: true } })

const { t, locale } = useI18n()

const days = computed(() => daysLeft(props.job.deadline))
// Show how many days are left during the last two weeks.
const urgent = computed(() => days.value !== null && days.value >= 0 && days.value <= 14)
</script>
