<template>
    <div class="min-h-screen bg-slate-100 text-slate-800 font-sans">
        <!-- ===== PIN ===== -->
        <div v-if="phase === 'pin'" class="min-h-screen flex flex-col items-center justify-center gap-5 p-5 bg-slate-900">
            <form class="w-full max-w-sm rounded-[2rem] bg-white p-7 shadow-2xl" @submit.prevent="submitPin">
                <span class="w-14 h-14 rounded-2xl bg-sky-50 text-[#00AEEF] flex items-center justify-center mb-5"><ScanLine class="w-7 h-7" /></span>
                <h1 class="text-2xl font-black text-slate-900">Event check-in</h1>
                <p class="mt-1 text-slate-500">Enter the check-in PIN the event team gave you.</p>
                <label for="ci-pin" class="sr-only">Check-in PIN</label>
                <input id="ci-pin" ref="pinInput" v-model="pin" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••"
                    class="mt-6 w-full h-16 rounded-2xl border-2 border-slate-200 text-center font-mono text-3xl font-black tracking-[0.5em] pl-[0.5em] focus:outline-none focus:border-[#00AEEF] focus:ring-4 focus:ring-sky-100"
                    :class="pinError && '!border-red-400'" @input="pin = pin.replace(/\D/g, ''); pinError = ''" />
                <p v-if="pinError" class="mt-2 text-sm font-semibold text-red-600" role="alert">{{ pinError }}</p>
                <button type="submit" :disabled="pin.length < 6 || busy"
                    class="mt-5 w-full h-14 rounded-2xl bg-[#00AEEF] text-white font-black text-lg disabled:opacity-50 inline-flex items-center justify-center gap-2">
                    <Loader2 v-if="busy" class="w-5 h-5 animate-spin" /> Open check-in
                </button>
            </form>
            <router-link :to="backTo" class="inline-flex items-center gap-2 text-sm font-bold text-white/70 hover:text-white transition">
                <ArrowLeft class="w-4 h-4" /> {{ backLabel }}
            </router-link>
        </div>

        <div v-else-if="phase === 'loading'" class="min-h-screen flex items-center justify-center text-slate-400"><Loader2 class="w-8 h-8 animate-spin" /></div>
        <div v-else-if="phase === 'error'" class="min-h-screen flex items-center justify-center p-6 text-center">
            <div>
                <p class="text-xl font-black text-slate-900">This event was not found</p>
                <p class="mt-1 text-slate-500">Check the check-in link.</p>
                <router-link :to="backTo" class="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 font-bold text-slate-700 hover:border-[#00AEEF] hover:text-[#00AEEF] transition">
                    <ArrowLeft class="w-4 h-4" /> {{ backLabel }}
                </router-link>
            </div>
        </div>

        <!-- ===== Check-in ===== -->
        <template v-else>
            <header class="sticky top-0 z-30 bg-slate-900 text-white shadow-lg">
                <div class="max-w-2xl mx-auto px-4 pt-4 pb-3">
                    <div class="flex items-center gap-3">
                        <router-link :to="backTo" :title="backLabel" :aria-label="backLabel"
                            class="flex-shrink-0 w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition">
                            <ArrowLeft class="w-5 h-5" />
                        </router-link>
                        <div class="flex-1 min-w-0">
                            <p class="text-[11px] font-black uppercase tracking-widest text-[#00AEEF]">Check-in</p>
                            <h1 class="font-black leading-tight truncate">{{ ev.title.en }}</h1>
                        </div>
                        <a :href="sheetHref" class="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 text-xs font-bold hover:bg-white/20">
                            <FileText class="w-4 h-4" /> Sheet
                        </a>
                        <button v-if="!isAdmin" type="button" class="flex-shrink-0 p-2 rounded-xl bg-white/10 hover:bg-white/20" title="Sign out" @click="signOut"><LogOut class="w-4 h-4" /></button>
                    </div>
                    <!-- Counter -->
                    <div class="mt-3 flex items-end justify-between gap-3">
                        <p class="tabular-nums"><span class="text-3xl font-black">{{ stats.arrived }}</span><span class="text-white/50 font-bold"> / {{ stats.registered }} arrived</span></p>
                        <p v-if="stats.waitlist" class="text-xs font-bold text-orange-300">{{ stats.waitlist }} on the waiting list</p>
                    </div>
                    <div class="mt-2 h-2 rounded-full bg-white/10 overflow-hidden">
                        <div class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-[#00AEEF] transition-all duration-500" :style="{ width: `${pct}%` }"></div>
                    </div>
                    <!-- Modes -->
                    <nav class="mt-4 grid grid-cols-4 gap-1 rounded-2xl bg-white/10 p-1" aria-label="Check-in method">
                        <button v-for="m in MODES" :key="m.id" type="button" class="flex flex-col items-center gap-0.5 py-2 rounded-xl text-xs font-bold transition"
                            :class="mode === m.id ? 'bg-white text-slate-900' : 'text-white/70 hover:text-white'" :aria-pressed="mode === m.id" @click="mode = m.id">
                            <component :is="m.icon" class="w-5 h-5" /> {{ m.label }}
                        </button>
                    </nav>
                </div>
            </header>

            <main class="max-w-2xl mx-auto px-4 py-5 space-y-5">
                <!-- Result -->
                <Transition enter-active-class="transition duration-200" enter-from-class="opacity-0 -translate-y-2" leave-active-class="transition duration-150" leave-to-class="opacity-0">
                    <section v-if="result" :key="result.key" class="rounded-3xl p-5 shadow-lg border-2" :class="RESULT[result.kind].cls" role="status" aria-live="assertive">
                        <div class="flex items-start gap-4">
                            <span class="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0" :class="RESULT[result.kind].icoCls">
                                <component :is="RESULT[result.kind].icon" class="w-8 h-8" stroke-width="2.5" />
                            </span>
                            <div class="flex-1 min-w-0">
                                <p class="text-sm font-black uppercase tracking-wider opacity-80">{{ RESULT[result.kind].title }}</p>
                                <p v-if="result.person" class="text-2xl font-black leading-tight break-words">{{ result.person.name }}</p>
                                <p v-if="result.person && (result.person.position || result.person.organisation)" class="font-semibold opacity-80">
                                    {{ [result.person.position, result.person.organisation].filter(Boolean).join(' · ') }}</p>
                                <p class="mt-1 text-sm font-semibold opacity-80">{{ result.text }}</p>
                            </div>
                            <button type="button" class="p-1.5 rounded-lg hover:bg-black/5" aria-label="Close" @click="result = null"><X class="w-5 h-5" /></button>
                        </div>
                        <div v-if="result.person && ['ok', 'walkin'].includes(result.kind)" class="mt-4 flex gap-2">
                            <button type="button" class="px-4 py-2 rounded-xl bg-white/70 text-sm font-bold hover:bg-white" @click="undo(result.person)"><Undo2 class="w-4 h-4 inline -mt-0.5" /> Undo</button>
                        </div>
                        <div v-else-if="result.person && result.kind === 'exists' && !result.person.attended" class="mt-4">
                            <button type="button" class="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-black" @click="checkInPerson(result.person)">Check in {{ result.person.name }}</button>
                        </div>
                    </section>
                </Transition>

                <!-- Scan -->
                <section v-show="mode === 'scan'" class="rounded-3xl bg-white shadow-sm overflow-hidden">
                    <div class="relative aspect-square sm:aspect-video bg-slate-900">
                        <video ref="video" class="absolute inset-0 w-full h-full object-cover" playsinline muted></video>
                        <div v-if="camera === 'on'" class="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div class="w-3/5 max-w-[16rem] aspect-square rounded-3xl border-4 transition" :class="paused ? 'border-emerald-400' : 'border-white/80'"></div>
                        </div>
                        <div v-if="camera !== 'on'" class="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
                            <Camera class="w-10 h-10 text-white/60" />
                            <p class="font-bold">{{ CAMERA_TEXT[camera] }}</p>
                            <button v-if="camera !== 'starting'" type="button" class="px-5 py-3 rounded-2xl bg-[#00AEEF] font-black" @click="startCamera">Start camera</button>
                        </div>
                    </div>
                    <p class="px-5 py-3 text-sm text-slate-500">Point the camera at the QR code on the person's ticket (phone screen or paper).</p>
                </section>

                <!-- Code -->
                <form v-show="mode === 'code'" class="rounded-3xl bg-white shadow-sm p-5" @submit.prevent="submitCode(code)">
                    <label for="ci-code" class="block text-sm font-bold text-slate-700 mb-2">Ticket code</label>
                    <input id="ci-code" ref="codeInput" v-model="code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="6JMCK3"
                        class="w-full h-16 rounded-2xl border-2 border-slate-200 text-center font-mono text-3xl font-black uppercase tracking-[0.4em] pl-[0.4em] focus:outline-none focus:border-[#00AEEF] focus:ring-4 focus:ring-sky-100"
                        @input="onCodeInput" />
                    <button type="submit" :disabled="code.length < 6 || busy" class="mt-3 w-full h-14 rounded-2xl bg-slate-900 text-white font-black disabled:opacity-40">Check in</button>
                    <p class="mt-2 text-xs text-slate-400">Checks in by itself once the 6 letters are typed.</p>
                </form>

                <!-- Search -->
                <section v-show="mode === 'search'" class="rounded-3xl bg-white shadow-sm p-5">
                    <label for="ci-search" class="block text-sm font-bold text-slate-700 mb-2">Name, phone or organisation</label>
                    <div class="relative">
                        <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <input id="ci-search" ref="searchInput" v-model="query" type="search" autocomplete="off" placeholder="e.g. Sokha or 678"
                            class="w-full h-14 rounded-2xl border-2 border-slate-200 pl-12 pr-4 text-lg focus:outline-none focus:border-[#00AEEF] focus:ring-4 focus:ring-sky-100" />
                    </div>
                    <p v-if="query.trim().length >= 2 && !searching && !people.length" class="mt-4 text-sm text-slate-500">No one found. Not registered? Use <button type="button" class="font-bold text-[#00AEEF] underline" @click="mode = 'walkin'">Walk-in</button>.</p>
                    <ul class="mt-3 divide-y divide-slate-100">
                        <li v-for="p in people" :key="p.id" class="py-3 flex items-center gap-3">
                            <div class="flex-1 min-w-0">
                                <p class="font-bold text-slate-900 truncate">{{ p.name }}</p>
                                <p class="text-xs text-slate-500 truncate">{{ [p.position, p.organisation].filter(Boolean).join(' · ') }}</p>
                                <p class="text-xs text-slate-400 font-mono">{{ p.code }} · phone …{{ p.phoneEnd }}</p>
                            </div>
                            <span v-if="p.status !== 'registered'" class="px-2.5 py-1 rounded-full text-xs font-bold" :class="p.status === 'waitlist' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'">
                                {{ p.status === 'waitlist' ? 'Waiting list' : 'Cancelled' }}</span>
                            <template v-else-if="p.attended">
                                <span class="text-xs font-bold text-emerald-700 whitespace-nowrap"><Check class="w-4 h-4 inline -mt-0.5" /> {{ clock(p.attendedAt) }}</span>
                                <button type="button" class="p-2 rounded-xl text-slate-400 hover:bg-slate-100" title="Undo" @click="undo(p)"><Undo2 class="w-4 h-4" /></button>
                            </template>
                            <button v-else type="button" class="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-black" @click="checkInPerson(p)">Check in</button>
                        </li>
                    </ul>
                </section>

                <!-- Walk-in -->
                <form v-show="mode === 'walkin'" class="rounded-3xl bg-white shadow-sm p-5 space-y-4" novalidate @submit.prevent="submitWalkin">
                    <div>
                        <h2 class="font-black text-slate-900">Walk-in</h2>
                        <p class="text-sm text-slate-500">For someone who did not register: they are added and checked in at once.</p>
                    </div>
                    <div v-for="f in WALKIN_FIELDS" :key="f.id">
                        <label :for="`wi-${f.id}`" class="block text-sm font-bold text-slate-700 mb-1.5">{{ f.label }} <span v-if="f.required" class="text-red-500">*</span></label>
                        <input :id="`wi-${f.id}`" v-model="walkin[f.id]" :type="f.type || 'text'" :inputmode="f.inputmode" :maxlength="f.max"
                            class="w-full h-12 rounded-xl border px-4 focus:outline-none focus:border-[#00AEEF] focus:ring-4 focus:ring-sky-100"
                            :class="walkinErrors[f.id] ? 'border-red-400' : 'border-slate-200'" @input="walkinErrors[f.id] = ''" />
                        <p v-if="walkinErrors[f.id]" class="mt-1 text-xs font-semibold text-red-600">{{ walkinErrors[f.id] }}</p>
                        <fieldset v-if="f.id === 'name'" class="mt-4">
                            <legend class="block text-sm font-bold text-slate-700 mb-1.5">Gender <span class="text-red-500">*</span></legend>
                            <div class="grid grid-cols-3 gap-2">
                                <label v-for="g in ['male', 'female', 'other']" :key="g" class="h-12 rounded-xl border flex items-center justify-center gap-2 font-semibold cursor-pointer capitalize has-[input:focus-visible]:ring-4 has-[input:focus-visible]:ring-sky-100"
                                    :class="walkin.gender === g ? 'border-[#00AEEF] bg-sky-50 text-slate-900' : walkinErrors.gender ? 'border-red-400' : 'border-slate-200 text-slate-600'">
                                    <input v-model="walkin.gender" type="radio" name="wi-gender" :value="g" class="sr-only" @change="walkinErrors.gender = ''" /> {{ g }}
                                </label>
                            </div>
                            <p v-if="walkinErrors.gender" class="mt-1 text-xs font-semibold text-red-600">{{ walkinErrors.gender }}</p>
                        </fieldset>
                    </div>
                    <button type="submit" :disabled="busy" class="w-full h-14 rounded-2xl bg-emerald-600 text-white font-black disabled:opacity-50 inline-flex items-center justify-center gap-2">
                        <Loader2 v-if="busy" class="w-5 h-5 animate-spin" /><UserPlus v-else class="w-5 h-5" /> Add and check in
                    </button>
                </form>

                <!-- Recent -->
                <section v-if="recent.length" class="rounded-3xl bg-white shadow-sm p-5">
                    <h2 class="text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Just arrived</h2>
                    <ul class="divide-y divide-slate-100">
                        <li v-for="p in recent" :key="p.id" class="py-2.5 flex items-center gap-3">
                            <span class="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0"><Check class="w-4 h-4" /></span>
                            <div class="flex-1 min-w-0">
                                <p class="font-bold text-slate-900 truncate">{{ p.name }}</p>
                                <p class="text-xs text-slate-500 truncate">{{ [p.position, p.organisation].filter(Boolean).join(' · ') }}</p>
                            </div>
                            <span class="text-xs font-bold text-slate-400 tabular-nums">{{ clock(p.attendedAt) }}</span>
                            <button type="button" class="p-2 rounded-xl text-slate-400 hover:bg-slate-100" :title="`Undo ${p.name}`" @click="undo(p)"><Undo2 class="w-4 h-4" /></button>
                        </li>
                    </ul>
                </section>
            </main>
        </template>
    </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
    AlertTriangle, ArrowLeft, Camera, Check, CheckCircle2, FileText, Hash, Loader2, LogOut, ScanLine, Search, Undo2, UserPlus, UserRoundX, X, XCircle,
} from 'lucide-vue-next'
import { ApiError, checkin, forgetVolunteer, signInWithPin } from '@/services/checkinApi'
import { getAdminPath } from '@/services/adminAuth'
import { setAdminRoutes } from '@/router'

