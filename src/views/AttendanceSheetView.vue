<template>
    <div class="sheet-page min-h-screen bg-slate-200/70 text-slate-900">
        <!-- Toolbar (not printed) -->
        <div class="no-print sticky top-0 z-20 bg-slate-900 text-white shadow-lg">
            <div class="max-w-[297mm] mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
                <router-link :to="{ name: 'checkin', params: { slug } }" class="inline-flex items-center gap-1.5 text-sm font-bold text-white/80 hover:text-white">
                    <ArrowLeft class="w-4 h-4" /> Check-in
                </router-link>
                <span v-if="data" class="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-xs font-bold" :title="liveError ? 'Could not update: will try again' : 'Updates by itself when people check in'">
                    <span class="relative flex w-2 h-2">
                        <span v-if="!liveError" class="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75"></span>
                        <span class="relative w-2 h-2 rounded-full" :class="liveError ? 'bg-amber-400' : 'bg-emerald-400'"></span>
                    </span>
                    {{ liveError ? 'Offline' : 'Live' }} <span class="text-white/50 font-semibold tabular-nums">· {{ updatedAt }}</span>
                </span>
                <label class="ml-auto inline-flex items-center gap-2 text-xs font-bold text-white/70">
                    Empty rows for walk-ins
                    <select v-model.number="blankRows" class="rounded-lg bg-white/10 px-2 py-1 text-white">
                        <option v-for="n in [0, 5, 10, 20, 30]" :key="n" :value="n" class="text-slate-900">{{ n }}</option>
                    </select>
                </label>
                <button type="button" :disabled="!data" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F6A240] text-white text-sm font-black disabled:opacity-50" @click="print">
                    <Printer class="w-4 h-4" /> Print / Save as PDF
                </button>
                <p class="basis-full text-xs text-white/60">This sheet has personal details (phone numbers): keep the paper safe and shred it after the event.</p>
            </div>
        </div>

        <p v-if="state === 'loading'" class="no-print py-24 text-center text-slate-500 font-bold">…</p>
        <div v-else-if="state === 'denied'" class="no-print py-24 text-center">
            <p class="font-bold text-slate-700">Open the check-in screen and enter the PIN first.</p>
            <router-link :to="{ name: 'checkin', params: { slug } }" class="mt-3 inline-block font-bold text-[#00AEEF] underline">Go to check-in</router-link>
        </div>
        <p v-else-if="state === 'error'" class="no-print py-24 text-center text-slate-600 font-bold">This event was not found.</p>

        <article v-else class="sheet mx-auto my-8 bg-white shadow-2xl">
            <header class="flex items-center gap-4 pb-3">
                <img :src="logo" alt="" class="w-12 h-12 object-contain" />
                <div class="flex-1 min-w-0">
                    <p class="text-[13pt] font-black leading-tight">Promoting Skills for Success</p>
                    <p class="text-[8.5pt] font-semibold text-slate-500">A Gateway for Life · www.promotingskillsforsuccess.org</p>
                </div>
                <p class="text-[9pt] font-black uppercase tracking-[0.3em] text-[#00AEEF]">Attendance sheet</p>
            </header>
            <div class="brand-bar h-[3px] rounded-full mb-4"></div>

            <div class="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
                <div class="min-w-0">
                    <h1 class="text-[17pt] font-black leading-tight">{{ data.event.title.en }}</h1>
                    <p class="mt-1 text-[9.5pt] text-slate-600">
                        <span class="font-bold">{{ dateRange(data.event, 'en') }}</span>
                        <template v-if="timeRange(data.event)"> · {{ timeRange(data.event) }}</template>
                        <template v-if="data.event.location"> · {{ data.event.location }}</template>
                    </p>
                </div>
                <p class="text-[9pt] text-slate-500">Registered: <strong class="text-slate-900">{{ data.people.length }}</strong>
                    · Already checked in: <strong class="text-slate-900">{{ data.people.filter((p) => p.attended).length }}</strong></p>
            </div>

            <table class="mt-4 w-full border-collapse text-[9pt]">
                <thead>
                    <tr class="text-left text-[7.5pt] font-black uppercase tracking-wider text-slate-600 bg-slate-100">
                        <th class="cell w-[8mm] text-center">#</th>
                        <th class="cell">Full name</th>
                        <th class="cell w-[14mm]">Gender</th>
                        <th class="cell">Organisation / institution</th>
                        <th class="cell w-[32mm]">Position / role</th>
                        <th class="cell w-[28mm]">Phone</th>
                        <th class="cell w-[17mm]">Code</th>
                        <th class="cell w-[10mm] text-center">In</th>
                        <th class="cell w-[42mm]">Signature</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="(p, i) in data.people" :key="p.code" class="row" :class="fresh.has(p.code) && 'fresh'">
                        <td class="cell text-center text-slate-400 tabular-nums">{{ i + 1 }}</td>
                        <td class="cell font-bold">{{ p.name }}</td>
                        <td class="cell">{{ GENDER[p.gender] || '' }}</td>
                        <td class="cell">{{ p.organisation }}</td>
                        <td class="cell">{{ p.position }}</td>
                        <td class="cell tabular-nums whitespace-nowrap">{{ p.phone }}</td>
                        <td class="cell font-mono font-bold">{{ p.code }}</td>
                        <td class="cell text-center"><span class="box" :class="p.attended && 'on'">{{ p.attended ? '✓' : '' }}</span></td>
                        <td class="cell"></td>
                    </tr>
                    <tr v-for="n in blankRows" :key="`b${n}`" class="row">
                        <td class="cell text-center text-slate-300 tabular-nums">{{ data.people.length + n }}</td>
                        <td v-for="c in 6" :key="c" class="cell"></td>
                        <td class="cell text-center"><span class="box"></span></td>
                        <td class="cell"></td>
                    </tr>
                </tbody>
            </table>

            <footer class="mt-6 pt-2 border-t border-slate-200 flex flex-wrap justify-between gap-2 text-[7.5pt] text-slate-400">
                <span>Promoting Skills for Success · info@promotingskillsforsuccess.org</span>
                <span>Printed {{ printed }}</span>
            </footer>
        </article>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Printer } from 'lucide-vue-next'
