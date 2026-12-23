<template>
    <!-- "Messages" in the admin menus. New messages show as a red bubble on the corner, in the
         browser tab title ("(2) ..."), and as a pop-up when one arrives while the admin is open. -->
    <router-link :to="{ name: 'admin-messages' }"
        class="relative inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition"
        :class="active ? 'bg-primary text-white' : unreadMessages ? 'bg-white border border-red-200 text-slate-900 hover:bg-red-50' : 'bg-white border border-slate-200 hover:bg-slate-100'"
        :aria-label="unreadMessages ? `Messages, ${unreadMessages} new` : 'Messages'">
        <component :is="unreadMessages ? BellRing : Inbox" class="w-4 h-4" :class="unreadMessages && !active && 'text-red-500 ring-bell'" />
        Messages
        <span v-if="unreadMessages" class="absolute -top-2.5 -right-2.5 flex" aria-hidden="true">
            <span class="absolute inset-0 rounded-full bg-red-500 opacity-60 animate-ping"></span>
            <span class="relative min-w-[1.375rem] h-[1.375rem] px-1.5 rounded-full bg-red-500 text-white text-[11px] font-black leading-[1.375rem] text-center ring-2 ring-white shadow-md shadow-red-500/40">
                {{ unreadMessages > 99 ? '99+' : unreadMessages }}
            </span>
        </span>
    </router-link>

    <!-- Pop-up when a new message arrives -->
    <Teleport to="body">
        <Transition name="toast">
            <div v-if="toast" class="fixed bottom-6 right-4 sm:right-6 z-[120] w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-slate-900 text-white shadow-2xl p-4 flex items-start gap-3" role="status">
                <span class="w-10 h-10 rounded-xl bg-red-500 flex items-center justify-center flex-shrink-0"><BellRing class="w-5 h-5" /></span>
                <div class="flex-1 min-w-0">
                    <p class="font-bold">{{ toast === 1 ? 'New message' : `${toast} new messages` }}</p>
                    <p class="text-sm text-white/70">From the Contact page form.</p>
                    <router-link v-if="!active" :to="{ name: 'admin-messages' }" class="mt-2 inline-block text-sm font-bold text-sky-300 hover:underline" @click="toast = 0">Open messages</router-link>
                </div>
                <button type="button" class="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10" aria-label="Close" @click="toast = 0"><X class="w-4 h-4" /></button>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { BellRing, Inbox, X } from 'lucide-vue-next'
import { refreshUnread, unreadMessages } from '@/services/messagesApi'

const POLL_MS = 30000

const route = useRoute()
const active = computed(() => route.name === 'admin-messages')
const toast = ref(0)

// A pop-up when the number goes up while the page is open (not on the first load).
let known = null
let toastTimer = 0
watch(unreadMessages, (now) => {
    if (known !== null && now > known) {
        toast.value = now - known
        clearTimeout(toastTimer)
        toastTimer = setTimeout(() => { toast.value = 0 }, 12000)
    }
    known = now
})

// "(2) Website Content" in the browser tab, so new messages show even in another tab.
const baseTitle = () => document.title.replace(/^\(\d+\+?\) /, '')
watch(unreadMessages, (n) => { document.title = n ? `(${n > 99 ? '99+' : n}) ${baseTitle()}` : baseTitle() }, { immediate: true })

let timer = 0
async function poll() {
    if (document.hidden && known !== null) return
    await refreshUnread()
    if (known === null) known = unreadMessages.value
}
const onVisible = () => { if (!document.hidden) refreshUnread() }

onMounted(() => {
    poll()
    timer = setInterval(poll, POLL_MS)
    document.addEventListener('visibilitychange', onVisible)
})
onBeforeUnmount(() => {
    clearInterval(timer)
    clearTimeout(toastTimer)
    document.removeEventListener('visibilitychange', onVisible)
    document.title = baseTitle()
})
</script>

<style scoped>
.ring-bell {
    transform-origin: top center;
    animation: ring 2.6s ease-in-out infinite;
}
@keyframes ring {
    0%, 60%, 100% { transform: rotate(0); }
    65% { transform: rotate(14deg); }
    72% { transform: rotate(-12deg); }
    79% { transform: rotate(8deg); }
    86% { transform: rotate(-5deg); }
}
.toast-enter-active,
.toast-leave-active {
    transition: opacity 0.25s ease, transform 0.3s ease;
}
.toast-enter-from,
.toast-leave-to {
    opacity: 0;
    transform: translateY(8px);
}
@media (prefers-reduced-motion: reduce) {
    .ring-bell { animation: none; }
}
</style>