const route = useRoute()
const router = useRouter()
const slug = computed(() => route.params.slug)

const MODES = [
    { id: 'scan', label: 'Scan', icon: ScanLine },
    { id: 'code', label: 'Code', icon: Hash },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'walkin', label: 'Walk-in', icon: UserPlus },
]
const RESULT = {
    ok: { title: 'Checked in', icon: CheckCircle2, cls: 'bg-emerald-50 border-emerald-300 text-emerald-900', icoCls: 'bg-emerald-500 text-white' },
    walkin: { title: 'Added and checked in', icon: CheckCircle2, cls: 'bg-emerald-50 border-emerald-300 text-emerald-900', icoCls: 'bg-emerald-500 text-white' },
    already: { title: 'Already checked in', icon: AlertTriangle, cls: 'bg-amber-50 border-amber-300 text-amber-900', icoCls: 'bg-amber-400 text-white' },
    exists: { title: 'Already registered', icon: AlertTriangle, cls: 'bg-amber-50 border-amber-300 text-amber-900', icoCls: 'bg-amber-400 text-white' },
    waitlist: { title: 'On the waiting list', icon: AlertTriangle, cls: 'bg-orange-50 border-orange-300 text-orange-900', icoCls: 'bg-orange-500 text-white' },
    cancelled: { title: 'Registration cancelled', icon: XCircle, cls: 'bg-red-50 border-red-300 text-red-900', icoCls: 'bg-red-500 text-white' },
    not_found: { title: 'Not found', icon: UserRoundX, cls: 'bg-red-50 border-red-300 text-red-900', icoCls: 'bg-red-500 text-white' },
    other_event: { title: 'Ticket for another event', icon: XCircle, cls: 'bg-red-50 border-red-300 text-red-900', icoCls: 'bg-red-500 text-white' },
    undone: { title: 'Check-in undone', icon: Undo2, cls: 'bg-slate-50 border-slate-300 text-slate-800', icoCls: 'bg-slate-500 text-white' },
    error: { title: 'Something went wrong', icon: XCircle, cls: 'bg-red-50 border-red-300 text-red-900', icoCls: 'bg-red-500 text-white' },
}
const CAMERA_TEXT = {
    off: 'The camera is off.',
    starting: 'Starting the camera…',
    denied: 'The camera is blocked. Allow it in the browser settings, or use Code or Search.',
    insecure: 'The camera only works on a secure (https) address. Use Code or Search.',
    none: 'No camera found. Use Code or Search.',
}
const WALKIN_FIELDS = [
    { id: 'name', label: 'Full name', required: true, max: 120 },
    { id: 'phone', label: 'Phone number', required: true, type: 'tel', inputmode: 'tel', max: 40 },
    { id: 'email', label: 'Email', type: 'email', max: 200 },
    { id: 'organisation', label: 'Organisation / institution', required: true, max: 150 },
    { id: 'position', label: 'Position / role', max: 150 },
]

