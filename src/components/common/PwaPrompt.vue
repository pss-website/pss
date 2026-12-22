<template>
    <div class="fixed bottom-6 left-4 right-24 sm:right-auto sm:left-6 z-[60] flex flex-col gap-3 sm:max-w-sm pointer-events-none">
        <!-- Offline notice -->
        <Transition name="pwa-slide">
            <div v-if="offline" role="status"
                class="pointer-events-auto flex items-center gap-3 bg-slate-900 text-white rounded-2xl shadow-xl px-4 py-3 text-sm">
                <WifiOff class="w-4 h-4 flex-shrink-0 text-amber-300" />
                <span>{{ t('common.pwa.offline') }}</span>
            </div>
        </Transition>

        <!-- New version available -->
        <Transition name="pwa-slide">
            <div v-if="needRefresh" role="alert"
                class="pointer-events-auto bg-white border border-slate-100 rounded-2xl shadow-2xl p-4 flex items-start gap-3">
                <span class="w-10 h-10 rounded-xl bg-sky-50 text-primary flex items-center justify-center flex-shrink-0">
                    <RefreshCw class="w-5 h-5" />
                </span>
                <div class="flex-1 min-w-0">
                    <p class="text-sm font-bold text-slate-800">{{ t('common.pwa.update') }}</p>
                    <div class="mt-3 flex gap-2">
                        <button type="button" class="px-4 py-2 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-light transition"
                            @click="updateServiceWorker(true)">{{ t('common.pwa.reload') }}</button>
                        <button type="button" class="px-4 py-2 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-100 transition"
                            @click="needRefresh = false">{{ t('common.pwa.later') }}</button>
                    </div>
                </div>
            </div>
        </Transition>
    </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RefreshCw, WifiOff } from 'lucide-vue-next'
import { useRegisterSW } from 'virtual:pwa-register/vue'

const { t } = useI18n()
const HOUR = 60 * 60 * 1000

// The service worker waits until the visitor clicks "Update", so open forms (e.g. admin edits) are never lost.
const { needRefresh, updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, registration) {
        // Check for a new version every hour while the site stays open.
        if (registration) setInterval(() => registration.update().catch(() => {}), HOUR)
    },
})

const offline = ref(typeof navigator !== 'undefined' && navigator.onLine === false)
const setOnline = () => { offline.value = false }
const setOffline = () => { offline.value = true }
onMounted(() => {
    window.addEventListener('online', setOnline)
    window.addEventListener('offline', setOffline)
})
onBeforeUnmount(() => {
    window.removeEventListener('online', setOnline)
    window.removeEventListener('offline', setOffline)
})
</script>

<style scoped>
.pwa-slide-enter-active,
.pwa-slide-leave-active {
    transition: opacity 0.25s ease, transform 0.25s ease;
}
.pwa-slide-enter-from,
.pwa-slide-leave-to {
    opacity: 0;
    transform: translateY(12px);
}
</style>
