<template>
    <div class="bg-slate-50 min-h-screen text-slate-800 font-sans pt-28 pb-24 px-4 md:px-8">
        <div class="max-w-7xl mx-auto">

            <AdminLogin v-if="!token" title="Messages" :notice="loginNotice" />

            <template v-else>
                <!-- ============ Header ============ -->
                <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <div>
                        <h1 class="text-2xl md:text-3xl font-black text-slate-900">Messages</h1>
                        <p class="text-sm text-slate-500 mt-1">Sent from the Contact page. Reply from your own email: the website sends no emails.</p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <router-link :to="{ name: 'admin-content' }" :class="ghostBtn">Website content</router-link>
                        <router-link :to="{ name: 'admin-career' }" :class="ghostBtn">Careers</router-link>
                        <router-link :to="{ name: 'admin-blog' }" :class="ghostBtn">News &amp; Events</router-link>
                        <AdminMessagesLink />
                        <button type="button" :class="ghostBtn" @click="securityOpen = true">Security</button>
                        <button type="button" :class="ghostBtn" @click="logout">Sign out</button>
                    </div>
                </div>

                <SecurityDialog :open="securityOpen" @close="securityOpen = false" @session-expired="onSecuritySessionExpired" />

                <p v-if="notice" class="mb-4 rounded-xl px-4 py-3 text-sm" role="status"
                    :class="notice.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'">{{ notice.text }}</p>

                <!-- ============ Filters ============ -->
                <div class="flex flex-col md:flex-row md:items-center gap-3 mb-5">
                    <div class="inline-flex bg-white border border-slate-200 rounded-2xl p-1 gap-1 self-start" role="tablist" aria-label="Show">
                        <button v-for="f in FILTERS" :key="f.id" type="button" role="tab" :aria-selected="filter === f.id"
                            class="px-4 py-2 rounded-xl text-sm font-bold transition inline-flex items-center gap-2"
                            :class="filter === f.id ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:bg-slate-100'"
                            @click="filter = f.id">
                            {{ f.label }}
                            <span class="text-xs" :class="filter === f.id ? 'text-white/70' : 'text-slate-400'">{{ countOf(f.id) }}</span>
                        </button>
                    </div>
                    <label class="relative flex-1">
                        <span class="sr-only">Search messages</span>
                        <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input v-model="search" type="search" placeholder="Search name, email or text..."
                            class="w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-4 focus:ring-primary/15 focus:border-primary" />
                    </label>
                    <button type="button" :class="[ghostBtn, 'inline-flex items-center gap-2 self-start']" :disabled="loading" @click="load()">
                        <RefreshCw class="w-4 h-4" :class="loading && 'animate-spin'" /> Refresh
                    </button>
                </div>

                <!-- ============ Inbox ============ -->
                <div class="rounded-3xl bg-white border border-slate-200/70 shadow-sm overflow-hidden lg:grid lg:grid-cols-[22rem_1fr] xl:grid-cols-[26rem_1fr] min-h-[32rem]">
                    <!-- List -->
                    <div class="lg:border-r border-slate-100" :class="selected ? 'hidden lg:block' : ''">
                        <p v-if="loading && !messages.length" class="p-10 text-center text-slate-400"><Loader2 class="w-6 h-6 animate-spin inline" /></p>
                        <div v-else-if="!shown.length" class="p-10 text-center">
                            <span class="mx-auto w-14 h-14 rounded-2xl bg-slate-50 text-slate-300 flex items-center justify-center"><Inbox class="w-7 h-7" /></span>
                            <p class="mt-4 font-bold text-slate-700">{{ messages.length ? 'No messages match.' : 'No messages yet.' }}</p>
                            <p v-if="!messages.length" class="mt-1 text-sm text-slate-500">Messages from the Contact page form appear here.</p>
                        </div>
                        <ul v-else class="divide-y divide-slate-100 lg:max-h-[44rem] lg:overflow-y-auto">
                            <li v-for="m in shown" :key="m.id">
                                <button type="button" class="w-full text-left px-5 py-4 flex gap-3 transition"
                                    :class="selected?.id === m.id ? 'bg-sky-50/70' : 'hover:bg-slate-50'" @click="open(m)">
                                    <span class="mt-2 w-2 h-2 rounded-full flex-shrink-0" :class="m.status === 'new' ? 'bg-secondary' : 'bg-transparent'"
                                        :title="m.status === 'new' ? 'New' : ''"></span>
                                    <span class="min-w-0 flex-1">
                                        <span class="flex items-baseline justify-between gap-3">
                                            <span class="truncate" :class="m.status === 'new' ? 'font-black text-slate-900' : 'font-semibold text-slate-700'">{{ m.name }}</span>
                                            <span class="text-xs text-slate-400 whitespace-nowrap">{{ shortDate(m.createdAt) }}</span>
                                        </span>
                                        <span class="mt-1 flex items-center gap-2">
                                            <span class="px-2 py-0.5 rounded-md text-[11px] font-bold" :class="SUBJECT[m.subject].tone">{{ SUBJECT[m.subject].label }}</span>
                                            <CheckCircle2 v-if="m.status === 'done'" class="w-3.5 h-3.5 text-emerald-500" />
                                        </span>
                                        <span class="mt-1.5 block text-sm text-slate-500 line-clamp-2">{{ m.message }}</span>
                                    </span>
                                </button>
                            </li>
                        </ul>
                    </div>

                    <!-- Message -->
                    <div :class="selected ? '' : 'hidden lg:flex'" class="lg:flex flex-col">
                        <div v-if="!selected" class="m-auto p-10 text-center text-slate-400">
                            <Mail class="w-8 h-8 mx-auto" />
                            <p class="mt-3 text-sm font-semibold">Select a message to read it.</p>
                        </div>
                        <article v-else class="flex flex-col h-full">
                            <header class="px-6 md:px-8 pt-6 pb-5 border-b border-slate-100">
                                <button type="button" class="lg:hidden mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-slate-500" @click="selected = null">
                                    <ArrowLeft class="w-4 h-4" /> All messages
                                </button>
                                <div class="flex flex-wrap items-start justify-between gap-4">
                                    <div class="flex items-center gap-3 min-w-0">
                                        <span class="w-11 h-11 rounded-full bg-primary/10 text-primary font-black flex items-center justify-center flex-shrink-0">{{ initials(selected.name) }}</span>
                                        <div class="min-w-0">
                                            <h2 class="text-lg font-black text-slate-900 truncate">{{ selected.name }}</h2>
                                            <p class="text-sm text-slate-500 break-all">{{ selected.email }}<template v-if="selected.phone"> · {{ selected.phone }}</template></p>
                                        </div>
                                    </div>
                                    <span class="px-2.5 py-1 rounded-lg text-xs font-bold" :class="SUBJECT[selected.subject].tone">{{ SUBJECT[selected.subject].label }}</span>
                                </div>
                                <p class="mt-3 text-xs text-slate-400">
                                    Received {{ longDate(selected.createdAt) }} · written in {{ LANG[selected.locale] || selected.locale }}
                                </p>
                            </header>

                            <div class="px-6 md:px-8 py-6 flex-1">
                                <p class="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-slate-800">{{ selected.message }}</p>
                            </div>

                            <footer class="px-6 md:px-8 py-4 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center gap-2">
                                <a :href="replyHref(selected)" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-light transition">
                                    <Reply class="w-4 h-4" /> Reply by email
                                </a>
                                <button type="button" :class="[ghostBtn, 'inline-flex items-center gap-2']" @click="copyEmail(selected.email)">
                                    <component :is="copied ? Check : Copy" class="w-4 h-4" /> {{ copied ? 'Copied' : 'Copy email' }}
                                </button>
                                <button v-if="selected.status !== 'done'" type="button" :class="[ghostBtn, 'inline-flex items-center gap-2']" @click="setStatus(selected, 'done')">
                                    <CheckCircle2 class="w-4 h-4 text-emerald-500" /> Mark as done
                                </button>
                                <button v-else type="button" :class="[ghostBtn, 'inline-flex items-center gap-2']" @click="setStatus(selected, 'read')">
                                    <RotateCcw class="w-4 h-4" /> Not done
                                </button>
                                <button v-if="selected.status === 'spam'" type="button" :class="[ghostBtn, 'inline-flex items-center gap-2']" @click="setStatus(selected, 'new')">
                                    <ShieldCheck class="w-4 h-4 text-emerald-500" /> Not spam
                                </button>
                                <template v-else>
                                    <button type="button" :class="[ghostBtn, 'inline-flex items-center gap-2']" @click="setStatus(selected, 'new')">
                                        <MailOpen class="w-4 h-4" /> Mark as unread
                                    </button>
                                    <button type="button" :class="[ghostBtn, 'inline-flex items-center gap-2']" @click="setStatus(selected, 'spam')">
                                        <ShieldAlert class="w-4 h-4 text-amber-500" /> Spam
                                    </button>
                                </template>
                                <button type="button" class="ml-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition" @click="remove(selected)">
                                    <Trash2 class="w-4 h-4" /> Delete
                                </button>
                            </footer>
                        </article>
                    </div>
                </div>

                <p class="mt-4 text-xs text-slate-400">These are personal details: delete messages you no longer need.</p>
            </template>
        </div>
    </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import {
    ArrowLeft, Check, CheckCircle2, Copy, Inbox, Loader2, Mail, MailOpen, RefreshCw, Reply, RotateCcw, Search, ShieldAlert, ShieldCheck, Trash2,
} from 'lucide-vue-next'
import AdminLogin from '@/components/admin/AdminLogin.vue'
import AdminMessagesLink from '@/components/admin/AdminMessagesLink.vue'
import SecurityDialog from '@/components/admin/SecurityDialog.vue'
import { adminToken as token, signOut } from '@/services/adminAuth'
import { ApiError, messagesAdmin, unreadMessages } from '@/services/messagesApi'

