<template>
    <div class="bg-slate-50 min-h-screen text-slate-800 font-sans pt-28 pb-16 px-4 md:px-8">
        <div class="max-w-7xl mx-auto">

            <AdminLogin v-if="!token" title="Careers Admin" :notice="loginNotice" />

            <template v-else>
                <!-- ============ Header ============ -->
                <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <h1 class="text-2xl md:text-3xl font-black text-slate-900">Careers</h1>
                    <div class="flex flex-wrap gap-2">
                        <button type="button" :class="tab === 'jobs' ? primaryBtn : ghostBtn" @click="tab = 'jobs'">
                            Jobs <span class="opacity-70 font-medium">({{ jobs.length }})</span>
                        </button>
                        <button type="button" :class="[tab === 'applications' ? primaryBtn : ghostBtn, 'inline-flex items-center gap-2']"
                            @click="openApplications(null)">
                            Applications
                            <span v-if="totals.new" class="min-w-5 h-5 px-1.5 rounded-full text-[11px] leading-5 text-center"
                                :class="tab === 'applications' ? 'bg-white text-secondary' : 'bg-secondary text-white'"
                                :title="`${totals.new} new`">{{ totals.new }}</span>
                        </button>
                        <router-link :to="{ name: 'admin-content' }" :class="ghostBtn">Website content</router-link>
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

                <!-- ============ Summary ============ -->
                <div v-if="tab === 'jobs'" class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div v-for="s in stats" :key="s.label" class="bg-white rounded-[1.5rem] border border-slate-100 p-5 flex items-center gap-4">
                        <span class="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0" :class="s.tone">
                            <component :is="s.icon" class="w-5 h-5" />
                        </span>
                        <div class="min-w-0">
                            <p class="text-2xl font-black text-slate-900 leading-tight">{{ s.value }}</p>
                            <p class="text-xs font-bold text-slate-500 truncate">{{ s.label }}</p>
                        </div>
                    </div>
                </div>

                <!-- ============ Jobs ============ -->
                <section v-if="tab === 'jobs'" class="space-y-5">
                    <header class="bg-white rounded-[1.5rem] border border-slate-100 p-4 flex flex-wrap items-center gap-3">
                        <div class="inline-flex bg-slate-50 border border-slate-200 rounded-2xl p-1 gap-1" role="tablist" aria-label="Job status">
                            <button v-for="f in JOB_FILTERS" :key="f.id" type="button" role="tab" :aria-selected="jobFilter === f.id"
                                class="px-3.5 py-2 rounded-xl text-sm font-bold transition inline-flex items-center gap-2"
                                :class="jobFilter === f.id ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-white'"
                                @click="jobFilter = f.id">
                                {{ f.label }}
                                <span class="text-[11px] font-medium" :class="jobFilter === f.id ? 'text-white/80' : 'text-slate-400'">{{ jobCount(f.id) }}</span>
                            </button>
                        </div>
                        <div class="relative flex-1 min-w-[200px]">
                            <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input v-model="jobSearch" type="search" placeholder="Search jobs..." :class="[inputClass, '!pl-10']" />
                        </div>
                        <button type="button" :class="[secondaryBtn, 'inline-flex items-center gap-2']" @click="startEdit()">
                            <Plus class="w-4 h-4" /> New job
                        </button>
                    </header>

                    <div v-if="!visibleJobs.length" class="bg-white rounded-[1.5rem] border border-slate-100 p-12 text-center">
                        <span class="mx-auto w-14 h-14 rounded-2xl bg-sky-50 text-primary flex items-center justify-center mb-4">
                            <Briefcase class="w-6 h-6" />
                        </span>
                        <p class="font-bold text-slate-900">{{ jobs.length ? 'No jobs match.' : 'No jobs yet' }}</p>
                        <p v-if="!jobs.length" class="text-sm text-slate-500 mt-1">Create your first job post. It stays hidden until you publish it.</p>
                        <button v-if="!jobs.length" type="button" :class="[secondaryBtn, 'mt-5 inline-flex items-center gap-2']" @click="startEdit()">
                            <Plus class="w-4 h-4" /> New job
                        </button>
                    </div>

                    <article v-for="job in visibleJobs" :key="job.id"
                        class="bg-white rounded-[1.5rem] border border-slate-100 shadow-sm hover:shadow-md transition p-5 flex flex-col md:flex-row md:items-center gap-4">
                        <div class="flex-1 min-w-0">
                            <div class="flex flex-wrap items-center gap-2 mb-1.5">
                                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold" :class="JOB_STATUS[job.status].cls">
                                    {{ JOB_STATUS[job.status].label }}
                                </span>
                                <span v-if="job.status === 'published' && isExpired(job)"
                                    class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-600"
                                    title="The deadline has passed, so the job is no longer shown on the website.">Deadline passed: hidden</span>
                            </div>
                            <button type="button" class="text-left text-lg font-black text-slate-900 hover:text-primary-dark transition truncate max-w-full"
                                @click="startEdit(job)">{{ job.title }}</button>
                            <div class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                <span v-if="job.department" class="inline-flex items-center gap-1.5"><Building2 class="w-3.5 h-3.5" /> {{ job.department }}</span>
                                <span v-if="job.location" class="inline-flex items-center gap-1.5"><MapPin class="w-3.5 h-3.5" /> {{ job.location }}</span>
                                <span class="inline-flex items-center gap-1.5"><Clock class="w-3.5 h-3.5" /> {{ EMPLOYMENT_TYPES[job.employment_type] }}</span>
                                <span class="inline-flex items-center gap-1.5" :class="deadlineTone(job)">
                                    <CalendarDays class="w-3.5 h-3.5" /> {{ deadlineText(job) }}
                                </span>
                            </div>
                        </div>

                        <button type="button" class="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 hover:bg-sky-50 hover:border-sky-100 transition px-4 py-2.5 text-left"
                            title="See applications" @click="openApplications(job.id)">
                            <Users class="w-5 h-5 text-primary" />
                            <span>
                                <span class="block text-lg font-black leading-tight text-slate-900">{{ job.application_count }}</span>
                                <span class="block text-[11px] font-bold text-slate-500">
                                    application{{ job.application_count === 1 ? '' : 's' }}<span v-if="job.new_count" class="text-secondary"> · {{ job.new_count }} new</span>
                                </span>
                            </span>
                        </button>

                        <!-- Actions: same menu as News and Events -->
                        <div class="relative self-end md:self-auto md:pl-1" data-job-menu>
                            <button type="button" :class="[iconBtn, menuFor === job.id && '!bg-slate-100 !text-slate-900']" title="Actions" :aria-label="`Actions for ${job.title}`"
                                aria-haspopup="menu" :aria-expanded="menuFor === job.id" @click="toggleMenu(job.id, $event)"><MoreVertical class="w-4 h-4" /></button>
                            <Transition enter-from-class="opacity-0 scale-95" leave-to-class="opacity-0 scale-95" enter-active-class="transition duration-100" leave-active-class="transition duration-75">
                                <div v-if="menuFor === job.id" :id="`job-menu-${job.id}`" role="menu" :aria-label="`Actions for ${job.title}`"
                                    class="absolute right-0 z-30 w-48 origin-top-right rounded-2xl bg-white border border-slate-100 shadow-xl shadow-slate-200/70 p-1.5"
                                    :class="menuUp ? 'bottom-full mb-2' : 'top-full mt-2'" @keydown="onMenuKey">
                                    <button type="button" role="menuitem" :class="menuItem" @click="closeMenu(); startEdit(job)"><Pencil class="w-4 h-4 text-slate-400" /> Edit</button>
                                    <router-link v-if="job.status === 'published' && !isExpired(job)" :to="`/careers/${job.id}`" target="_blank" role="menuitem"
                                        :class="menuItem" @click="closeMenu()"><ExternalLink class="w-4 h-4 text-slate-400" /> View on website</router-link>
                                    <div class="my-1 h-px bg-slate-100"></div>
                                    <button type="button" role="menuitem" :class="[menuItem, '!text-red-600 hover:!bg-red-50 focus:!bg-red-50']" @click="closeMenu(); removeJob(job)"><Trash2 class="w-4 h-4" /> Delete</button>
                                </div>
                            </Transition>
                        </div>
                    </article>
                </section>

                <!-- ============ Applications ============ -->
                <AdminApplications v-else v-model:job="appJobFilter" :applications="applications" :jobs="jobs" :loading="appsLoading" :busy="busy"
                    @status="changeStatus" @status-many="changeStatuses" @remove="removeApplication" @download-cv="downloadCv" @download-certificate="downloadCertificate" />
            </template>
        </div>

        <!-- ============ Job editor (side panel) ============ -->
        <Transition enter-from-class="opacity-0" leave-to-class="opacity-0" enter-active-class="transition duration-200" leave-active-class="transition duration-200">
            <div v-if="editing" class="fixed inset-0 z-[200] bg-slate-900/40 backdrop-blur-sm" @mousedown.self="cancelEdit()">
                <form class="absolute inset-y-0 right-0 w-full max-w-2xl bg-white shadow-2xl flex flex-col" role="dialog" aria-modal="true"
                    :aria-label="editing.id ? 'Edit job' : 'New job'" @submit.prevent="saveJob">
                    <div class="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100">
                        <div class="min-w-0">
                            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">{{ editing.id ? 'Edit job' : 'New job' }}</p>
                            <h2 class="text-xl font-black text-slate-900 truncate">{{ editing.title || 'Untitled job' }}</h2>
                        </div>
                        <button type="button" :class="iconBtn" title="Close" @click="cancelEdit()"><X class="w-5 h-5" /></button>
                    </div>

                    <div class="flex-1 overflow-y-auto px-6 py-6 space-y-8">
                        <!-- Visibility -->
                        <fieldset>
                            <legend :class="labelClass">Visibility</legend>
                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <label v-for="(meta, s) in JOB_STATUS" :key="s"
                                    class="cursor-pointer rounded-2xl border p-3 transition"
                                    :class="editing.status === s ? 'border-primary bg-sky-50/60 ring-2 ring-primary/20' : 'border-slate-200 hover:bg-slate-50'">
                                    <input v-model="editing.status" type="radio" :value="s" class="sr-only" />
                                    <span class="flex items-center gap-2 text-sm font-bold text-slate-900">
                                        <span class="w-2 h-2 rounded-full" :class="meta.dot"></span>{{ meta.label }}
                                    </span>
                                    <span class="block text-xs text-slate-500 mt-1">{{ meta.hint }}</span>
                                </label>
                            </div>
                        </fieldset>

                        <!-- Basics -->
                        <fieldset class="space-y-4">
                            <legend class="text-sm font-black text-slate-900 mb-3">Basics</legend>
                            <label class="block">
                                <span :class="labelClass">Job title *</span>
                                <input ref="titleInput" v-model="editing.title" @input="formErrors.title = null" maxlength="150" placeholder="e.g. English Teacher"
                                    :class="[inputClass, formErrors.title && errClass]" />
                                <span v-if="formErrors.title" class="text-xs text-red-600 mt-1 block">{{ fieldError(formErrors.title) }}</span>
                            </label>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <label class="block">
                                    <span :class="labelClass">Department</span>
                                    <input v-model="editing.department" maxlength="100" placeholder="e.g. Education" :class="inputClass" />
                                </label>
                                <label class="block">
                                    <span :class="labelClass">Location</span>
                                    <input v-model="editing.location" maxlength="150" placeholder="e.g. Phnom Penh" :class="inputClass" />
                                </label>
                                <label class="block sm:col-span-2">
                                    <span :class="labelClass">Reporting to</span>
                                    <input v-model="editing.reports_to" maxlength="100" placeholder="e.g. Finance Manager" :class="inputClass" />
                                    <span class="text-xs text-slate-400 mt-1 block">Optional. The position this person reports to.</span>
                                </label>
                                <label class="block">
                                    <span :class="labelClass">Employment type</span>
                                    <select v-model="editing.employment_type" :class="inputClass">
                                        <option v-for="(label, value) in EMPLOYMENT_TYPES" :key="value" :value="value">{{ label }}</option>
                                    </select>
                                </label>
                                <label class="block">
                                    <span :class="labelClass">Application deadline</span>
                                    <input v-model="editing.deadline" type="date" @input="formErrors.deadline = null" :class="[inputClass, formErrors.deadline && errClass]" />
                                    <span v-if="formErrors.deadline" class="text-xs text-red-600 mt-1 block">{{ fieldError(formErrors.deadline) }}</span>
                                    <span v-else class="text-xs text-slate-400 mt-1 block">Optional. The job is hidden after this day.</span>
                                </label>
                            </div>
                        </fieldset>

                        <!-- Photo for the share picture -->
                        <fieldset>
                            <legend class="text-sm font-black text-slate-900 mb-3">Photo for sharing</legend>
                            <div class="flex flex-col sm:flex-row sm:items-center gap-4">
                                <div class="w-full sm:w-44 aspect-square sm:aspect-[8/9] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0">
                                    <img v-if="editing.photo" :src="jobPhotoUrl(editing.photo)" alt="Photo for sharing" class="w-full h-full object-cover" />
                                    <span v-else class="px-4 text-center text-xs text-slate-500">Standard PSS photo</span>
                                </div>
                                <div class="space-y-3 min-w-0">
                                    <div class="flex flex-wrap items-center gap-2">
                                        <label :class="[ghostBtn, 'inline-flex items-center gap-2 cursor-pointer focus-within:ring-2 focus-within:ring-primary/40', photoBusy && 'opacity-60 pointer-events-none']">
                                            <Upload class="w-4 h-4" /> {{ photoBusy ? 'Uploading...' : editing.photo ? 'Replace' : 'Upload photo' }}
                                            <input type="file" class="sr-only" accept=".png,.jpg,.jpeg,.webp,.gif" :disabled="photoBusy" @change="onPhoto" />
                                        </label>
                                        <button v-if="editing.photo" type="button" class="px-3 py-2 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition"
                                            @click="editing.photo = ''">Remove</button>
                                    </div>
                                    <p v-if="photoError" class="text-xs text-red-600" role="alert">{{ photoError }}</p>
                                    <p class="text-xs font-bold text-slate-700">Best size: 1120 × 1260 px (portrait), at least 560 × 630 px</p>
                                    <p class="text-xs text-slate-500 leading-relaxed">Optional. Shown on the picture people see when this job is shared on Facebook or Telegram. PNG, JPG, WEBP or GIF, up to 8 MB. Keep the main person or subject in the middle. The title, location and deadline are added automatically.</p>
                                    <a v-if="sharePreview" :href="sharePreview" target="_blank" rel="noopener"
                                        class="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"><ExternalLink class="w-3.5 h-3.5" /> See the saved share picture</a>
                                </div>
                            </div>
                        </fieldset>

                        <!-- Description -->
                        <fieldset class="space-y-4">
                            <legend class="text-sm font-black text-slate-900 mb-3">Description</legend>
                            <label class="block">
                                <span :class="labelClass">Short summary</span>
                                <textarea v-model="editing.summary" rows="2" maxlength="500" placeholder="One or two sentences shown in the job list."
                                    :class="inputClass"></textarea>
                                <span class="text-xs text-slate-400 mt-1 block text-right">{{ editing.summary.length }}/500</span>
                            </label>
                            <div>
                                <span :class="labelClass">Announcement description <span class="normal-case font-medium tracking-normal">(optional)</span></span>
                                <RichTextEditor v-model="editing.announcement" label="Announcement description"
                                    placeholder="Introduce the organisation: who we are, our mission, our programs." :invalid="!!formErrors.announcement" />
                                <span v-if="formErrors.announcement" class="text-xs text-red-600 mt-1 block">{{ fieldError(formErrors.announcement) }}</span>
                                <span v-else class="text-xs text-slate-400 mt-1.5 block">Shown first on the job page. Leave it empty to hide this section.</span>
                            </div>
                            <div>
                                <span :class="labelClass">About the role</span>
                                <RichTextEditor v-model="editing.description" label="About the role"
                                    placeholder="Describe the role, the team and what makes it special." :invalid="!!formErrors.description" />
                                <span v-if="formErrors.description" class="text-xs text-red-600 mt-1 block">{{ fieldError(formErrors.description) }}</span>
                            </div>
                            <div>
                                <span :class="labelClass">Responsibilities</span>
                                <RichTextEditor v-model="editing.responsibilities" label="Responsibilities" as-list
                                    placeholder="Use the bullet list button to list the main tasks." :invalid="!!formErrors.responsibilities" />
                                <span v-if="formErrors.responsibilities" class="text-xs text-red-600 mt-1 block">{{ fieldError(formErrors.responsibilities) }}</span>
                            </div>
                            <div>
                                <span :class="labelClass">Requirements</span>
                                <RichTextEditor v-model="editing.requirements" label="Requirements" as-list
                                    placeholder="Use the bullet list button to list skills, education and experience." :invalid="!!formErrors.requirements" />
                                <span v-if="formErrors.requirements" class="text-xs text-red-600 mt-1 block">{{ fieldError(formErrors.requirements) }}</span>
                                <span class="text-xs text-slate-400 mt-1.5 block">To group points, write a heading or a bold line above each list. Press Tab in a list to nest a point under the one above.</span>
                            </div>
                        </fieldset>
                    </div>

                    <div class="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/60">
                        <button type="button" :class="ghostBtn" @click="cancelEdit()">Cancel</button>
                        <button type="submit" :disabled="busy || photoBusy" :class="secondaryBtn">
                            {{ busy ? 'Saving...' : editing.id ? 'Save changes' : editing.status === 'published' ? 'Publish job' : 'Create job' }}
                        </button>
                    </div>
                </form>
            </div>
        </Transition>
    </div>
