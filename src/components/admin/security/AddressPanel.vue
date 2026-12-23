<template>
    <div class="px-7 pb-7 pt-4">
        <!-- Loading -->
        <div v-if="current === null" class="py-10 flex justify-center text-slate-400">
            <LoaderCircle class="w-6 h-6 animate-spin" />
        </div>

        <!-- Changed -->
        <div v-else-if="changedTo" class="text-center pt-2">
            <span class="mx-auto w-14 h-14 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center mb-4">
                <ShieldCheck class="w-7 h-7" />
            </span>
            <h3 class="text-lg font-black text-slate-900">Admin address changed</h3>
            <p class="text-sm text-slate-500 mt-2">The admin pages are now at:</p>
            <p class="mt-2 font-mono text-sm font-bold text-slate-900 break-all">{{ urlFor(changedTo) }}</p>
            <p class="text-sm text-slate-500 mt-3">
                Bookmark it: the old address no longer works. {{ othersSignedOut(signedOutOthers) }}
            </p>
            <button ref="focusTarget" type="button" :class="[primaryBtn, 'mt-6 w-full']" @click="emit('close')">Done</button>
        </div>

        <!-- Form -->
        <form v-else class="space-y-5" novalidate @submit.prevent="save">
            <div>
                <p :class="labelClass">Current address</p>
                <div class="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5">
                    <Link2 class="w-4 h-4 text-slate-400 flex-shrink-0" />
                    <span class="flex-1 min-w-0 font-mono text-sm text-slate-800 break-all">{{ urlFor(current) }}</span>
                    <button type="button" :title="copied ? 'Copied' : 'Copy address'"
                        class="w-8 h-8 flex-shrink-0 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200 transition"
                        @click="copy">
                        <Check v-if="copied" class="w-4 h-4 text-green-600" />
                        <Copy v-else class="w-4 h-4" />
                    </button>
                </div>
                <p class="mt-1.5 text-xs text-slate-400">
                    This address is not in the website's code. People can only find it by guessing, so choose one that's
                    hard to guess.
                </p>
            </div>

            <div>
                <label for="addr-path" :class="labelClass">New address</label>
                <div class="flex items-stretch rounded-xl border bg-white focus-within:ring-2 focus-within:ring-primary/40 focus-within:border-primary transition"
                    :class="errors.path ? 'border-red-300' : 'border-slate-200'">
                    <span class="hidden sm:flex items-center pl-3.5 pr-1 text-sm text-slate-400 font-mono select-none">/</span>
                    <input id="addr-path" ref="focusTarget" v-model="path" type="text" autocomplete="off" autocapitalize="off"
                        spellcheck="false" placeholder="e.g. office-pss-2027" :aria-invalid="!!errors.path"
                        :aria-describedby="errors.path ? 'addr-path-error' : 'addr-path-hint'"
                        class="flex-1 min-w-0 bg-transparent px-3.5 sm:pl-1 py-2.5 font-mono text-sm focus:outline-none"
                        @input="onPathInput" />
                </div>
                <span v-if="errors.path" id="addr-path-error" class="mt-1.5 block text-xs font-bold text-red-600">{{ errors.path }}</span>
                <span v-else id="addr-path-hint" class="mt-1.5 block text-xs text-slate-400">
                    3-64 characters: lowercase letters, numbers, - or _.
                </span>
            </div>

            <div>
                <label for="addr-password" :class="labelClass">Current password</label>
                <input id="addr-password" v-model="password" type="password" autocomplete="current-password"
                    :aria-invalid="!!errors.currentPassword" :aria-describedby="errors.currentPassword ? 'addr-password-error' : undefined"
                    :class="[inputClass, errors.currentPassword && '!border-red-300']" @input="errors.currentPassword = ''; error = ''" />
                <span v-if="errors.currentPassword" id="addr-password-error" class="mt-1.5 block text-xs font-bold text-red-600">{{ errors.currentPassword }}</span>
            </div>

            <p class="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 rounded-xl px-3.5 py-2.5">
                <TriangleAlert class="w-4 h-4 flex-shrink-0" />
                The old address stops working at once, and other browsers are signed out. If the address is forgotten,
                whoever manages the server can look it up.
            </p>

            <p v-if="error" role="alert" class="flex items-start gap-2 text-sm bg-red-50 text-red-700 rounded-xl px-3.5 py-2.5">
                <CircleAlert class="w-4 h-4 mt-0.5 flex-shrink-0" /> {{ error }}
            </p>

            <div class="flex gap-2">
                <button type="button" :class="[ghostBtn, 'flex-1']" :disabled="busy" @click="emit('close')">Cancel</button>
                <button type="submit" :class="[primaryBtn, 'flex-1 inline-flex items-center justify-center gap-2']" :disabled="busy">
                    <LoaderCircle v-if="busy" class="w-4 h-4 animate-spin" /> Change address
                </button>
            </div>
        </form>
    </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Check, CircleAlert, Copy, Link2, LoaderCircle, ShieldCheck, TriangleAlert } from 'lucide-vue-next'