import { ApiError, checkin, onCheckinChange } from '@/services/checkinApi'
import { dateRange, timeRange } from '@/components/events/events'
import logo from '@/assets/images/pss_logo.png'

const route = useRoute()
const slug = computed(() => route.params.slug)
const GENDER = { male: 'M', female: 'F', other: 'Other' }

const data = ref(null)
const state = ref('loading')
const blankRows = ref(10)
const printed = new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

const print = () => window.print()
const oldTitle = document.title

// Live: the sheet follows the check-in screen without reloading the page. A check-in in another tab
// of this browser shows at once; check-ins from other phones within a few seconds.
const updatedAt = ref('')
const liveError = ref(false)
const fresh = reactive(new Set()) // codes that just arrived: highlighted for a moment
const clock = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
let busy = false
async function load(quiet = false) {
    if (busy) return
    busy = true
    try {
        const next = await checkin.sheet(slug.value)
        if (data.value) {
            const before = new Set(data.value.people.filter((p) => p.attended).map((p) => p.code))
            for (const p of next.people) {
                if (p.attended && !before.has(p.code)) {
                    fresh.add(p.code)
                    setTimeout(() => fresh.delete(p.code), 4000)
                }
            }
        }
        data.value = next
        state.value = 'ready'
        liveError.value = false
        updatedAt.value = clock()
        document.title = `Attendance sheet - ${next.event.title.en}`
    } catch (e) {
        if (!quiet) state.value = e instanceof ApiError && e.status === 401 ? 'denied' : 'error'
        else liveError.value = true
    } finally {
        busy = false
    }
}
const refresh = () => { if (state.value === 'ready' && !document.hidden) load(true) }
let timer = 0
let stopChannel = () => {}
onMounted(() => {
    load()
    timer = setInterval(refresh, 5000)
    stopChannel = onCheckinChange(slug.value, refresh)
    document.addEventListener('visibilitychange', refresh)
})
onBeforeUnmount(() => {
    clearInterval(timer)
    stopChannel()
    document.removeEventListener('visibilitychange', refresh)
    document.title = oldTitle
})
</script>

<style scoped>
@media screen {
    .row.fresh td {
        animation: fresh 4s ease-out;
    }
}
@keyframes fresh {
    0%, 40% { background: #d1fae5; }
    100% { background: transparent; }
}
.sheet {
    width: 297mm;
    min-height: 210mm;
    padding: 12mm 12mm 10mm;
}
.brand-bar {
    background: linear-gradient(90deg, #00aeef 0%, #00aeef 55%, #f6a240 55%, #f6a240 100%);
}
.cell {
    border: 1px solid #cbd5e1;
    padding: 0 2mm;
    height: 9mm;
    vertical-align: middle;
}
thead .cell {
    height: 8mm;
}
.box {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 4.2mm;
    height: 4.2mm;
    border: 1.2px solid #94a3b8;
    border-radius: 1mm;
    font-size: 8pt;
    font-weight: 900;
    line-height: 1;
}
.box.on {
    background: #10b981;
    border-color: #10b981;
    color: #fff;
}
@media screen and (max-width: 1150px) {
    .sheet {
        width: 100%;
        min-height: 0;
        margin: 0;
        padding: 6mm;
        overflow-x: auto;
    }
}
</style>

<style>
@media print {
    @page sheet {
        size: A4 landscape;
        margin: 10mm;
        @bottom-right {
            content: counter(page) ' / ' counter(pages);
            font-size: 8pt;
            color: #94a3b8;
        }
    }
    html, body {
        background: #fff !important;
    }
    /* the site wrapper is a screen tall: without this the PDF gets an empty last page */
    body:has(.sheet-page) .min-h-screen {
        min-height: 0 !important;
    }
    /* everything prints on this page size, so no stray default-size page is added */
    body:has(.sheet-page) {
        page: sheet;
    }
    .sheet-page .no-print {
        display: none !important;
    }
    .sheet-page {
        background: #fff !important;
        min-height: 0 !important;
    }
    .sheet-page .sheet {
        page: sheet;
        width: auto;
        min-height: 0;
        margin: 0;
        padding: 0;
        box-shadow: none;
    }
    .sheet-page * {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }
    .sheet-page .row {
        break-inside: avoid;
    }
    .sheet-page thead {
        display: table-header-group;
    }
}
</style>
