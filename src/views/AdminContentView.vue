<template>
    <div class="bg-slate-50 min-h-screen text-slate-800 font-sans pt-28 pb-32 px-4 md:px-8">
        <div class="max-w-7xl mx-auto">

            <AdminLogin v-if="!token" title="Website Content" :notice="loginNotice" />

            <template v-else>
                <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <h1 class="text-2xl md:text-3xl font-black text-slate-900">Website Content</h1>
                    <div class="flex flex-wrap gap-2">
                        <button type="button" :class="tab === 'text' ? primaryBtn : ghostBtn" @click="setTab('text')">Page text</button>
                        <button type="button" :class="tab === 'lists' ? primaryBtn : ghostBtn" @click="setTab('lists')">Lists</button>
                        <button type="button" :class="tab === 'media' ? primaryBtn : ghostBtn" @click="setTab('media')">Images &amp; documents</button>
                        <router-link :to="{ name: 'admin-career' }" :class="ghostBtn">Careers</router-link>
                        <router-link :to="{ name: 'admin-blog' }" :class="ghostBtn">News &amp; Events</router-link>
                        <AdminMessagesLink />
                        <button type="button" :class="ghostBtn" @click="securityOpen = true">Security</button>
                        <button type="button" :class="ghostBtn" @click="logout">Sign out</button>
                    </div>
                </div>

                <SecurityDialog :open="securityOpen" @close="securityOpen = false" @session-expired="onSecuritySessionExpired" />

                <p v-if="notice" class="mb-4 rounded-xl px-4 py-3 text-sm"
                    :class="notice.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'">
                    {{ notice.text }}
                </p>

                <!-- ============ Text ============ -->
                <div v-if="tab === 'text'" class="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6 items-start">
                    <nav class="bg-white rounded-[1.5rem] border border-slate-100 p-3 lg:sticky lg:top-28 space-y-1">
                        <button v-for="s in SECTIONS" :key="s.id" type="button" @click="selectSection(s.id)"
                            class="w-full text-left px-3 py-2 rounded-xl text-sm font-bold transition flex justify-between items-center"
                            :class="section === s.id && !search ? 'bg-primary text-white' : 'hover:bg-slate-100'">
                            <span>{{ s.label }}</span>
                            <span v-if="s.id === 'getInvolved' && !siteSettings.getInvolved" class="ml-auto mr-1.5 px-1.5 rounded-md text-[10px] font-black uppercase"
                                :class="section === s.id && !search ? 'bg-white/20' : 'bg-slate-100 text-slate-500'">Off</span>
                            <span v-if="dirtyCount(s.id)" class="w-2 h-2 rounded-full bg-secondary" title="Unsaved changes"></span>
                        </button>
                    </nav>

                    <div class="space-y-5 min-w-0">
                        <!-- Get Involved (the Donate page) can be switched off -->
                        <section v-if="section === 'getInvolved' && !search" class="rounded-[1.5rem] border p-5 flex flex-col md:flex-row md:items-center gap-4 transition"
                            :class="siteSettings.getInvolved ? 'bg-green-50/70 border-green-100' : 'bg-white border-slate-200'">
                            <span class="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0" :class="siteSettings.getInvolved ? 'bg-green-500 text-white' : 'bg-slate-100 text-slate-500'">
                                <component :is="siteSettings.getInvolved ? Eye : EyeOff" class="w-6 h-6" />
                            </span>
                            <div class="flex-1 min-w-0">
                                <h2 class="font-black text-slate-900">{{ siteSettings.getInvolved ? 'Get Involved is on' : 'Get Involved is off' }}</h2>
                                <p class="text-sm text-slate-600 mt-0.5">
                                    <template v-if="siteSettings.getInvolved">Visitors see the Donate button in the top bar, the floating Donate button when they scroll, the footer link and the button on the home page.</template>
                                    <template v-else>Hidden from visitors: no Donate buttons (top bar and floating), no footer link, no home page button, and /get-involved shows "page not found" (also when you are signed in). You can still edit it and use Preview page.</template>
                                </p>
                            </div>
                            <router-link v-if="!siteSettings.getInvolved" :to="{ path: '/get-involved', query: { preview: '1' } }" :class="[ghostBtn, 'self-start md:self-auto whitespace-nowrap']">Preview page</router-link>
                            <button type="button" role="switch" :aria-checked="siteSettings.getInvolved" :disabled="switchingGetInvolved" aria-label="Get Involved page on the website"
                                class="self-start md:self-auto inline-flex items-center gap-3 pl-2 pr-4 py-2 rounded-2xl font-bold text-sm border transition disabled:opacity-60"
                                :class="siteSettings.getInvolved ? 'bg-green-600 border-green-600 text-white hover:bg-green-700' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'"
                                @click="toggleGetInvolved">
                                <span class="relative w-11 h-6 rounded-full transition" :class="siteSettings.getInvolved ? 'bg-white/30' : 'bg-slate-200'">
                                    <span class="absolute top-0.5 w-5 h-5 rounded-full shadow transition-all bg-white" :class="siteSettings.getInvolved ? 'left-[1.375rem]' : 'left-0.5'"></span>
                                </span>
                                {{ switchingGetInvolved ? 'Saving...' : siteSettings.getInvolved ? 'On' : 'Off' }}
                            </button>
                        </section>

                        <!-- Language tabs -->
                        <div class="flex flex-wrap items-center gap-3">
                            <div class="inline-flex bg-white border border-slate-200 rounded-2xl p-1 gap-1" role="tablist" aria-label="Language">
                                <button v-for="l in LANG_TABS" :key="l" type="button" role="tab" :aria-selected="lang === l"
                                    class="px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-2"
                                    :class="lang === l ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'"
                                    @click="setLang(l)">
                                    <span>{{ LOCALE_NAMES[l] }}</span>
                                    <span v-if="dirtyInLang(l)" class="min-w-5 h-5 px-1.5 rounded-full text-[11px] leading-5 text-center"
                                        :class="lang === l ? 'bg-white text-secondary' : 'bg-secondary text-white'"
                                        :title="`${dirtyInLang(l)} unsaved change(s)`">{{ dirtyInLang(l) }}</span>
                                </button>
                            </div>
                            <a v-if="!search && currentSection?.page" :href="pageHref(currentSection.page)" target="_blank"
                                :class="[ghostBtn, 'ml-auto']">Open page ↗</a>
                        </div>

                        <input v-model="search" type="search" placeholder="Search text on all pages..."
                            :class="inputClass" />

                        <p v-if="section === 'ourTeam' && !search" class="text-sm bg-sky-50 text-primary-dark rounded-xl px-4 py-3">
                            Team members are edited in the
                            <button type="button" class="font-bold underline" @click="setTab('lists')">Lists</button> tab.
                        </p>

                        <p v-if="!groups.length" class="bg-white rounded-[1.5rem] p-6 text-center text-slate-500 border border-slate-100">
                            No text matches “{{ search }}”.
                        </p>

                        <section v-for="g in groups" :key="g.id" class="bg-white rounded-[1.5rem] border border-slate-100 overflow-hidden">
                            <h2 class="px-6 py-4 border-b border-slate-100 font-black text-slate-900 flex items-baseline gap-2">
                                <span v-if="search" class="text-slate-400 font-bold">{{ g.page }} ›</span>
                                {{ g.label }}
                            </h2>
                            <div class="divide-y divide-slate-100">
                                <div v-for="key in g.keys" :key="key" class="px-6 py-5">
                                    <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                                        <label :for="`f-${key}`" class="text-sm font-bold text-slate-700" :title="key">{{ fieldLabel(key) }}</label>
                                        <span class="flex items-center gap-3 text-xs">
                                            <span v-if="isDirty(lang, key)" class="font-bold text-secondary">Not saved</span>
                                            <span v-else-if="isEdited(lang, key)" class="font-bold text-primary-dark">Edited</span>
                                            <button v-if="isEdited(lang, key)" type="button" class="text-slate-500 hover:text-red-600 hover:underline"
                                                title="Put back the original text" @click="restoreText(lang, key)">Restore original</button>
                                        </span>
                                    </div>
                                    <textarea :id="`f-${key}`" :value="current(lang, key)" @input="setText(lang, key, $event.target.value)"
                                        :rows="rowsFor(current(lang, key))" :lang="lang === 'kh' ? 'km' : lang"
                                        :placeholder="lang === 'en' ? '' : 'Not translated yet'"
                                        class="auto-grow w-full rounded-xl border px-4 py-3 text-[15px] leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                                        :class="isDirty(lang, key) ? 'border-secondary bg-orange-50/40' : 'border-slate-200'"></textarea>
                                    <p v-if="lang !== 'en' && current('en', key)" class="mt-2 text-xs text-slate-500 leading-relaxed">
                                        <span class="font-bold uppercase tracking-wider text-[10px] text-slate-400 mr-1">English</span>
                                        {{ plain(current('en', key)) }}
                                    </p>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>

                <!-- ============ Team & partners ============ -->
                <AdminListsEditor v-else-if="tab === 'lists'" ref="listsEditor" :token="token"
                    @notice="flash" @error="handleError" />

                <!-- ============ Images & documents ============ -->
                <div v-else class="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6 items-start">
                    <nav class="bg-white rounded-[1.5rem] border border-slate-100 p-3 lg:sticky lg:top-28 space-y-4" aria-label="Folders">
                        <div class="space-y-0.5">
                            <button v-for="v in MEDIA_VIEWS" :key="v.id" type="button" @click="selectFolder(v.id)" :class="folderBtn(v.id)">
                                <span class="truncate">{{ v.label }}</span>
                                <span :class="countPill(v.id)">{{ folderCount(v.id) }}</span>
                            </button>
                        </div>
                        <div v-for="g in folderGroups" :key="g.name">
                            <p class="px-3 mb-1 text-[10px] font-black uppercase tracking-widest text-slate-400">{{ g.name }}</p>
                            <button v-for="f in g.folders" :key="f.id" type="button" @click="selectFolder(f.id)" :class="folderBtn(f.id)">
                                <span class="truncate">{{ f.label }}</span>
                                <span class="flex items-center gap-1.5 flex-shrink-0">
                                    <span v-if="replacedIn(f.id)" class="w-2 h-2 rounded-full"
                                        :class="mediaFolder === f.id ? 'bg-white' : 'bg-primary'" title="Has replaced files"></span>
                                    <span :class="countPill(f.id)">{{ folderCount(f.id) }}</span>
                                </span>
                            </button>
                        </div>
                    </nav>

                    <div class="space-y-5 min-w-0">
                        <header class="bg-white rounded-[1.5rem] border border-slate-100 p-6 space-y-5">
                            <div>
                                <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">{{ mediaSearch ? 'Search' : currentFolder.group }}</p>
                                <h2 class="mt-1 text-2xl font-black text-slate-900">
                                    {{ mediaSearch ? `Results for “${mediaSearch}”` : currentFolder.label }}
                                </h2>
                                <p class="mt-1 text-sm text-slate-500 max-w-3xl">
                                    Click <b>Replace</b> or drop a file on a card. Images: PNG, JPG, WEBP or GIF; documents: PDF; max 10 MB.
                                    Use the same shape as the original (the size is shown under each image) so the page layout stays the same.
                                </p>
                            </div>
                            <div class="flex flex-wrap items-center gap-3">
                                <div class="inline-flex bg-slate-50 border border-slate-200 rounded-2xl p-1 gap-1" role="tablist" aria-label="File type">
                                    <button v-for="t in MEDIA_TYPES" :key="t.id" type="button" role="tab" :aria-selected="mediaType === t.id"
                                        class="px-4 py-2 rounded-xl text-sm font-bold transition"
                                        :class="mediaType === t.id ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-white'"
                                        @click="mediaType = t.id">{{ t.label }}</button>
                                </div>
                                <div class="relative flex-1 min-w-[220px]">
                                    <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input v-model="mediaSearch" type="search" placeholder="Search all files by name..." :class="[inputClass, '!pl-10']" />
                                </div>
                            </div>
                        </header>

                        <p v-if="!mediaItems.length" class="bg-white rounded-[1.5rem] p-10 text-center text-slate-500 border border-slate-100">
                            {{ mediaFolder === 'replaced' && !mediaSearch ? 'No file has been replaced yet.' : 'No files match.' }}
                        </p>

                        <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                            <article v-for="a in mediaItems" :key="a.key"
                                class="group bg-white rounded-2xl border shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
                                :class="dragKey === a.key ? 'border-primary ring-4 ring-primary/20' : media[a.key] ? 'border-primary/50' : 'border-slate-100'"
                                @dragover.prevent="dragKey = a.key" @dragleave="dragKey = null" @drop.prevent="dropMedia(a.key, $event)">
                                <div class="relative aspect-[4/3] flex items-center justify-center p-3 overflow-hidden"
                                    :class="isDoc(a.key) ? 'bg-red-50/60' : 'checker'">
                                    <img v-if="!isDoc(a.key)" :src="asset(a.url)" :alt="fileName(a.key)" loading="lazy"
                                        class="max-w-full max-h-full object-contain" @load="onImageLoad(a.key, $event)" />
                                    <span v-else class="flex flex-col items-center gap-2 text-red-500">
                                        <FileText class="w-12 h-12" stroke-width="1.5" />
                                        <span class="text-xs font-black tracking-widest">PDF</span>
                                    </span>

                                    <span v-if="media[a.key]" class="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-primary text-white text-[10px] font-black uppercase tracking-wider shadow-sm">
                                        Replaced
                                    </span>

                                    <!-- Hover actions -->
                                    <div class="absolute inset-0 bg-slate-900/55 flex items-center justify-center gap-2 transition"
                                        :class="uploading === a.key || dragKey === a.key ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'">
                                        <span v-if="uploading === a.key" class="text-white text-sm font-bold">Uploading...</span>
                                        <span v-else-if="dragKey === a.key" class="text-white text-sm font-bold flex items-center gap-2"><Upload class="w-4 h-4" /> Drop to replace</span>
                                        <template v-else>
                                            <label class="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold hover:bg-sky-50 transition">
                                                <Upload class="w-3.5 h-3.5" /> Replace
                                                <input type="file" class="sr-only" :accept="acceptFor(a.key)" @change="replaceMedia(a.key, $event)" />
                                            </label>
                                            <a :href="asset(a.url)" target="_blank" title="View"
                                                class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-white/20 text-white hover:bg-white/30 transition">
                                                <Eye class="w-4 h-4" />
                                            </a>
                                        </template>
                                    </div>
                                </div>
                                <div class="px-3 py-2.5 border-t border-slate-100 flex items-center gap-2">
                                    <div class="min-w-0 flex-1">
                                        <p class="text-xs font-bold text-slate-800 truncate" :title="a.key">{{ fileName(a.key) }}</p>
                                        <p class="text-[11px] text-slate-400 truncate">
                                            {{ isDoc(a.key) ? 'PDF document' : imageSize[a.key] || 'Image' }}<template v-if="mediaSearch || mediaFolder === 'all' || mediaFolder === 'replaced'"> · {{ folderPath(folderOf(a.key)) }}</template>
                                        </p>
                                    </div>
                                    <button v-if="media[a.key]" type="button" title="Restore original" @click="restoreMedia(a.key)"
                                        class="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition flex-shrink-0">
                                        <RotateCcw class="w-4 h-4" />
                                    </button>
                                    <label v-else title="Replace" class="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-primary-dark hover:bg-sky-50 transition cursor-pointer flex-shrink-0">
                                        <Upload class="w-4 h-4" />
                                        <input type="file" class="sr-only" :accept="acceptFor(a.key)" @change="replaceMedia(a.key, $event)" />
                                    </label>
                                </div>
                            </article>
                        </div>
                    </div>
                </div>

                <!-- Save bar -->
                <div v-if="tab === 'text' && dirtyKeys.length"
                    class="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-2xl px-4 py-3">
                    <div class="max-w-7xl mx-auto flex items-center justify-between gap-4 pr-20">
                        <span class="text-sm font-bold">{{ dirtyKeys.length }} unsaved change{{ dirtyKeys.length > 1 ? 's' : '' }}</span>
                        <div class="flex gap-2">
                            <button type="button" :class="ghostBtn" @click="discard">Discard</button>
                            <button type="button" :disabled="busy" :class="secondaryBtn" @click="saveTexts">Save changes</button>
                        </div>
                    </div>
                </div>
            </template>
        </div>
    </div>