const phase = ref('loading')
const isAdmin = ref(false)
const ev = ref(null)
const stats = ref({ registered: 0, arrived: 0, waitlist: 0 })
const recent = ref([])
const mode = ref('scan')
const busy = ref(false)
const result = ref(null)
const pct = computed(() => (stats.value.registered ? Math.min(100, (stats.value.arrived / stats.value.registered) * 100) : 0))
const sheetHref = computed(() => router.resolve({ name: 'checkin-sheet', params: { slug: slug.value } }).href)
// Back: the admin returns to the events admin, a volunteer to the public event page.
const adminReady = ref(router.hasRoute('admin-events'))
const toAdmin = computed(() => isAdmin.value && adminReady.value)
// Opened straight from a link or reloaded: the admin pages are not known yet in this tab.
watch(isAdmin, async (yes) => {
    if (!yes || adminReady.value) return
    try {
        const { path } = await getAdminPath()
        if (path) { setAdminRoutes(path); adminReady.value = true }
    } catch { /* stays on the event page link */ }
}, { immediate: true })
const backTo = computed(() => (toAdmin.value ? { name: 'admin-events' } : phase.value === 'error' ? { name: 'events' } : { name: 'event', params: { slug: slug.value } }))
const backLabel = computed(() => (toAdmin.value ? 'Back to events' : phase.value === 'error' ? 'All events' : 'Back to the event'))
const clock = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '')

