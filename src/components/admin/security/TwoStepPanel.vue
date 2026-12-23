<template>
    <div class="px-7 pb-7 pt-4">
        <!-- Loading -->
        <div v-if="enabled === null" class="py-10 flex justify-center text-slate-400">
            <LoaderCircle class="w-6 h-6 animate-spin" />
        </div>

        <!-- Just turned on -->
        <div v-else-if="stage === 'done'" class="text-center pt-2">
            <span class="mx-auto w-14 h-14 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center mb-4">
                <ShieldCheck class="w-7 h-7" />
            </span>
            <h3 class="text-lg font-black text-slate-900">Two-step sign-in is on</h3>
            <p class="text-sm text-slate-500 mt-2">
                From now on, signing in asks for a code from your app after the password. {{ othersSignedOut(signedOutOthers) }}
            </p>
            <button ref="focusTarget" type="button" :class="[primaryBtn, 'mt-6 w-full']" @click="emit('close')">Done</button>
        </div>

        <!-- ON: status + turn off -->
        <form v-else-if="enabled" class="space-y-5" novalidate @submit.prevent="turnOff">
            <div class="flex items-start gap-3 rounded-2xl bg-green-50 text-green-800 p-4">
                <ShieldCheck class="w-5 h-5 mt-0.5 flex-shrink-0" />
                <div class="text-sm">
                    <p class="font-black">Two-step sign-in is on</p>
                    <p class="mt-0.5 text-green-700">Signing in needs the password and a code from your authenticator app.</p>
                </div>
            </div>

            <template v-if="stage === 'turn-off'">
                <p class="text-sm text-slate-600">To turn it off, confirm with your password and a code from the app.</p>
                <PasswordField ref="focusTarget" v-model="password" :error="errors.currentPassword" @input="clear('currentPassword')" />
                <CodeField v-model="code" :error="errors.code" @input="clear('code')" />
                <p v-if="error" role="alert" class="flex items-start gap-2 text-sm bg-red-50 text-red-700 rounded-xl px-3.5 py-2.5">
                    <CircleAlert class="w-4 h-4 mt-0.5 flex-shrink-0" /> {{ error }}
                </p>
                <div class="flex gap-2">
                    <button type="button" :class="[ghostBtn, 'flex-1']" :disabled="busy" @click="stage = 'intro'; resetForm()">Cancel</button>
                    <button type="submit" :class="[dangerBtn, 'flex-1 inline-flex items-center justify-center gap-2']" :disabled="busy">
                        <LoaderCircle v-if="busy" class="w-4 h-4 animate-spin" /> Turn off
                    </button>
                </div>
            </template>
            <div v-else class="flex gap-2">
                <button type="button" :class="[ghostBtn, 'flex-1']" @click="emit('close')">Close</button>
                <button type="button" :class="[ghostBtn, 'flex-1 !text-red-600']" @click="startTurnOff">Turn off</button>
            </div>
        </form>

        <!-- OFF: scan the QR code and confirm -->
        <form v-else-if="stage === 'scan'" class="space-y-5" novalidate @submit.prevent="confirm">
            <ol class="space-y-4 text-sm text-slate-600">
                <li class="flex gap-3">
                    <span :class="stepNumber">1</span>
                    <span>Install an authenticator app on your phone, e.g. <b>Google Authenticator</b> or <b>Microsoft Authenticator</b>.</span>
                </li>
                <li class="flex gap-3">
                    <span :class="stepNumber">2</span>
                    <div class="flex-1 min-w-0">
                        <p>In the app, add an account and scan this QR code:</p>
                        <img :src="setup.qr" alt="QR code to scan with the authenticator app"
                            class="mt-3 w-44 h-44 mx-auto rounded-xl border border-slate-200 p-2 bg-white" />
                        <details class="mt-3 group">
                            <summary class="cursor-pointer text-xs font-bold text-primary hover:underline">Can't scan? Type a key instead</summary>
                            <div class="mt-2 flex items-center gap-2">
                                <code class="flex-1 min-w-0 break-all rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs text-slate-700 tracking-wider">{{ groupedSecret }}</code>
                                <button type="button" :title="copied ? 'Copied' : 'Copy key'"
                                    class="w-9 h-9 flex-shrink-0 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition"
                                    @click="copySecret">
                                    <Check v-if="copied" class="w-4 h-4 text-green-600" />
                                    <Copy v-else class="w-4 h-4" />
                                </button>
                            </div>
                            <p class="mt-1 text-xs text-slate-400">Account: PSS Cambodia · Time-based</p>
                        </details>
                    </div>
                </li>
                <li class="flex gap-3">
                    <span :class="stepNumber">3</span>
                    <div class="flex-1">
                        <p class="mb-2">Type the 6-digit code the app shows:</p>
                        <CodeField ref="focusTarget" v-model="code" :error="errors.code" hide-label @input="clear('code')" />
                    </div>
                </li>
            </ol>
            <p v-if="error" role="alert" class="flex items-start gap-2 text-sm bg-red-50 text-red-700 rounded-xl px-3.5 py-2.5">
                <CircleAlert class="w-4 h-4 mt-0.5 flex-shrink-0" /> {{ error }}
            </p>
            <div class="flex gap-2">
                <button type="button" :class="[ghostBtn, 'flex-1']" :disabled="busy" @click="stage = 'intro'; resetForm()">Cancel</button>
                <button type="submit" :class="[primaryBtn, 'flex-1 inline-flex items-center justify-center gap-2']" :disabled="busy">
                    <LoaderCircle v-if="busy" class="w-4 h-4 animate-spin" /> Turn on
                </button>
            </div>
        </form>

        <!-- OFF: explanation, then the password -->
        <form v-else class="space-y-5" novalidate @submit.prevent="start">
            <div class="flex items-start gap-3 rounded-2xl bg-amber-50 text-amber-900 p-4">
                <Smartphone class="w-5 h-5 mt-0.5 flex-shrink-0" />
                <div class="text-sm">
                    <p class="font-black">Two-step sign-in is off</p>
                    <p class="mt-0.5 text-amber-800">
                        Turn it on to also ask for a 6-digit code from an app on your phone. Then a stolen or guessed
                        password is not enough to sign in.
                    </p>
                </div>
            </div>
            <PasswordField ref="focusTarget" v-model="password" :error="errors.currentPassword" @input="clear('currentPassword')" />
            <p v-if="error" role="alert" class="flex items-start gap-2 text-sm bg-red-50 text-red-700 rounded-xl px-3.5 py-2.5">
                <CircleAlert class="w-4 h-4 mt-0.5 flex-shrink-0" /> {{ error }}
            </p>
            <div class="flex gap-2">
                <button type="button" :class="[ghostBtn, 'flex-1']" :disabled="busy" @click="emit('close')">Cancel</button>
                <button type="submit" :class="[primaryBtn, 'flex-1 inline-flex items-center justify-center gap-2']" :disabled="busy">
                    <LoaderCircle v-if="busy" class="w-4 h-4 animate-spin" /> Continue
                </button>
            </div>
        </form>
    </div>