</template>

<script setup>
import { computed, reactive, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { ApiError } from '@/services/api'
import { adminToken as token, signOut, checkSession } from '@/services/adminAuth'
import AdminLogin from '@/components/admin/AdminLogin.vue'
import SecurityDialog from '@/components/admin/SecurityDialog.vue'
import { Eye, EyeOff, FileText, RotateCcw, Search, Upload } from 'lucide-vue-next'
import {
    ASSETS, LOCALES, asset, contentAdmin, defaultTexts, media, refreshContent, siteSettings, textOverrides,
} from '@/content'
import { LIST_TEXT_KEYS } from '@/content/lists'
import AdminListsEditor from '@/components/admin/AdminListsEditor.vue'
import AdminMessagesLink from '@/components/admin/AdminMessagesLink.vue'

const SECTIONS = [
    { id: 'common', label: 'Navigation & footer', page: '/' },
    { id: 'home', label: 'Home', page: '/' },
    { id: 'about', label: 'About us', page: '/about' },
    { id: 'ourTeam', label: 'Our Team', page: '/team' },
    { id: 'programs', label: 'Programs', page: '/programs' },
    { id: 'impact', label: 'Impact', page: '/impact' },
    { id: 'getInvolved', label: 'Get Involved', page: '/get-involved' },
    { id: 'contact', label: 'Contact', page: '/contact' },
    { id: 'career', label: 'Careers', page: '/careers' },
    { id: 'notFound', label: 'Page not found', page: null },
]
const LOCALE_NAMES = { en: 'English', fr: 'Français', kh: 'ខ្មែរ Khmer' }
const LANG_TABS = ['en', 'kh', 'fr']

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary'
const primaryBtn = 'px-4 py-2 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-light transition disabled:opacity-60'
const secondaryBtn = 'px-4 py-2 rounded-xl bg-secondary text-white text-sm font-bold hover:bg-secondary-light transition disabled:opacity-60'
const ghostBtn = 'px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold hover:bg-slate-100 transition'

// ---------- auth (same sign-in as the Careers admin) ----------

const EXPIRED = 'Your session has expired. Please sign in again.'
const loginNotice = ref('')
const busy = ref(false)
const notice = ref(null)

function flash(text, type = 'success') {
    notice.value = { text, type }
    setTimeout(() => { if (notice.value?.text === text) notice.value = null }, 5000)
}

function handleError(err) {
    if (err instanceof ApiError && err.status === 401) {
        signOut({ server: false })
        loginNotice.value = EXPIRED
    } else {
        flash(err.message || 'Something went wrong', 'error')
    }
}

// Load data once signed in. (Watching the token: the login form is already gone when it would emit an event.)
watch(token, (now, before) => { if (now && !before) onSignedIn() })

function onSignedIn() {
    loginNotice.value = ''
    refreshContent()
}

function logout() {
    signOut()
}

const securityOpen = ref(false)

// ---------- Get Involved on / off ----------

const switchingGetInvolved = ref(false)
async function toggleGetInvolved() {
    const next = !siteSettings.getInvolved
    if (!next && !confirm('Switch off Get Involved? Visitors will no longer see the page or the Donate button.')) return
    switchingGetInvolved.value = true
    try {
        const { enabled } = await contentAdmin.setGetInvolved(token.value, next)
        siteSettings.getInvolved = enabled // the menu updates at once
        flash(enabled ? 'Get Involved is on: visitors can see it now.' : 'Get Involved is off: it is hidden from visitors.')
    } catch (err) {
        handleError(err)
    } finally {
        switchingGetInvolved.value = false
    }
}
function onSecuritySessionExpired() {
    securityOpen.value = false
    signOut({ server: false })
    loginNotice.value = EXPIRED
}

// ---------- text ----------

const tab = ref('text')
const listsEditor = ref(null)

function setTab(next) {
    if (tab.value === 'lists' && next !== 'lists' && listsEditor.value?.dirty
        && !confirm('Discard unsaved changes to the list?')) return
    tab.value = next
    // The Lists tab may have changed the language: pick it up.
    if (next === 'text' && LANG_TABS.includes(localStorage.getItem(LANG_KEY))) lang.value = localStorage.getItem(LANG_KEY)
}
const section = ref('home')
const search = ref('')
const edits = reactive({}) // `${locale}|${key}` -> unsaved text

// Team names/roles are edited with the lists (Team & partners tab), so they're not listed here.
const allKeys = [...new Set(LOCALES.flatMap((l) => Object.keys(defaultTexts[l])))].filter((k) => !LIST_TEXT_KEYS.has(k)).sort((a, b) =>
    Object.keys(defaultTexts.en).indexOf(a) - Object.keys(defaultTexts.en).indexOf(b),
)
const currentSection = computed(() => SECTIONS.find((s) => s.id === section.value))

const saved = (l, key) => textOverrides[l]?.[key] ?? defaultTexts[l][key] ?? ''
const current = (l, key) => edits[`${l}|${key}`] ?? saved(l, key)
const isEdited = (l, key) => textOverrides[l]?.[key] !== undefined
const isDirty = (l, key) => `${l}|${key}` in edits

function setText(l, key, value) {
    if (value === saved(l, key)) delete edits[`${l}|${key}`]
    else edits[`${l}|${key}`] = value
}

// Language being edited (remembered between visits).
const LANG_KEY = 'pss_admin_lang'
const lang = ref(LANG_TABS.includes(localStorage.getItem(LANG_KEY)) ? localStorage.getItem(LANG_KEY) : 'en')
function setLang(l) {
    lang.value = l
    localStorage.setItem(LANG_KEY, l)
}

// "mission_vision" -> "Mission vision", "policy4Title" -> "Policy 4 title"
const pretty = (seg) => {
    const words = seg.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([a-zA-Z])(\d)/g, '$1 $2')
        .replace(/_/g, ' ').trim().toLowerCase()
    return words.charAt(0).toUpperCase() + words.slice(1)
}
const groupOf = (key) => { const p = key.split('.'); return p.length > 2 ? p[1] : '' }
const fieldLabel = (key) => {
    const p = key.split('.')
    return (p.length > 2 ? p.slice(2) : p.slice(1)).map(pretty).join(' › ')
}
// Text without HTML tags, for the English reference line.
const plain = (text) => new DOMParser().parseFromString(text, 'text/html').body.textContent