const ghostBtn = 'px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold hover:bg-slate-100 transition disabled:opacity-60'
const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'new', label: 'New' },
    { id: 'read', label: 'Read' },
    { id: 'done', label: 'Done' },
    { id: 'spam', label: 'Spam' },
]
const SUBJECT = {
    general: { label: 'General inquiry', tone: 'bg-slate-100 text-slate-600' },
    volunteer: { label: 'Volunteering', tone: 'bg-emerald-50 text-emerald-700' },
    partnership: { label: 'Partnership', tone: 'bg-sky-50 text-sky-700' },
    donation: { label: 'Donation', tone: 'bg-orange-50 text-orange-700' },
}
const LANG = { en: 'English', kh: 'Khmer', fr: 'French' }

const messages = ref([])
const counts = ref({ new: 0, read: 0, done: 0, spam: 0 })
const loading = ref(false)
const filter = ref('all')
const search = ref('')
const selected = ref(null)
const notice = ref(null)
const loginNotice = ref('')
const securityOpen = ref(false)
const copied = ref(false)

// "All" leaves out spam; spam is only under its own filter.
const countOf = (id) => (id === 'all' ? counts.value.new + counts.value.read + counts.value.done : counts.value[id] || 0)

const shown = computed(() => {
    const q = search.value.trim().toLowerCase()
    return messages.value.filter((m) =>
        (filter.value === 'all' ? m.status !== 'spam' : m.status === filter.value) &&
        (!q || `${m.name} ${m.email} ${m.phone} ${m.message}`.toLowerCase().includes(q)))
})

