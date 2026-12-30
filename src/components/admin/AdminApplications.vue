<template>
    <section class="space-y-5">
        <!-- ============ Jobs: one card each, always within the page ============ -->
        <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3" role="group" aria-label="Filter by job">
            <button v-for="j in visibleCards" :key="j.id ?? 'all'" type="button" :aria-pressed="job === j.id" :title="j.title"
                class="min-w-0 rounded-2xl border bg-white px-4 py-3.5 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                :class="job === j.id ? 'border-primary ring-1 ring-primary' : 'border-slate-200/70 hover:border-slate-300 hover:shadow-sm'"
                @click="job = j.id">
                <span class="block text-sm font-bold truncate" :class="job === j.id ? 'text-primary-dark' : 'text-slate-700'">{{ j.title }}</span>
                <span class="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <span class="text-xs text-slate-500"><b class="text-xl font-black text-slate-900 mr-1">{{ j.total }}</b>{{ j.total === 1 ? 'candidate' : 'candidates' }}</span>
                    <span v-if="j.fresh" class="px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 text-[11px] font-bold">{{ j.fresh }} new</span>
                </span>
            </button>
            <button v-if="jobCards.length > MAX_CARDS" type="button" :aria-expanded="allCards"
                class="rounded-2xl border border-dashed border-slate-300 px-4 py-3.5 text-sm font-bold text-slate-600 hover:border-primary hover:text-primary-dark hover:bg-white transition inline-flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                @click="allCards = !allCards">
                {{ allCards ? 'Show less' : `${jobCards.length - visibleCards.length} more job${jobCards.length - visibleCards.length === 1 ? '' : 's'}` }}
                <ChevronDown class="w-4 h-4 transition" :class="allCards && 'rotate-180'" />
            </button>
        </div>

        <!-- ============ Filters ============ -->
        <div class="bg-white rounded-[1.5rem] border border-slate-200/70">
            <div class="p-4 flex flex-wrap items-center gap-3">
                <div class="relative flex-1 min-w-[230px]">
                    <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input v-model="search" type="search" aria-label="Search candidates" placeholder="Search name, email, phone or cover letter..." :class="[fieldClass, 'w-full pl-10']" />
                </div>
                <select v-model="period" aria-label="Date received" :class="fieldClass">
                    <option value="any">Any date</option>
                    <option value="1">Today</option>
                    <option value="7">Last 7 days</option>
                    <option value="30">Last 30 days</option>
                </select>
                <select v-model="sort" aria-label="Sort by" :class="fieldClass">
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="name">Name A–Z</option>
                </select>
            </div>
            <div class="px-3 py-2.5 border-t border-slate-100 flex flex-wrap gap-1" role="group" aria-label="Filter by status">
                <button v-for="s in ['all', ...STATUS_IDS]" :key="s" type="button" :aria-pressed="status === s"
                    class="px-3 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    :class="status === s ? 'bg-sky-50 text-primary-dark' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'" @click="status = s">
                    <span v-if="s !== 'all'" class="w-2 h-2 rounded-full" :class="STATUS[s].dot"></span>
                    {{ s === 'all' ? 'All' : STATUS[s].label }}
                    <span class="min-w-6 px-1.5 py-0.5 rounded-full text-[11px] text-center"
                        :class="status === s ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500'">{{ statusCounts[s] }}</span>
                </button>
            </div>
        </div>

        <!-- ============ Loading / nothing found ============ -->
        <div v-if="loading && !applications.length" class="bg-white rounded-[1.5rem] border border-slate-200/70 p-12 flex justify-center text-slate-400" role="status" aria-label="Loading">
            <LoaderCircle class="w-6 h-6 animate-spin" />
        </div>
        <div v-else-if="!list.length" class="bg-white rounded-[1.5rem] border border-slate-200/70 p-12 text-center">
            <span class="mx-auto w-14 h-14 rounded-2xl bg-sky-50 text-primary flex items-center justify-center mb-4">
                <component :is="applications.length ? SearchX : Inbox" class="w-6 h-6" />
            </span>
            <p class="font-bold text-slate-900">{{ applications.length ? 'No candidates match these filters' : 'No applications yet' }}</p>
            <p class="text-sm text-slate-500 mt-1">{{ applications.length ? 'Try another job, status or search.' : 'Applications sent from the Careers page appear here.' }}</p>
            <button v-if="applications.length && filtered" type="button" :class="[ghostBtn, 'mt-5']" @click="clearFilters">Clear filters</button>
        </div>

        <div v-else class="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] gap-5 items-start">
            <!-- ============ Candidates ============ -->
            <div class="bg-white rounded-[1.5rem] border border-slate-200/70 overflow-hidden lg:sticky lg:top-24">
                <form v-if="picked.length" class="px-4 min-h-14 py-2 flex flex-wrap items-center gap-2 border-b border-sky-100 bg-sky-50/70 text-sm" aria-label="Selected candidates" @submit.prevent="movePicked">
                    <input type="checkbox" :class="checkClass" :checked="picked.length === list.length" :indeterminate="picked.length < list.length" aria-label="Select all" @change="pickAll" />
                    <span class="font-bold text-slate-900 mr-auto" role="status">{{ picked.length }} selected</span>
                    <select v-model="moveTo" aria-label="Move selected to" class="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40">
                        <option value="" disabled>Move to...</option>
                        <option v-for="s in STATUS_IDS" :key="s" :value="s">{{ STATUS[s].label }}</option>
                    </select>
                    <button type="submit" :disabled="!moveTo || busy" class="h-9 px-3 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary-light transition disabled:opacity-40">Move</button>
                    <button type="button" class="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-white transition" title="Cancel selection" aria-label="Cancel selection" @click="unpick"><X class="w-4 h-4" /></button>
                </form>
                <div v-else class="px-4 h-14 flex items-center gap-3 border-b border-slate-100 text-xs text-slate-500">
                    <input type="checkbox" :class="checkClass" :checked="false" aria-label="Select all" title="Select all" @change="pickAll" />
                    <span role="status" class="mr-auto"><b class="text-slate-900">{{ list.length }}</b> {{ list.length === 1 ? 'candidate' : 'candidates' }}</span>
                    <button v-if="filtered" type="button" class="inline-flex items-center gap-1 font-bold text-primary-dark hover:underline" @click="clearFilters">
                        <X class="w-3.5 h-3.5" /> Clear filters
                    </button>
                </div>
                <ul ref="listEl" class="divide-y divide-slate-100 lg:max-h-[calc(100vh-10rem)] overflow-y-auto" @keydown="onListKey">
                    <li v-for="app in list.slice(0, shown)" :key="app.id" class="relative flex items-stretch transition"
                        :class="selected?.id === app.id ? 'lg:bg-sky-50/80' : 'hover:bg-slate-50'">
                        <span v-if="selected?.id === app.id" class="hidden lg:block absolute left-0 inset-y-2 w-1 rounded-r-full bg-primary" aria-hidden="true"></span>
                        <label class="flex items-center pl-4 pr-3 cursor-pointer">
                            <input v-model="pickedIds" type="checkbox" :value="app.id" :class="checkClass" :aria-label="`Select ${app.full_name}`" />
                        </label>
                        <button type="button" :data-app="app.id" :aria-current="selected?.id === app.id"
                            class="flex-1 min-w-0 text-left pr-4 py-3.5 flex items-center gap-3 focus:outline-none focus-visible:underline" @click="open(app)">
                            <span class="w-10 h-10 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0" :class="tint(app)">{{ initials(app.full_name) }}</span>
                            <span class="flex-1 min-w-0">
                                <span class="flex items-baseline justify-between gap-3">
                                    <span class="truncate text-sm text-slate-900" :class="app.status === 'new' ? 'font-black' : 'font-semibold'">{{ app.full_name }}</span>
                                    <span class="text-[11px] text-slate-400 flex-shrink-0">{{ shortDate(app.created_at) }}</span>
                                </span>
                                <span class="mt-1 flex items-center justify-between gap-3">
                                    <span class="truncate text-xs text-slate-500">{{ [job === null && app.job_title, app.expected_salary].filter(Boolean).join(' · ') || app.email }}</span>
                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0" :class="STATUS[app.status].cls">{{ STATUS[app.status].label }}</span>
                                </span>
                            </span>
                        </button>
                    </li>
                    <li v-if="list.length > shown" class="p-3">
                        <button type="button" :class="[ghostBtn, 'w-full']" @click="shown += PAGE">Show more ({{ list.length - shown }} left)</button>
                    </li>
                </ul>
            </div>

            <!-- ============ Candidate (full screen on phones) ============ -->
            <article v-if="selected" ref="detailEl" aria-label="Candidate"
                class="bg-white lg:rounded-[1.5rem] lg:border border-slate-200/70 max-lg:fixed max-lg:inset-0 max-lg:z-[200] max-lg:overflow-y-auto"
                :class="!mobileOpen && 'max-lg:hidden'">
                <div class="sticky top-0 lg:static z-10 bg-white lg:rounded-t-[1.5rem] px-4 md:px-6 h-14 lg:h-12 flex items-center justify-between gap-3 border-b border-slate-100">
                    <button type="button" class="lg:hidden inline-flex items-center gap-1.5 text-sm font-bold text-slate-700" @click="mobileOpen = false"><ArrowLeft class="w-4 h-4" /> Candidates</button>
                    <span class="text-xs text-slate-500 ml-auto lg:ml-0">{{ position + 1 }} of {{ list.length }}</span>
                    <span class="flex gap-1">
                        <button type="button" :class="stepBtn" :disabled="position <= 0" title="Previous candidate" aria-label="Previous candidate" @click="step(-1)"><ChevronLeft class="w-4 h-4" /></button>
                        <button type="button" :class="stepBtn" :disabled="position >= list.length - 1" title="Next candidate" aria-label="Next candidate" @click="step(1)"><ChevronRight class="w-4 h-4" /></button>
                    </span>
                </div>

                <div class="p-5 md:p-7 space-y-7">
                    <header class="flex items-start gap-4">
                        <span class="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-black flex-shrink-0" :class="tint(selected)">{{ initials(selected.full_name) }}</span>
                        <div class="flex-1 min-w-0">
                            <h2 class="text-xl font-black text-slate-900 break-words">{{ selected.full_name }}</h2>
                            <p class="text-sm text-slate-500 mt-0.5 line-clamp-2">Applied for <span class="font-semibold text-slate-700">{{ selected.job_title }}</span></p>
                        </div>
                    </header>

                    <!-- Status -->
                    <div>
                        <p :class="labelClass">Move candidate to</p>
                        <div class="grid grid-cols-2 sm:grid-cols-5 gap-1 rounded-2xl bg-slate-100 p-1" role="group" aria-label="Status">
                            <button v-for="s in STATUS_IDS" :key="s" type="button" :disabled="busy" :aria-pressed="selected.status === s" :title="selected.status === s ? 'Current status' : `Move to ${STATUS[s].label}`"
                                class="px-2 py-2 rounded-xl text-[13px] font-bold inline-flex items-center justify-center gap-2 transition"
                                :class="selected.status === s ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:bg-white/60 hover:text-slate-900'"
                                @click="setStatus(s)"><span class="w-2 h-2 rounded-full" :class="STATUS[s].dot"></span>{{ STATUS[s].label }}</button>
                        </div>
                    </div>

                    <!-- Facts -->
                    <dl class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                        <div v-for="f in facts" :key="f.label" class="flex items-start gap-3 min-w-0">
                            <span class="w-9 h-9 rounded-xl bg-slate-50 text-slate-500 flex items-center justify-center flex-shrink-0"><component :is="f.icon" class="w-4 h-4" /></span>
                            <div class="min-w-0">
                                <dt class="text-xs text-slate-500">{{ f.label }}</dt>
                                <dd class="text-sm font-semibold text-slate-900 break-words">
                                    <a v-if="f.href" :href="f.href" class="hover:text-primary-dark hover:underline break-all">{{ f.value }}</a>
                                    <template v-else>{{ f.value }}</template>
                                </dd>
                            </div>
                        </div>
                    </dl>

                    <!-- Documents -->
                    <div>
                        <p :class="labelClass">Documents</p>
                        <ul class="rounded-2xl border border-slate-200/70 divide-y divide-slate-100 overflow-hidden">
                            <li v-for="d in documents" :key="d.key">
                                <button type="button" class="group w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-slate-50 transition" :title="`Download ${d.name}`" @click="d.download()">
                                    <span class="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" :class="d.tone"><component :is="d.icon" class="w-4 h-4" /></span>
                                    <span class="flex-1 min-w-0">
                                        <span class="block text-sm font-semibold text-slate-900 truncate">{{ d.name }}</span>
                                        <span class="block text-xs text-slate-500">{{ d.type }}</span>
                                    </span>
                                    <Download class="w-4 h-4 text-slate-400 group-hover:text-primary flex-shrink-0" />
                                </button>
                            </li>
                        </ul>
                    </div>

                    <!-- Cover letter -->
                    <div>
                        <p :class="labelClass">Cover letter</p>
                        <p v-if="selected.cover_letter" class="text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">{{ selected.cover_letter }}</p>
                        <p v-else class="text-sm text-slate-400">No cover letter.</p>
                    </div>

                    <footer class="pt-5 border-t border-slate-100 flex justify-end">
                        <button type="button" :disabled="busy" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition"
                            @click="emit('remove', selected)"><Trash2 class="w-4 h-4" /> Delete application</button>
                    </footer>
                </div>
            </article>
        </div>
    </section>