const entries = computed(() => {
    const q = search.value.trim().toLowerCase()
    if (!q) return allKeys.filter((k) => k.split('.')[0] === section.value)
    return allKeys.filter(
        (k) => k.toLowerCase().includes(q) || fieldLabel(k).toLowerCase().includes(q)
            || LOCALES.some((l) => current(l, k).toLowerCase().includes(q)),
    )
})

// Entries grouped by part of the page (home.hero.* -> "Hero").
const groups = computed(() => {
    const map = new Map()
    for (const key of entries.value) {
        const pageId = key.split('.')[0]
        const id = `${pageId}.${groupOf(key)}`
        if (!map.has(id)) {
            map.set(id, {
                id,
                page: SECTIONS.find((s) => s.id === pageId)?.label || pretty(pageId),
                label: groupOf(key) ? pretty(groupOf(key)) : 'General',
                keys: [],
            })
        }
        map.get(id).keys.push(key)
    }
    return [...map.values()]
})

const dirtyKeys = computed(() => Object.keys(edits))
const dirtyCount = (id) => dirtyKeys.value.filter((k) => k.split('|')[1].split('.')[0] === id).length
const dirtyInLang = (l) => dirtyKeys.value.filter((k) => k.startsWith(`${l}|`)).length

function selectSection(id) {
    section.value = id
    search.value = ''
    window.scrollTo({ top: 0 })
}