// ----- loading and the PIN -----
const pin = ref('')
const pinError = ref('')
const pinInput = ref(null)

async function load(quiet = false) {
    try {
        const data = await checkin.summary(slug.value)
        ev.value = data.event
        stats.value = data.stats
        recent.value = data.recent
        isAdmin.value = data.admin
        if (phase.value !== 'ready') {
            phase.value = 'ready'
            if (mode.value === 'scan') nextTick(startCamera)
        }
    } catch (e) {
        if (quiet) return
        if (e instanceof ApiError && e.status === 401) {
            phase.value = 'pin'
            nextTick(() => pinInput.value?.focus())
        } else phase.value = 'error'
    }
}

async function submitPin() {
    busy.value = true
    try {
        await signInWithPin(slug.value, pin.value)
        pin.value = ''
        phase.value = 'loading'
        await load()
    } catch (e) {
        pinError.value = e.status === 429 ? e.message : 'Wrong PIN. Try again.'
        pin.value = ''
    } finally {
        busy.value = false
    }
}

function signOut() {
    stopCamera()
    forgetVolunteer(slug.value)
    phase.value = 'pin'
}

// ----- results -----
let resultTimer = 0
let key = 0
function show(data, text = '') {
    const kind = data.result || 'error'
    const p = data.person
    const t = text || {
        ok: `Welcome! Checked in at ${clock(p?.attendedAt)}.`,
        walkin: `New ticket code ${p?.code}.`,
        already: `Arrived at ${clock(p?.attendedAt)}. Check it is the same person.`,
        exists: p?.attended ? `Already checked in at ${clock(p?.attendedAt)}.` : 'This phone or email is already registered.',
        waitlist: 'Not confirmed: no seat was free. Ask the event team.',
        cancelled: 'This registration was cancelled. Ask the event team.',
        not_found: `No registration with code ${data.code || ''}. Try Search.`,
        other_event: `This ticket is for “${data.otherEvent}”.`,
        undone: 'They are no longer marked as arrived.',
    }[kind] || ''
    result.value = { kind, person: p, text: t, key: ++key }
    if (data.stats) stats.value = data.stats
    feedback(['ok', 'walkin'].includes(kind) ? 'good' : ['already', 'exists', 'waitlist', 'undone'].includes(kind) ? 'warn' : 'bad')
    clearTimeout(resultTimer)
    if (['ok', 'walkin', 'undone'].includes(kind)) resultTimer = setTimeout(() => (result.value = null), 8000)
    load(true)
}