import { changeAdminPath, getAdminPath } from '@/services/adminAuth'
import { forgetAdminAnswers } from '@/services/adminPath'
import { setAdminRoutes } from '@/router'
import { ghostBtn, inputClass, labelClass, othersSignedOut, primaryBtn } from './ui'

const emit = defineEmits(['close', 'busy', 'session-expired'])
const router = useRouter()
const route = useRoute()

const PATTERN = /^[a-z0-9][a-z0-9_-]{2,63}$/

const current = ref(null)
const path = ref('')
const password = ref('')
const errors = reactive({ path: '', currentPassword: '' })
const error = ref('')
const busy = ref(false)
const changedTo = ref('')
const signedOutOthers = ref(0)
const copied = ref(false)
const focusTarget = ref(null)

watch(busy, (value) => emit('busy', value))

const urlFor = (p) => `${window.location.origin}${import.meta.env.BASE_URL}${p}`

function onPathInput() {
    // Lowercase, and no spaces or slashes, as the address is typed.
    path.value = path.value.toLowerCase().replace(/[\s/]+/g, '-')
    errors.path = ''
    error.value = ''
}

async function focusLater() {
    await nextTick()
    focusTarget.value?.focus()
}

async function copy() {
    try {
        await navigator.clipboard.writeText(urlFor(current.value))
        copied.value = true
        setTimeout(() => (copied.value = false), 2000)
    } catch {
        /* clipboard not available */
    }
}

async function save() {
    const next = path.value.replace(/^-+|-+$/g, '')
    path.value = next
    errors.path = !PATTERN.test(next)
        ? '3-64 characters: lowercase letters, numbers, - or _, starting with a letter or number.'
        : next === current.value ? 'This is already the admin address.' : ''
    errors.currentPassword = password.value ? '' : 'Enter your current password.'
    if (errors.path || errors.currentPassword) {
        document.getElementById(errors.path ? 'addr-path' : 'addr-password')?.focus()
        return
    }
    busy.value = true
    error.value = ''
    try {
        const result = await changeAdminPath(password.value, next)
        signedOutOthers.value = result.signedOutOthers || 0
        changedTo.value = result.path
        password.value = ''
        forgetAdminAnswers()
        focusLater()
    } catch (err) {
        if (err.status === 401) return emit('session-expired')
        const fieldErrors = err.errors || {}
        errors.path = fieldErrors.path || ''
        errors.currentPassword = fieldErrors.currentPassword || ''
        if (!errors.path && !errors.currentPassword) error.value = err.status ? err.message : `Cannot reach the server: ${err.message}`
        else document.getElementById(errors.path ? 'addr-path' : 'addr-password')?.focus()
    } finally {
        busy.value = false
    }
}

onMounted(async () => {
    try {
        current.value = (await getAdminPath()).path
        focusLater()
    } catch (err) {
        if (err.status === 401) emit('session-expired')
        else {
            current.value = ''
            error.value = err.status ? err.message : `Cannot reach the server: ${err.message}`
        }
    }
})

// When the dialog closes after a change, move to the same admin page at the new address.
onBeforeUnmount(() => {
    if (!changedTo.value) return
    const name = route.name
    setAdminRoutes(changedTo.value)
    router.replace({ name: typeof name === 'string' && name.startsWith('admin-') ? name : 'admin-content' })
})
</script>