const rowsFor = (text) => Math.min(14, Math.max(1, Math.ceil(text.length / 95) + (text.match(/\n/g)?.length || 0)))

function pageHref(path) {
    return `${import.meta.env.BASE_URL.replace(/\/$/, '')}${path}`
}

async function saveTexts() {
    // Text equal to the original is sent as null, which removes the edit on the server.
    const changes = dirtyKeys.value.map((k) => {
        const [locale, key] = k.split('|')
        const value = edits[k]
        return { locale, key, value: value === (defaultTexts[locale][key] ?? '') ? null : value }
    })
    busy.value = true
    try {
        await contentAdmin.saveTexts(token.value, changes)
        await refreshContent()
        for (const k of Object.keys(edits)) delete edits[k]
        flash(`Saved ${changes.length} change${changes.length > 1 ? 's' : ''}. The website is updated.`)
    } catch (err) {
        handleError(err)
    } finally {
        busy.value = false
    }
}

async function restoreText(l, key) {
    if (!confirm(`Restore the original ${LOCALE_NAMES[l]} text?\n\n${defaultTexts[l][key] ?? ''}`)) return
    busy.value = true
    try {
        await contentAdmin.saveTexts(token.value, [{ locale: l, key, value: null }])
        await refreshContent()
        delete edits[`${l}|${key}`]
        flash('Original text restored.')
    } catch (err) {
        handleError(err)
    } finally {
        busy.value = false
    }
}