</template>

<script setup>
// Applications in the Careers admin: filter many candidates by job, status, date and text.
// The page (AdminCareerView.vue) loads the data and saves the changes.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
    ArrowLeft, Award, Banknote, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Download, FileText, Inbox, LoaderCircle,
    Mail, Phone, Search, SearchX, Trash2, X,
} from 'lucide-vue-next'

const props = defineProps({
    applications: { type: Array, required: true }, // of every job
    jobs: { type: Array, required: true },
    loading: Boolean,
    busy: Boolean,
})
const emit = defineEmits(['status', 'status-many', 'remove', 'download-cv', 'download-certificate'])
const job = defineModel('job', { type: Number, default: null }) // null: all jobs

const STATUS = {
    new: { label: 'New', cls: 'bg-sky-50 text-sky-700', dot: 'bg-sky-500' },
    reviewed: { label: 'Reviewed', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
    shortlisted: { label: 'Shortlisted', cls: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
    rejected: { label: 'Rejected', cls: 'bg-red-50 text-red-700', dot: 'bg-red-500' },
    hired: { label: 'Hired', cls: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
}
const STATUS_IDS = Object.keys(STATUS)

const labelClass = 'text-xs font-bold text-slate-500 mb-2.5'
const fieldClass = 'h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary'
const ghostBtn = 'px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold hover:bg-slate-100 transition'
const checkClass = 'w-[18px] h-[18px] rounded accent-primary cursor-pointer'
const stepBtn = 'w-9 h-9 inline-flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 transition disabled:opacity-30 disabled:hover:bg-transparent'

// ---------- dates (SQLite timestamps are UTC "YYYY-MM-DD HH:MM:SS") ----------

const dateOf = (ts) => new Date(`${ts.replace(' ', 'T')}Z`)
const shortDate = (ts) => {
    const d = dateOf(ts)
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) })
}
const longDate = (ts) => dateOf(ts).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