// A short sound and vibration, so the volunteer can keep their eyes on the people.
let audio = null
function feedback(kind) {
    try {
        navigator.vibrate?.(kind === 'good' ? 80 : [80, 60, 80])
        audio ??= new (window.AudioContext || window.webkitAudioContext)()
        const tones = { good: [[880, 0, 0.12]], warn: [[520, 0, 0.12], [520, 0.18, 0.12]], bad: [[220, 0, 0.3]] }[kind]
        for (const [f, at, len] of tones) {
            const o = audio.createOscillator()
            const g = audio.createGain()
            o.frequency.value = f
            g.gain.setValueAtTime(0.15, audio.currentTime + at)
            g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + at + len)
            o.connect(g).connect(audio.destination)
            o.start(audio.currentTime + at)
            o.stop(audio.currentTime + at + len)
        }
    } catch { /* no sound: fine */ }
}

async function run(fn) {
    busy.value = true
    try {
        show(await fn())
    } catch (e) {
        if (e instanceof ApiError && e.status === 401) return load()
        if (e instanceof ApiError && e.status === 400 && e.errors) return e
        show({ result: 'error' }, e.message || 'Check the internet connection.')
    } finally {
        busy.value = false
    }
}

// ----- code -----
const code = ref('')
const codeInput = ref(null)
const submitCode = (text) => run(() => checkin.code(slug.value, text)).then(() => { code.value = '' })
function onCodeInput() {
    code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (code.value.length === 6) submitCode(code.value)
}