function discard() {
    if (!confirm('Discard all unsaved changes?')) return
    for (const k of Object.keys(edits)) delete edits[k]
}

// Warn before leaving with unsaved text.
const warnUnload = (e) => { if (dirtyKeys.value.length) e.preventDefault() }
onBeforeRouteLeave(() => !dirtyKeys.value.length || confirm('You have unsaved changes. Leave anyway?'))

// ---------- images & documents ----------

const mediaSearch = ref('')
const mediaFolder = ref('all') // 'all', 'replaced' or a folder such as 'images/staffs'
const mediaType = ref('all') // 'all', 'image' or 'doc'
const uploading = ref(null)
const dragKey = ref(null)
const imageSize = reactive({}) // key -> "1200 × 800 px"
const isDoc = (key) => key.toLowerCase().endsWith('.pdf')
const fileName = (key) => key.split('/').at(-1)
const folderOf = (key) => key.split('/').slice(0, -1).join('/')
const acceptFor = (key) => (isDoc(key) ? '.pdf' : '.png,.jpg,.jpeg,.webp,.gif')

const MEDIA_VIEWS = [{ id: 'all', label: 'All files' }, { id: 'replaced', label: 'Replaced' }]
const MEDIA_TYPES = [{ id: 'all', label: 'All' }, { id: 'image', label: 'Images' }, { id: 'doc', label: 'Documents' }]
// Friendly names for asset folders; others are derived from the folder name.
const FOLDER_NAMES = {
    images: 'General', 'images/staffs': 'Team photos', 'images/support_program': 'Support program',
    'images/selections': 'Selection steps', 'images/life_skills': 'Life skills', doc: 'Curriculums',
    'images/partners': 'Partners (other)', 'doc/policies': 'Policies', 'images/partners/ngos': 'NGOs',
}
const prettyName = (seg) => seg.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
function folderLabel(folder) {
    if (FOLDER_NAMES[folder]) return FOLDER_NAMES[folder]
    return prettyName(folder.split('/').at(-1))
}
// With the group, for cards outside their folder view: "Partner logos › Banks".
const folderPath = (folder) => (folder.startsWith('images/partners/') ? `Partner logos › ${folderLabel(folder)}` : folderLabel(folder))