// ---------- filters ----------

const PAGE = 30
const search = ref('')
const status = ref('all')
const period = ref('any')
const sort = ref('newest')
const shown = ref(PAGE)
const filtered = computed(() => job.value !== null || status.value !== 'all' || period.value !== 'any' || !!search.value.trim())

function clearFilters() {
    job.value = null
    status.value = 'all'
    period.value = 'any'
    search.value = ''
}

const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const digits = (s) => String(s || '').replace(/\D/g, '')
// Text to search in, prepared once per application.
const haystacks = computed(() => new Map(props.applications.map((a) => [a.id, {
    text: plain([a.full_name, a.email, a.job_title, a.expected_salary, a.cover_letter].join(' ')), phone: digits(a.phone),
}])))

function matchesSearch(app) {
    const query = plain(search.value).trim()
    if (!query) return true
    const { text, phone } = haystacks.value.get(app.id)
    const number = /^[\d\s+().-]+$/.test(query) ? digits(query).replace(/^855/, '') : ''
    return (number.length >= 3 && phone.includes(number)) || query.split(/\s+/).every((word) => text.includes(word))
}

const since = computed(() => {
    if (period.value === 'any') return null
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - (Number(period.value) - 1))
    return d
})
const matchesText = computed(() => props.applications.filter((a) => (!since.value || dateOf(a.created_at) >= since.value) && matchesSearch(a)))
const matchesJob = computed(() => matchesText.value.filter((a) => job.value === null || a.job_id === job.value))