</template>

<script setup>
import { computed, nextTick, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import {
    Briefcase, Building2, CalendarDays, Clock, ExternalLink, FileEdit, MapPin, MoreVertical, Pencil, Plus, Search,
    Sparkles, Trash2, Upload, Users,
} from 'lucide-vue-next'
import { admin, ApiError, jobPhotoUrl, jobShareImageUrl } from '@/services/careerApi'
import { adminToken as token, signOut, checkSession } from '@/services/adminAuth'
import AdminApplications from '@/components/admin/AdminApplications.vue'
import AdminLogin from '@/components/admin/AdminLogin.vue'
import AdminMessagesLink from '@/components/admin/AdminMessagesLink.vue'
import SecurityDialog from '@/components/admin/SecurityDialog.vue'
import RichTextEditor from '@/components/admin/RichTextEditor.vue'

const EMPLOYMENT_TYPES = {
    full_time: 'Full-time',
    part_time: 'Part-time',
    contract: 'Contract',
    internship: 'Internship',
    volunteer: 'Volunteer',
}
const JOB_STATUS = {
    draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', hint: 'Hidden while you work on it.' },
    published: { label: 'Published', cls: 'bg-green-50 text-green-700', dot: 'bg-green-500', hint: 'Shown on the Careers page until the deadline.' },
    closed: { label: 'Closed', cls: 'bg-orange-50 text-orange-700', dot: 'bg-orange-500', hint: 'Hidden; no new applications.' },
}
const JOB_FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'published', label: 'Published' },
    { id: 'draft', label: 'Drafts' },
    { id: 'closed', label: 'Closed' },
]
const labelClass = 'block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5'
const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary'
const errClass = 'border-red-400 ring-2 ring-red-100'
const primaryBtn = 'px-4 py-2 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-light transition disabled:opacity-60'
const secondaryBtn = 'px-4 py-2 rounded-xl bg-secondary text-white text-sm font-bold hover:bg-secondary-light transition disabled:opacity-60'
const ghostBtn = 'px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold hover:bg-slate-100 transition'
const iconBtn = 'w-9 h-9 inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition'
const menuItem = 'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none'