const folderGroups = computed(() => {
    const folders = [...new Set(ASSETS.map((a) => folderOf(a.key)))].sort((x, y) => folderLabel(x).localeCompare(folderLabel(y)))
    const group = (name, test) => ({ name, folders: folders.filter(test).map((id) => ({ id, label: folderLabel(id) })) })
    return [
        group('Images', (f) => f.startsWith('images') && !f.startsWith('images/partners/')),
        group('Partner logos', (f) => f.startsWith('images/partners/')),
        group('Documents', (f) => f.startsWith('doc')),
    ].filter((g) => g.folders.length)
})
const currentFolder = computed(() => {
    const view = MEDIA_VIEWS.find((v) => v.id === mediaFolder.value)
    if (view) return { label: view.label, group: 'Images & documents' }
    const g = folderGroups.value.find((x) => x.folders.some((f) => f.id === mediaFolder.value))
    return { label: folderLabel(mediaFolder.value), group: g?.name || '' }
})

const inFolder = (a, id) => id === 'all' || (id === 'replaced' ? !!media[a.key] : folderOf(a.key) === id)
const folderCount = (id) => ASSETS.filter((a) => inFolder(a, id)).length
const replacedIn = (id) => ASSETS.some((a) => folderOf(a.key) === id && media[a.key])