const statusCounts = computed(() => {
    const counts = Object.fromEntries(['all', ...STATUS_IDS].map((s) => [s, 0]))
    for (const a of matchesJob.value) {
        counts.all++
        counts[a.status]++
    }
    return counts
})

// Open jobs, and any other job that has candidates; most new candidates first.
const jobCards = computed(() => {
    const cards = new Map(props.jobs.map((j) => [j.id, { id: j.id, title: j.title, open: j.status === 'published', total: 0, fresh: 0 }]))
    const all = { id: null, title: 'All jobs', total: 0, fresh: 0 }
    for (const a of props.applications) {
        for (const card of [all, cards.get(a.job_id)]) {
            if (!card) continue
            card.total++
            if (a.status === 'new') card.fresh++
        }
    }
    const rows = [...cards.values()].filter((c) => c.total || c.open || c.id === job.value)
    return [all, ...rows.sort((a, b) => b.fresh - a.fresh || b.total - a.total)]
})

// One row of cards; the others open with a button. The chosen job is always shown.
const MAX_CARDS = 5
const allCards = ref(false)
const visibleCards = computed(() => {
    const cards = jobCards.value
    if (allCards.value || cards.length <= MAX_CARDS) return cards
    const row = cards.slice(0, MAX_CARDS - 1)
    const chosen = cards.find((c) => c.id === job.value)
    if (chosen && !row.includes(chosen)) row[row.length - 1] = chosen
    return row
})