const loginNotice = ref('')
const busy = ref(false)
const notice = ref(null)

const tab = ref('jobs')
const jobs = ref([])
const jobFilter = ref('all')
const jobSearch = ref('')
const editing = ref(null)
const editingStart = ref('')
const formErrors = ref({})
const titleInput = ref(null)
const applications = ref([])
const appJobFilter = ref(null)
const appsLoading = ref(false)

function flash(text, type = 'success') {
    notice.value = { text, type }
    setTimeout(() => { if (notice.value?.text === text) notice.value = null }, 4000)
}

// Wraps admin calls: shows errors, and signs out if the session has ended.
async function run(fn) {
    busy.value = true
    try {
        return await fn()
    } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
            signOut({ server: false })
            clearData()
            loginNotice.value = 'Your session has expired. Please sign in again.'
        } else if (!Object.keys(err.errors || {}).length) {
            flash(err.message, 'error')
        }
        throw err
    } finally {
        busy.value = false
    }
}

// Load data once signed in. (Watching the token: the login form is already gone when it would emit an event.)
watch(token, (now, before) => { if (now && !before) onSignedIn() })

function onSignedIn() {
    loginNotice.value = ''
    loadJobs().catch(() => {})
}

function clearData() {
    jobs.value = []
    applications.value = []
    editing.value = null
}

