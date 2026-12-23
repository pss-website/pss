<template>
    <Teleport to="body">
        <Transition enter-from-class="opacity-0" leave-to-class="opacity-0" enter-active-class="transition duration-150"
            leave-active-class="transition duration-150">
            <div v-if="open" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
                @mousedown.self="close">
                <div role="dialog" aria-modal="true" aria-labelledby="security-title"
                    class="w-full max-w-md max-h-[calc(100vh-2rem)] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-slate-100">
                    <div class="px-7 pt-7 flex items-start gap-4">
                        <span class="w-12 h-12 rounded-2xl bg-sky-50 text-primary flex items-center justify-center flex-shrink-0">
                            <ShieldCheck class="w-6 h-6" />
                        </span>
                        <div class="flex-1">
                            <h2 id="security-title" class="text-xl font-black text-slate-900">Security</h2>
                            <p class="text-sm text-slate-500 mt-0.5">Protect the admin account.</p>
                        </div>
                        <button type="button" title="Close" :disabled="busy"
                            class="-mr-2 -mt-2 w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                            @click="close">
                            <X class="w-5 h-5" />
                        </button>
                    </div>

                    <div role="tablist" aria-label="Security settings" class="mx-7 mt-5 p-1 rounded-xl bg-slate-100 flex gap-1">
                        <button v-for="t in TABS" :id="`security-tab-${t.id}`" :key="t.id" type="button" role="tab"
                            :aria-selected="tab === t.id" :aria-controls="`security-panel-${t.id}`" :disabled="busy"
                            class="flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-sm font-bold transition"
                            :class="tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'"
                            @click="tab = t.id">
                            {{ t.label }}
                            <span v-if="t.id === 'two-step' && twoStep !== null"
                                class="px-1.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide"
                                :class="twoStep ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-500'">{{ twoStep ? 'On' : 'Off' }}</span>
                        </button>
                    </div>

                    <div :id="`security-panel-${tab}`" role="tabpanel" :aria-labelledby="`security-tab-${tab}`">
                        <PasswordPanel v-if="tab === 'password'" @close="close" @busy="busy = $event" @session-expired="expired" />
                        <TwoStepPanel v-else-if="tab === 'two-step'" v-model:enabled="twoStep" @close="close" @busy="busy = $event" @session-expired="expired" />
                        <AddressPanel v-else @close="close" @busy="busy = $event" @session-expired="expired" />
                    </div>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { ShieldCheck, X } from 'lucide-vue-next'
import { twoStepStatus } from '@/services/adminAuth'
import PasswordPanel from './security/PasswordPanel.vue'
import TwoStepPanel from './security/TwoStepPanel.vue'
import AddressPanel from './security/AddressPanel.vue'

const props = defineProps({ open: { type: Boolean, default: false } })
const emit = defineEmits(['close', 'session-expired'])

const TABS = [
    { id: 'password', label: 'Password' },
    { id: 'two-step', label: 'Two-step' },
    { id: 'address', label: 'Address' },
]

const tab = ref('password')
const busy = ref(false)
const twoStep = ref(null) // true / false, null while loading

function close() {
    if (busy.value) return
    emit('close')
}

function expired() {
    busy.value = false
    emit('session-expired')
}

async function loadStatus() {
    twoStep.value = null
    try {
        twoStep.value = !!(await twoStepStatus()).enabled
    } catch (err) {
        if (err.status === 401) expired()
        else twoStep.value = false
    }
}

const onKey = (e) => { if (e.key === 'Escape') close() }

watch(() => props.open, (isOpen) => {
    if (isOpen) {
        tab.value = 'password'
        busy.value = false
        loadStatus()
        window.addEventListener('keydown', onKey)
    } else {
        window.removeEventListener('keydown', onKey)
    }
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>