function flash(text, type = 'success') {
    notice.value = { text, type }
    setTimeout(() => { if (notice.value?.text === text) notice.value = null }, 4000)
}
function handleError(err) {
    if (err instanceof ApiError && err.status === 401) {
        signOut({ server: false })
        loginNotice.value = 'Your session has expired. Please sign in again.'
    } else flash(err.message || 'Something went wrong', 'error')
}

function applyCounts(c) {
    counts.value = c
    unreadMessages.value = c.new
}

async function load() {
    loading.value = true
    try {
        const data = await messagesAdmin.list()
        messages.value = data.messages
        applyCounts(data.counts)
        if (selected.value) selected.value = data.messages.find((m) => m.id === selected.value.id) || null
    } catch (err) {
        handleError(err)
    } finally {
        loading.value = false
    }
}

function replace(updated) {
    const i = messages.value.findIndex((m) => m.id === updated.id)
    if (i >= 0) messages.value[i] = updated
    if (selected.value?.id === updated.id) selected.value = updated
}

async function setStatus(m, status, quiet = false) {
    try {
        const data = await messagesAdmin.setStatus(m.id, status)
        replace(data.message)
        applyCounts(data.counts)
        if (status === 'new') selected.value = null
        if (!quiet) flash({ done: 'Marked as done.', new: m.status === 'spam' ? 'Moved to the inbox.' : 'Marked as unread.', spam: 'Moved to spam.', read: 'Moved back to read.' }[status])
    } catch (err) {
        handleError(err)
    }
}

function open(m) {
    selected.value = m
    copied.value = false
    if (m.status === 'new') setStatus(m, 'read', true) // opening a message marks it read
}

async function remove(m) {
    if (!confirm(`Delete the message from ${m.name}? This cannot be undone.`)) return
    try {
        const data = await messagesAdmin.remove(m.id)
        messages.value = messages.value.filter((x) => x.id !== m.id)
        applyCounts(data.counts)
        selected.value = null
        flash('Message deleted.')
    } catch (err) {
        handleError(err)
    }
}

function replyHref(m) {
    const subject = `Re: ${SUBJECT[m.subject].label} - Promoting Skills for Success`
    const quoted = m.message.split('\n').map((l) => `> ${l}`).join('\n')
    const body = `Dear ${m.name},\n\n\n\n---\n${longDate(m.createdAt)}, ${m.name} wrote:\n${quoted}`
    return `mailto:${m.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

async function copyEmail(email) {
    try {
        await navigator.clipboard.writeText(email)
        copied.value = true
        setTimeout(() => { copied.value = false }, 2000)
    } catch {
        window.prompt('Email address', email)
    }
}

// SQLite times are UTC ("2026-12-23 08:30:00").
const toDate = (s) => new Date(`${s.replace(' ', 'T')}Z`)
function shortDate(s) {
    const d = toDate(s)
    const today = new Date()
    return d.toDateString() === today.toDateString()
        ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
        : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() !== today.getFullYear() && { year: 'numeric' }) })
}
const longDate = (s) => toDate(s).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

function logout() {
    signOut()
}
function onSecuritySessionExpired() {
    securityOpen.value = false
    signOut({ server: false })
    loginNotice.value = 'Your session has expired. Please sign in again.'
}

watch(token, (now, before) => {
    if (now && !before) {
        loginNotice.value = ''
        load()
    }
})
onMounted(() => { if (token.value) load() })
</script>
