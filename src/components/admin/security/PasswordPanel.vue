<template>
    <!-- Done -->
    <div v-if="done" class="px-7 pb-7 pt-4 text-center">
        <span class="mx-auto w-14 h-14 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center mb-4">
            <ShieldCheck class="w-7 h-7" />
        </span>
        <h3 class="text-lg font-black text-slate-900">Password changed</h3>
        <p class="text-sm text-slate-500 mt-2">Use the new password next time you sign in. {{ othersSignedOut(signedOutOthers) }}</p>
        <button ref="doneButton" type="button" :class="[primaryBtn, 'mt-6 w-full']" @click="emit('close')">Done</button>
    </div>

    <!-- Form -->
    <form v-else class="px-7 pb-7 pt-4 space-y-5" novalidate @submit.prevent="submit">
        <p class="text-sm text-slate-500">Other browsers signed in with this account will be signed out.</p>

        <div v-for="f in FIELDS" :key="f.key">
            <label :for="`pw-${f.key}`" :class="labelClass">{{ f.label }}</label>
            <span class="relative block">
                <input :id="`pw-${f.key}`" :ref="(el) => (inputs[f.key] = el)" v-model="form[f.key]" :type="show ? 'text' : 'password'"
                    :autocomplete="f.autocomplete" :aria-invalid="!!errors[f.key]"
                    :aria-describedby="errors[f.key] ? `pw-${f.key}-error` : f.key === 'newPassword' ? 'pw-newPassword-hint' : undefined"
                    :class="[inputClass, 'pr-11', errors[f.key] && '!border-red-300']"
                    @input="errors[f.key] = ''; error = ''" @keyup="checkCaps" @keydown="checkCaps" />
                <button v-if="f.key === 'currentPassword'" type="button" :title="show ? 'Hide passwords' : 'Show passwords'"
                    :aria-pressed="show"
                    class="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                    @click="show = !show">
                    <EyeOff v-if="show" class="w-4 h-4" />
                    <Eye v-else class="w-4 h-4" />
                </button>
            </span>
            <span v-if="errors[f.key]" :id="`pw-${f.key}-error`" class="mt-1.5 block text-xs font-bold text-red-600">{{ errors[f.key] }}</span>
            <span v-else-if="f.key === 'newPassword'" id="pw-newPassword-hint" class="mt-1.5 flex items-center gap-1.5 text-xs"
                :class="form.newPassword.length >= MIN_PASSWORD ? 'text-green-600 font-bold' : 'text-slate-400'">
                <Check v-if="form.newPassword.length >= MIN_PASSWORD" class="w-3.5 h-3.5" />
                At least {{ MIN_PASSWORD }} characters<template v-if="form.newPassword && form.newPassword.length < MIN_PASSWORD"> ({{ form.newPassword.length }}/{{ MIN_PASSWORD }})</template>
            </span>
        </div>

        <p v-if="capsLock" class="flex items-center gap-1.5 text-xs font-bold text-amber-700">
            <TriangleAlert class="w-3.5 h-3.5" /> Caps Lock is on
        </p>

        <p v-if="error" role="alert" class="flex items-start gap-2 text-sm bg-red-50 text-red-700 rounded-xl px-3.5 py-2.5">
            <CircleAlert class="w-4 h-4 mt-0.5 flex-shrink-0" /> {{ error }}
        </p>

        <div class="flex gap-2 pt-1">
            <button type="button" :class="[ghostBtn, 'flex-1']" :disabled="busy" @click="emit('close')">Cancel</button>
            <button type="submit" :class="[primaryBtn, 'flex-1 inline-flex items-center justify-center gap-2']" :disabled="busy">
                <LoaderCircle v-if="busy" class="w-4 h-4 animate-spin" />
                {{ busy ? 'Saving...' : 'Change password' }}
            </button>
        </div>
    </form>
</template>

<script setup>
import { nextTick, onMounted, reactive, ref, watch } from 'vue'
import { Check, CircleAlert, Eye, EyeOff, LoaderCircle, ShieldCheck, TriangleAlert } from 'lucide-vue-next'
import { changePassword } from '@/services/adminAuth'
import { MIN_PASSWORD, ghostBtn, inputClass, labelClass, othersSignedOut, primaryBtn } from './ui'

const emit = defineEmits(['close', 'busy', 'session-expired'])

const FIELDS = [
    { key: 'currentPassword', label: 'Current password', autocomplete: 'current-password' },
    { key: 'newPassword', label: 'New password', autocomplete: 'new-password' },
    { key: 'confirm', label: 'Repeat the new password', autocomplete: 'new-password' },
]

const form = reactive({ currentPassword: '', newPassword: '', confirm: '' })
const errors = reactive({ currentPassword: '', newPassword: '', confirm: '' })
const inputs = {}
const error = ref('')
const busy = ref(false)
const show = ref(false)
const capsLock = ref(false)
const done = ref(false)
const signedOutOthers = ref(0)
const doneButton = ref(null)

watch(busy, (value) => emit('busy', value))

const checkCaps = (e) => { capsLock.value = !!e.getModifierState?.('CapsLock') }

function focusFirstError() {
    const key = FIELDS.find((f) => errors[f.key])?.key
    if (key) inputs[key]?.focus()
}

async function submit() {
    error.value = ''
    errors.currentPassword = form.currentPassword ? '' : 'Enter your current password.'
    errors.newPassword = form.newPassword.length >= MIN_PASSWORD ? '' : `The new password must be at least ${MIN_PASSWORD} characters.`
    errors.confirm = !errors.newPassword && form.confirm !== form.newPassword ? 'The two new passwords are different.' : ''
    if (!errors.newPassword && form.newPassword === form.currentPassword) {
        errors.newPassword = 'Choose a password different from the current one.'
    }
    if (errors.currentPassword || errors.newPassword || errors.confirm) return focusFirstError()

    busy.value = true
    try {
        const result = await changePassword(form.currentPassword, form.newPassword)
        signedOutOthers.value = result?.signedOutOthers || 0
        Object.assign(form, { currentPassword: '', newPassword: '', confirm: '' })
        done.value = true
        busy.value = false
        await nextTick()
        doneButton.value?.focus()
    } catch (err) {
        busy.value = false
        if (err.status === 401) return emit('session-expired')
        const fieldErrors = err.errors || {}
        for (const key of Object.keys(errors)) errors[key] = fieldErrors[key] || ''
        if (Object.values(errors).some(Boolean)) focusFirstError()
        else error.value = err.status ? err.message : `Cannot reach the server: ${err.message}`
    }
}

onMounted(() => inputs.currentPassword?.focus())
</script>
