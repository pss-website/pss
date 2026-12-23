<template>
    <div class="bg-slate-50 min-h-screen text-slate-800 font-sans pt-28 pb-16 px-4 md:px-8">
        <div class="max-w-7xl mx-auto">

            <AdminLogin v-if="!token" title="News & Events Admin" :notice="loginNotice" />

            <template v-else>
                <!-- ============ Header ============ -->
                <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <h1 class="text-2xl md:text-3xl font-black text-slate-900">News &amp; Events</h1>
                    <div class="flex flex-wrap gap-2">
                        <router-link :to="{ name: 'admin-content' }" :class="ghostBtn">Website content</router-link>
                        <router-link :to="{ name: 'admin-career' }" :class="ghostBtn">Careers</router-link>
                        <AdminMessagesLink />
                        <button type="button" :class="ghostBtn" @click="securityOpen = true">Security</button>
                        <button type="button" :class="ghostBtn" @click="logout">Sign out</button>
                    </div>
                </div>

                <SecurityDialog :open="securityOpen" @close="securityOpen = false" @session-expired="onSecuritySessionExpired" />

                <p v-if="notice" class="mb-4 rounded-xl px-4 py-3 text-sm" role="status"
                    :class="notice.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'">{{ notice.text }}</p>

                <!-- ============ One switch for both ============ -->
                <section class="mb-6 rounded-[1.75rem] border p-5 md:p-6 flex flex-col md:flex-row md:items-center gap-5 transition"
                    :class="enabled ? 'bg-green-50/70 border-green-100' : 'bg-white border-slate-100'">
                    <span class="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0" :class="enabled ? 'bg-green-500 text-white' : 'bg-slate-100 text-slate-500'">
                        <component :is="enabled ? Eye : EyeOff" class="w-6 h-6" />
                    </span>
                    <div class="flex-1 min-w-0">
                        <h2 class="text-lg font-black text-slate-900">{{ enabled ? 'News & Events are on' : 'News & Events are off' }}</h2>
                        <p class="text-sm text-slate-600 mt-0.5">
                            <template v-if="enabled">Visitors see "News &amp; Events" in the menu: published posts at /blog, and events at /events where they can register.</template>
                            <template v-else>Hidden from visitors: no menu link, and /blog and /events show "page not found". You can still write posts, prepare events and preview them.</template>
                        </p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <router-link to="/blog" :class="[ghostBtn, 'inline-flex items-center gap-2']"><ExternalLink class="w-4 h-4" /> {{ enabled ? 'View news' : 'Preview news' }}</router-link>
                        <router-link to="/events" :class="[ghostBtn, 'inline-flex items-center gap-2']"><ExternalLink class="w-4 h-4" /> {{ enabled ? 'View events' : 'Preview events' }}</router-link>
                        <button type="button" role="switch" :aria-checked="enabled" :disabled="switching" aria-label="News & Events on the website"
                            class="inline-flex items-center gap-3 pl-2 pr-4 py-2 rounded-2xl font-bold text-sm border transition disabled:opacity-60"
                            :class="enabled ? 'bg-green-600 border-green-600 text-white hover:bg-green-700' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'"
                            @click="toggle">
                            <span class="relative w-11 h-6 rounded-full transition" :class="enabled ? 'bg-white/30' : 'bg-slate-200'">
                                <span class="absolute top-0.5 w-5 h-5 rounded-full shadow transition-all bg-white" :class="enabled ? 'left-[1.375rem]' : 'left-0.5'"></span>
                            </span>
                            {{ switching ? 'Saving...' : enabled ? 'On' : 'Off' }}
                        </button>
                    </div>
                </section>

                <!-- ============ Tabs ============ -->
                <nav class="mb-6 inline-flex bg-white border border-slate-200 rounded-2xl p-1.5 gap-1 shadow-sm" aria-label="News & Events">
                    <router-link v-for="tb in TABS" :key="tb.id" :to="{ name: tb.route }" :aria-current="tab === tb.id ? 'page' : undefined"
                        class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black transition"
                        :class="tab === tb.id ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:bg-slate-100'">
                        <component :is="tb.icon" class="w-4 h-4" /> {{ tb.label }}
                    </router-link>
                </nav>

                <!-- Both tabs stay loaded: switching is instant, with no reload and no jump. -->
                <AdminBlogView v-show="tab === 'news'" embedded :active="tab === 'news'" />
                <AdminEventsView v-show="tab === 'events'" embedded :active="tab === 'events'" />
            </template>
        </div>
    </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { CalendarDays, ExternalLink, Eye, EyeOff, Newspaper } from 'lucide-vue-next'
import { blogAdmin } from '@/services/blogApi'
import { adminToken as token, signOut } from '@/services/adminAuth'
import { siteSettings } from '@/content'
import AdminLogin from '@/components/admin/AdminLogin.vue'
import AdminMessagesLink from '@/components/admin/AdminMessagesLink.vue'
import SecurityDialog from '@/components/admin/SecurityDialog.vue'
import AdminBlogView from './AdminBlogView.vue'
import AdminEventsView from './AdminEventsView.vue'

const TABS = [
    { id: 'news', route: 'admin-blog', label: 'News', icon: Newspaper },
    { id: 'events', route: 'admin-events', label: 'Events', icon: CalendarDays },
]
const ghostBtn = 'px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold hover:bg-slate-100 transition'

const route = useRoute()
const tab = computed(() => (route.name === 'admin-events' ? 'events' : 'news'))

// News and events share one switch on the server; each tab refreshes it when it loads.
const enabled = computed(() => (tab.value === 'events' ? siteSettings.events : siteSettings.blog))
const switching = ref(false)
const notice = ref(null)
const loginNotice = ref('')
const securityOpen = ref(false)

function flash(text, type = 'success') {
    notice.value = { text, type }
    setTimeout(() => { if (notice.value?.text === text) notice.value = null }, 4000)
}

async function toggle() {
    const next = !enabled.value
    switching.value = true
    try {
        await blogAdmin.setEnabled(next)
        siteSettings.blog = next
        siteSettings.events = next
        flash(next ? 'News & Events are on: visitors can see them now.' : 'News & Events are off: they are hidden from visitors.')
    } catch (err) {
        if (err.status === 401) signOut({ server: false })
        else flash(err.message, 'error')
    } finally {
        switching.value = false
    }
}

// Signed out without the button: the session expired (seen by a tab or the security window).
let leaving = false
watch(token, (now, before) => {
    if (before && !now && !leaving) loginNotice.value = 'Your session has expired. Please sign in again.'
    if (now) loginNotice.value = ''
    leaving = false
})
function logout() {
    leaving = true
    signOut()
}
function onSecuritySessionExpired() {
    securityOpen.value = false
    signOut({ server: false })
}
</script>