// A candidate whose status was just changed stays in the list until another one is opened, so
// the profile on screen doesn't jump to someone else.
const keepId = ref(null)
const list = computed(() => {
    const rows = matchesJob.value.filter((a) => status.value === 'all' || a.status === status.value || a.id === keepId.value)
    if (sort.value === 'name') return rows.sort((a, b) => a.full_name.localeCompare(b.full_name))
    const direction = sort.value === 'oldest' ? 1 : -1
    return rows.sort((a, b) => direction * (a.created_at.localeCompare(b.created_at) || a.id - b.id))
})

// ---------- ticked candidates: move several at once ----------

const pickedIds = ref([])
const moveTo = ref('')
const picked = computed(() => {
    const ids = new Set(pickedIds.value)
    return ids.size ? list.value.filter((a) => ids.has(a.id)) : []
})
function unpick() {
    pickedIds.value = []
    moveTo.value = ''
}
// Everyone the filters find, also those behind "Show more".
function pickAll() {
    if (picked.value.length === list.value.length) unpick()
    else pickedIds.value = list.value.map((a) => a.id)
}
function movePicked() {
    if (!moveTo.value) return
    emit('status-many', picked.value, moveTo.value)
    unpick()
}

// ---------- selected candidate ----------

const selectedId = ref(null)
const lastPosition = ref(0)
const mobileOpen = ref(false)
const listEl = ref(null)
const detailEl = ref(null)