// ----- search -----
const query = ref('')
const people = ref([])
const searching = ref(false)
const searchInput = ref(null)
let searchTimer = 0
watch(query, (q) => {
    clearTimeout(searchTimer)
    if (q.trim().length < 2) return (people.value = [])
    searching.value = true
    searchTimer = setTimeout(async () => {
        try {
            people.value = (await checkin.find(slug.value, q.trim())).people
        } catch { /* keep the last list */ } finally {
            searching.value = false
        }
    }, 250)
})
const refreshSearch = async () => {
    if (query.value.trim().length >= 2) people.value = (await checkin.find(slug.value, query.value.trim()).catch(() => ({ people: people.value }))).people
}
const checkInPerson = (p) => run(() => checkin.arrive(slug.value, p.id, true)).then(refreshSearch)
const undo = (p) => run(() => checkin.arrive(slug.value, p.id, false)).then(refreshSearch)

// ----- walk-in -----
const blankWalkin = () => ({ name: '', gender: '', phone: '', email: '', organisation: '', position: '' })
const walkin = reactive(blankWalkin())
const walkinErrors = reactive({})
async function submitWalkin() {
    for (const k of Object.keys(walkinErrors)) walkinErrors[k] = ''
    if (!walkin.name.trim()) walkinErrors.name = 'Required'
    if (!walkin.gender) walkinErrors.gender = 'Required'
    if (!walkin.phone.trim()) walkinErrors.phone = 'Required'
    if (!walkin.organisation.trim()) walkinErrors.organisation = 'Required'
    if (Object.values(walkinErrors).some(Boolean)) return
    const err = await run(() => checkin.walkin(slug.value, { ...walkin }))
    if (err?.errors) return Object.assign(walkinErrors, err.errors)
    if (result.value?.kind === 'walkin') Object.assign(walkin, blankWalkin())
    window.scrollTo({ top: 0, behavior: 'smooth' })
}