</template>

<script setup>
import { computed, defineComponent, h, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { Check, CircleAlert, Copy, LoaderCircle, ShieldCheck, Smartphone } from 'lucide-vue-next'
import { disableTwoStep, enableTwoStep, startTwoStep } from '@/services/adminAuth'
import { codeInputClass, dangerBtn, digitsOf, formatCode, ghostBtn, inputClass, labelClass, othersSignedOut, primaryBtn } from './ui'

const props = defineProps({ enabled: { default: null } }) // true, false, or null while loading
const emit = defineEmits(['close', 'busy', 'session-expired', 'update:enabled'])

const stepNumber = 'w-6 h-6 flex-shrink-0 rounded-full bg-primary text-white text-xs font-black flex items-center justify-center'

// Small field components used by several stages.
const fieldError = (id, error) => (error ? h('span', { id, class: 'mt-1.5 block text-xs font-bold text-red-600' }, error) : null)
const PasswordField = defineComponent({
    props: { modelValue: String, error: String },
    emits: ['update:modelValue', 'input'],
    setup(p, { emit: e, expose }) {
        const el = ref(null)
        expose({ focus: () => el.value?.focus() })
        return () => h('div', [
            h('label', { for: 'ts-password', class: labelClass }, 'Current password'),
            h('input', {
                ref: el, id: 'ts-password', type: 'password', autocomplete: 'current-password', value: p.modelValue,
                class: [inputClass, p.error && '!border-red-300'], 'aria-invalid': !!p.error,
                'aria-describedby': p.error ? 'ts-password-error' : undefined,
                onInput: (ev) => { e('update:modelValue', ev.target.value); e('input') },
            }),
            fieldError('ts-password-error', p.error),
        ])
    },
})
const CodeField = defineComponent({
    props: { modelValue: String, error: String, hideLabel: Boolean },
    emits: ['update:modelValue', 'input'],
    setup(p, { emit: e, expose }) {
        const el = ref(null)
        expose({ focus: () => el.value?.focus() })
        return () => h('div', [
            h('label', { for: 'ts-code', class: p.hideLabel ? 'sr-only' : labelClass }, '6-digit code'),
            h('input', {
                ref: el, id: 'ts-code', type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 7,
                placeholder: '000 000', value: p.modelValue, class: [codeInputClass, p.error && '!border-red-300'],
                'aria-invalid': !!p.error, 'aria-describedby': p.error ? 'ts-code-error' : undefined,
                onInput: (ev) => { const v = formatCode(ev.target.value); ev.target.value = v; e('update:modelValue', v); e('input') },
            }),
            fieldError('ts-code-error', p.error),
        ])
    },
})

const stage = ref('intro') // intro | scan | done | turn-off
const password = ref('')
const code = ref('')
const errors = reactive({ currentPassword: '', code: '' })
const error = ref('')
const busy = ref(false)
const setup = ref(null)
const signedOutOthers = ref(0)
const copied = ref(false)
const focusTarget = ref(null)

watch(busy, (value) => emit('busy', value))

const groupedSecret = computed(() => setup.value?.secret.match(/.{1,4}/g).join(' ') || '')

function clear(key) {
    errors[key] = ''
    error.value = ''
}
function resetForm() {
    password.value = ''
    code.value = ''
    errors.currentPassword = errors.code = error.value = ''
    focusLater()
}
async function focusLater() {
    await nextTick()
    focusTarget.value?.focus()
}

/** Runs a request; shows field errors or a general error. Returns the result, or undefined on error. */
async function call(fn) {
    busy.value = true
    error.value = ''
    try {
        return await fn()
    } catch (err) {
        if (err.status === 401) {
            emit('session-expired')
            return
        }
        const fieldErrors = err.errors || {}
        errors.currentPassword = fieldErrors.currentPassword || ''
        errors.code = fieldErrors.code || ''
        if (!errors.currentPassword && !errors.code) error.value = err.status ? err.message : `Cannot reach the server: ${err.message}`
        if (errors.code) code.value = ''
        focusLater()
    } finally {
        busy.value = false
    }
}

async function start() {
    if (!password.value) {
        errors.currentPassword = 'Enter your current password.'
        return focusLater()
    }
    const result = await call(() => startTwoStep(password.value))
    if (!result) return
    setup.value = result
    password.value = ''
    stage.value = 'scan'
    focusLater()
}

async function confirm() {
    if (digitsOf(code.value).length !== 6) {
        errors.code = 'Type the 6-digit code from the app.'
        return focusLater()
    }
    const result = await call(() => enableTwoStep(digitsOf(code.value)))
    if (!result) return
    signedOutOthers.value = result.signedOutOthers || 0
    setup.value = null
    code.value = ''
    stage.value = 'done'
    emit('update:enabled', true)
    focusLater()
}

function startTurnOff() {
    stage.value = 'turn-off'
    resetForm()
}

async function turnOff() {
    errors.currentPassword = password.value ? '' : 'Enter your current password.'
    errors.code = digitsOf(code.value).length === 6 ? '' : 'Type the 6-digit code from the app.'
    if (errors.currentPassword || errors.code) return focusLater()
    const result = await call(() => disableTwoStep(password.value, digitsOf(code.value)))
    if (!result) return
    stage.value = 'intro'
    resetForm()
    emit('update:enabled', false)
}

async function copySecret() {
    try {
        await navigator.clipboard.writeText(setup.value.secret)
        copied.value = true
        setTimeout(() => (copied.value = false), 2000)
    } catch {
        /* clipboard not available: the key is visible to copy by hand */
    }
}

watch(() => props.enabled, () => focusLater())
onMounted(focusLater)
</script>