// After a delete, the next candidate takes the place.
const selected = computed(() => list.value.find((a) => a.id === selectedId.value) || list.value[Math.min(lastPosition.value, list.value.length - 1)] || null)
const position = computed(() => list.value.indexOf(selected.value))
watch(selected, (now) => {
    selectedId.value = now?.id ?? null
    lastPosition.value = Math.max(0, position.value)
    if (!now) mobileOpen.value = false
}, { flush: 'sync' })

watch([job, status, period, sort, search], () => {
    unpick()
    keepId.value = null
    selectedId.value = null
    lastPosition.value = 0
    shown.value = PAGE
    if (listEl.value) listEl.value.scrollTop = 0
}, { flush: 'sync' })

function open(app) {
    if (app.id !== keepId.value) keepId.value = null
    selectedId.value = app.id
    mobileOpen.value = true
    if (detailEl.value) detailEl.value.scrollTop = 0
}

function step(by, { focus = false } = {}) {
    const next = list.value[position.value + by]
    if (!next) return
    const wasOpen = mobileOpen.value
    open(next)
    mobileOpen.value = wasOpen
    if (position.value >= shown.value) shown.value += PAGE
    nextTick(() => {
        const row = listEl.value?.querySelector(`[data-app="${next.id}"]`)
        row?.scrollIntoView({ block: 'nearest' })
        if (focus) row?.focus({ preventScroll: true })
    })
}

function onListKey(e) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    step(e.key === 'ArrowDown' ? 1 : -1, { focus: true })
}

function setStatus(next) {
    if (selected.value.status === next) return
    keepId.value = selected.value.id
    emit('status', selected.value, next)
}

const facts = computed(() => {
    const a = selected.value
    return [
        { label: 'Email', value: a.email, href: `mailto:${a.email}`, icon: Mail },
        a.phone && { label: 'Phone', value: a.phone, href: `tel:${a.phone.replace(/[^\d+]/g, '')}`, icon: Phone },
        a.expected_salary && { label: 'Expected salary', value: a.expected_salary, icon: Banknote },
        { label: 'Received', value: longDate(a.created_at), icon: CalendarDays },
    ].filter(Boolean)
})

const documents = computed(() => {
    const a = selected.value
    return [
        { key: 'cv', name: a.cv_original_name || 'CV', type: 'CV', icon: FileText, tone: 'bg-sky-50 text-sky-600', download: () => emit('download-cv', a) },
        ...(a.certificates || []).map((name, i) => ({
            key: i, name, type: 'Certificate', icon: Award, tone: 'bg-orange-50 text-orange-600', download: () => emit('download-certificate', a, i),
        })),
    ]
})

const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase()
const TINTS = ['bg-sky-100 text-sky-700', 'bg-orange-100 text-orange-700', 'bg-emerald-100 text-emerald-700', 'bg-violet-100 text-violet-700', 'bg-rose-100 text-rose-700']
const tint = (app) => TINTS[app.id % TINTS.length]

// ---------- full screen on phones: lock the page behind, Escape closes ----------

const phone = window.matchMedia?.('(max-width: 1023px)')
watch(mobileOpen, (isOpen) => { document.body.style.overflow = isOpen && phone?.matches ? 'hidden' : '' })
const onKey = (e) => { if (e.key === 'Escape') mobileOpen.value = false }
const onResize = () => { if (!phone.matches) mobileOpen.value = false }
onMounted(() => {
    window.addEventListener('keydown', onKey)
    phone?.addEventListener('change', onResize)
})
onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKey)
    phone?.removeEventListener('change', onResize)
    document.body.style.overflow = ''
})
</script>