// ----- camera -----
const video = ref(null)
const camera = ref('off')
const paused = ref(false)
let stream = null
let detector = null
let jsQR = null
let loopTimer = 0
let lastText = ''
let lastAt = 0
const canvas = document.createElement('canvas')

async function startCamera() {
    if (camera.value === 'on' || camera.value === 'starting') return
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return (camera.value = 'insecure')
    camera.value = 'starting'
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false })
        if (mode.value !== 'scan' || phase.value !== 'ready') return stopCamera()
        video.value.srcObject = stream
        await video.value.play()
        if ('BarcodeDetector' in window) {
            try {
                if ((await window.BarcodeDetector.getSupportedFormats()).includes('qr_code')) detector = new window.BarcodeDetector({ formats: ['qr_code'] })
            } catch { detector = null }
        }
        if (!detector && !jsQR) jsQR = (await import('jsqr')).default
        camera.value = 'on'
        scanLoop()
    } catch (e) {
        stopCamera()
        camera.value = e?.name === 'NotAllowedError' ? 'denied' : e?.name === 'NotFoundError' ? 'none' : 'off'
    }
}

function stopCamera() {
    clearTimeout(loopTimer)
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    if (video.value) video.value.srcObject = null
    if (camera.value === 'on' || camera.value === 'starting') camera.value = 'off'
}

let frame = 0
async function readFrame() {
    const v = video.value
    if (!v || v.readyState < 2) return ''
    if (detector) return (await detector.detect(v))[0]?.rawValue || ''
    // jsQR now and then misses a code at one exact size: take turns with a second size.
    const w = frame++ % 2 ? 400 : 480
    const h = Math.round((v.videoHeight / v.videoWidth) * w) || 360
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(v, 0, 0, w, h)
    return jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })?.data || ''
}

async function scanLoop() {
    if (camera.value !== 'on') return
    if (!paused.value && !busy.value) {
        try {
            const text = await readFrame()
            // The same ticket held in front of the camera is read once.
            if (text && !(text === lastText && Date.now() - lastAt < 5000)) {
                lastText = text
                lastAt = Date.now()
                paused.value = true
                await submitCode(text)
                setTimeout(() => (paused.value = false), 1800)
            }
        } catch { /* a bad frame: try the next one */ }
    }
    loopTimer = setTimeout(scanLoop, 160)
}

watch(mode, (m) => {
    if (m === 'scan') nextTick(startCamera)
    else stopCamera()
    nextTick(() => ({ code: codeInput, search: searchInput }[m]?.value?.focus()))
})

// ----- page -----
let poll = 0
const onVisible = () => {
    if (document.hidden) stopCamera()
    else if (phase.value === 'ready') {
        load(true)
        if (mode.value === 'scan') startCamera()
    }
}
onMounted(() => {
    document.title = 'Check-in'
    load()
    poll = setInterval(() => phase.value === 'ready' && !document.hidden && load(true), 5000) // other volunteers' check-ins
    document.addEventListener('visibilitychange', onVisible)
})
onBeforeUnmount(() => {
    stopCamera()
    clearInterval(poll)
    clearTimeout(resultTimer)
    document.removeEventListener('visibilitychange', onVisible)
})
</script>