function logout() {
    signOut()
    clearData()
}

const securityOpen = ref(false)
function onSecuritySessionExpired() {
    securityOpen.value = false
    signOut({ server: false })
    clearData()
    loginNotice.value = 'Your session has expired. Please sign in again.'
}

// ---------- dates ----------

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD in local time
const isExpired = (job) => !!job.deadline && job.deadline < today()
const daysLeft = (job) => Math.round((new Date(job.deadline) - new Date(today())) / 86400000)
const formatDay = (ymd) => new Date(`${ymd}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function deadlineText(job) {
    if (!job.deadline) return 'No deadline'
    if (isExpired(job)) return `Closed ${formatDay(job.deadline)}`
    const d = daysLeft(job)
    return d === 0 ? 'Last day today' : `${formatDay(job.deadline)} · ${d} day${d === 1 ? '' : 's'} left`
}
const deadlineTone = (job) => (job.deadline && !isExpired(job) && daysLeft(job) <= 7 && job.status === 'published' ? 'text-secondary font-bold' : '')

// ---------- jobs ----------

const totals = computed(() => ({
    open: jobs.value.filter((j) => j.status === 'published' && !isExpired(j)).length,
    drafts: jobs.value.filter((j) => j.status === 'draft').length,
    applications: jobs.value.reduce((n, j) => n + j.application_count, 0),
    new: jobs.value.reduce((n, j) => n + (j.new_count || 0), 0),
}))
const stats = computed(() => [
    { label: 'Open positions', value: totals.value.open, icon: Briefcase, tone: 'bg-green-50 text-green-600' },
    { label: 'Drafts', value: totals.value.drafts, icon: FileEdit, tone: 'bg-slate-100 text-slate-600' },
    { label: 'Applications', value: totals.value.applications, icon: Users, tone: 'bg-sky-50 text-primary' },
    { label: 'New applications', value: totals.value.new, icon: Sparkles, tone: 'bg-orange-50 text-secondary' },
])

const jobCount = (f) => (f === 'all' ? jobs.value.length : jobs.value.filter((j) => j.status === f).length)
const visibleJobs = computed(() => {
    const q = jobSearch.value.trim().toLowerCase()
    return jobs.value
        .filter((j) => jobFilter.value === 'all' || j.status === jobFilter.value)
        .filter((j) => !q || [j.title, j.department, j.location].some((v) => v?.toLowerCase().includes(q)))
})

async function loadJobs() {
    jobs.value = await run(() => admin.listJobs(token.value))
}

// Row menu: one open at a time; opens upwards near the bottom of the screen.
const menuFor = ref(null)
const menuUp = ref(false)
let menuButton = null
function toggleMenu(id, event) {
    if (menuFor.value === id) return closeMenu(true)
    menuButton = event.currentTarget
    menuUp.value = menuButton.getBoundingClientRect().bottom > window.innerHeight - 180
    menuFor.value = id
    nextTick(() => document.querySelector(`#job-menu-${id} [role=menuitem]`)?.focus())
}
function closeMenu(refocus = false) {
    menuFor.value = null
    if (refocus) menuButton?.focus()
}
function onMenuKey(e) {
    const items = [...e.currentTarget.querySelectorAll('[role=menuitem]')]
    const i = items.indexOf(document.activeElement)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus()
    } else if (e.key === 'Tab') closeMenu()
}
const onOutsideClick = (e) => { if (menuFor.value && !e.target.closest('[data-job-menu]')) closeMenu() }