const mediaItems = computed(() => {
    const q = mediaSearch.value.trim().toLowerCase()
    return ASSETS.filter((a) => (q ? a.key.toLowerCase().includes(q) : inFolder(a, mediaFolder.value)))
        .filter((a) => mediaType.value === 'all' || (mediaType.value === 'doc') === isDoc(a.key))
})

function selectFolder(id) {
    mediaFolder.value = id
    mediaSearch.value = ''
    window.scrollTo({ top: 0 })
}
const folderBtn = (id) => [
    'w-full text-left px-3 py-2 rounded-xl text-sm font-bold transition flex items-center justify-between gap-2',
    mediaFolder.value === id && !mediaSearch.value ? 'bg-primary text-white' : 'text-slate-700 hover:bg-slate-100',
]
const countPill = (id) => [
    'min-w-6 h-5 px-1.5 rounded-full text-[11px] leading-5 text-center flex-shrink-0',
    mediaFolder.value === id && !mediaSearch.value ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500',
]

function onImageLoad(key, event) {
    const { naturalWidth: w, naturalHeight: h } = event.target
    if (w) imageSize[key] = `${w} × ${h} px`
}

function dropMedia(key, event) {
    dragKey.value = null
    const file = event.dataTransfer?.files?.[0]
    if (file) uploadMediaFile(key, file)
}

function replaceMedia(key, event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) uploadMediaFile(key, file)
}

async function uploadMediaFile(key, file) {
    uploading.value = key
    try {
        await contentAdmin.uploadMedia(token.value, key, file)
        await refreshContent()
        flash(`${fileName(key)} replaced. The website is updated.`)
    } catch (err) {
        handleError(err)
    } finally {
        uploading.value = null
    }
}

async function restoreMedia(key) {
    if (!confirm(`Restore the original ${fileName(key)}?`)) return
    try {
        await contentAdmin.restoreMedia(token.value, key)
        await refreshContent()
        flash(`${fileName(key)} restored.`)
    } catch (err) {
        handleError(err)
    }
}

onMounted(() => {
    window.addEventListener('beforeunload', warnUnload)
    if (token.value) checkSession().then(refreshContent).catch(handleError)
})
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnUnload))
</script>

<style scoped>
/* Light checkerboard behind images, so transparent logos stay visible. */
.checker {
    background-color: #f8fafc;
    background-image: linear-gradient(45deg, #eef2f6 25%, transparent 25%), linear-gradient(-45deg, #eef2f6 25%, transparent 25%),
        linear-gradient(45deg, transparent 75%, #eef2f6 75%), linear-gradient(-45deg, transparent 75%, #eef2f6 75%);
    background-size: 16px 16px;
    background-position: 0 0, 0 8px, 8px -8px, -8px 0;
}

/* Text boxes grow with their text (where supported; elsewhere `rows` sets the height). */
.auto-grow {
    field-sizing: content;
    min-height: 3.25rem;
}
</style>