// ----- photo for the share picture -----
const photoBusy = ref(false)
const photoError = ref('')
// The picture exists only while the job is open on the website.
const sharePreview = computed(() => {
    const job = jobs.value.find((j) => j.id === editing.value?.id)
    return job && job.status === 'published' && !isExpired(job) ? jobShareImageUrl(job) : ''
})

async function onPhoto(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    photoError.value = !/\.(png|jpe?g|webp|gif)$/i.test(file.name) ? 'Choose a PNG, JPG, WEBP or GIF photo.'
        : file.size > 8 * 1024 * 1024 ? 'The photo must be 8 MB or smaller.' : ''
    if (photoError.value) return
    const target = editing.value // the job may be closed, or another one opened, during the upload
    photoBusy.value = true
    try {
        target.photo = await run(() => admin.uploadPhoto(token.value, file))
    } catch (err) {
        if (editing.value === target) photoError.value = err.message
    } finally {
        photoBusy.value = false
    }
}

function startEdit(job) {
    formErrors.value = {}
    photoError.value = ''
    editing.value = job
        ? {
            id: job.id, title: job.title, department: job.department || '', location: job.location || '', reports_to: job.reports_to || '',
            employment_type: job.employment_type, summary: job.summary || '', announcement: job.announcement || '', description: job.description || '',
            responsibilities: job.responsibilities || '', requirements: job.requirements || '',
            deadline: job.deadline || '', status: job.status, photo: job.photo || '',
        }
        : {
            title: '', department: '', location: '', reports_to: '', employment_type: 'full_time', summary: '', announcement: '',
            description: '', responsibilities: '', requirements: '', deadline: '', status: 'draft', photo: '',
        }
    editingStart.value = JSON.stringify(editing.value)
    if (!job) nextTick(() => titleInput.value?.focus())
}

function cancelEdit(force = false) {
    if (!force && editing.value && JSON.stringify(editing.value) !== editingStart.value
        && !confirm('Discard your changes to this job?')) return
    editing.value = null
    formErrors.value = {}
}

async function saveJob() {
    const { id, ...data } = editing.value
    try {
        await run(() => (id ? admin.updateJob(token.value, id, data) : admin.createJob(token.value, data)))
        flash(id ? 'Job updated.' : 'Job created.')
        cancelEdit(true)
        await loadJobs()
    } catch (err) {
        formErrors.value = err.errors || {}
        if (Object.keys(formErrors.value).length) flash('Please fix the highlighted fields.', 'error')
    }
}

const fieldError = (msg) => (msg === 'required' ? 'This field is required.' : `${msg[0].toUpperCase()}${msg.slice(1)}.`)

async function removeJob(job) {
    const extra = job.application_count ? ` Its ${job.application_count} application(s), CVs and certificates will also be deleted.` : ''
    if (!confirm(`Delete "${job.title}"?${extra}`)) return
    await run(() => admin.deleteJob(token.value, job.id))
    flash('Job deleted.')
    await loadJobs()
}

// Lock page scroll while the editor is open; Escape closes the row menu or the editor.
const onKey = (e) => {
    if (e.key !== 'Escape') return
    if (menuFor.value) closeMenu(true)
    else if (editing.value) cancelEdit()
}
watch(editing, (v) => { document.body.style.overflow = v ? 'hidden' : '' })

// ---------- applications ----------

// Shows the candidates of one job (or of all jobs). Filters: see AdminApplications.vue.
async function openApplications(jobId) {
    tab.value = 'applications'
    appJobFilter.value = jobId ?? null
    await loadApplications()
}

async function loadApplications() {
    appsLoading.value = true
    try {
        applications.value = await run(() => admin.listApplications(token.value))
    } finally {
        appsLoading.value = false
    }
}

async function changeStatus(app, status) {
    await run(() => admin.setApplicationStatus(token.value, app.id, status))
    app.status = status
    loadJobs().catch(() => {}) // refresh "new" counts
}

async function changeStatuses(apps, status) {
    const moving = apps.filter((a) => a.status !== status)
    if (moving.length) await run(() => admin.setApplicationStatuses(token.value, moving.map((a) => a.id), status))
    for (const a of moving) a.status = status
    flash(`${apps.length} candidate${apps.length === 1 ? '' : 's'} moved to ${status[0].toUpperCase()}${status.slice(1)}.`)
    loadJobs().catch(() => {}) // refresh "new" counts
}

async function removeApplication(app) {
    if (!confirm(`Delete the application from ${app.full_name}? This also deletes the CV and certificates.`)) return
    await run(() => admin.deleteApplication(token.value, app.id))
    applications.value = applications.value.filter((a) => a.id !== app.id)
    flash('Application deleted.')
    loadJobs().catch(() => {})
}

async function downloadCv(app) {
    saveBlob(await run(() => admin.downloadCv(token.value, app.id)), app.cv_original_name || `cv-${app.id}`)
}

async function downloadCertificate(app, index) {
    saveBlob(await run(() => admin.downloadCertificate(token.value, app.id, index)), app.certificates[index])
}

function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
}

onMounted(async () => {
    window.addEventListener('keydown', onKey)
    document.addEventListener('click', onOutsideClick)
    if (!token.value) return
    try {
        await checkSession()
        loadJobs().catch(() => {})
    } catch (err) {
        if (err.status === 401) loginNotice.value = 'Your session has expired. Please sign in again.'
        else flash(`Cannot reach the server: ${err.message}`, 'error')
    }
})
onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKey)
    document.removeEventListener('click', onOutsideClick)
    document.body.style.overflow = ''
})
</script>
