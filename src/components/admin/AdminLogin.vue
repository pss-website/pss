<template>
    <div class="min-h-[calc(100vh-14rem)] flex items-center justify-center py-4">
        <div class="w-full max-w-4xl grid md:grid-cols-2 bg-white rounded-[2rem] shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
            <!-- Brand panel -->
            <aside class="relative hidden md:flex flex-col justify-between gap-10 p-10 bg-gradient-to-br from-primary to-primary-dark text-white overflow-hidden">
                <span class="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10" aria-hidden="true"></span>
                <span class="absolute -bottom-32 -left-20 w-80 h-80 rounded-full bg-white/5" aria-hidden="true"></span>

                <div class="relative flex items-center gap-3">
                    <img :src="logo" alt="" class="w-12 h-12 rounded-full bg-white p-0.5 shadow" />
                    <div>
                        <p class="font-black leading-tight">Promoting Skills for Success</p>
                        <p class="text-xs text-white/75">Website admin</p>
                    </div>
                </div>

                <div class="relative">
                    <h2 class="text-3xl font-black leading-tight">Manage the website in one place.</h2>
                    <ul class="mt-6 space-y-3 text-sm text-white/90">
                        <li v-for="item in FEATURES" :key="item" class="flex items-center gap-3">
                            <span class="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center flex-shrink-0">
                                <Check class="w-3.5 h-3.5" />
                            </span>
                            {{ item }}
                        </li>
                    </ul>
                </div>

                <p class="relative text-xs text-white/60">Only the PSS admin can sign in here.</p>
            </aside>

            <!-- Form -->
            <form class="p-8 sm:p-10 flex flex-col justify-center gap-5" @submit.prevent="submit">
                <div class="flex items-center gap-3 md:hidden">
                    <img :src="logo" alt="" class="w-10 h-10 rounded-full" />
                    <p class="font-black text-slate-900 leading-tight">Promoting Skills for Success</p>
                </div>

                <div>
                    <span class="w-12 h-12 rounded-2xl bg-sky-50 text-primary flex items-center justify-center mb-4">
                        <LockKeyhole class="w-6 h-6" />
                    </span>
                    <h1 class="text-2xl font-black text-slate-900">{{ title }}</h1>
                    <p class="text-sm text-slate-500 mt-1">Sign in with the admin account to continue.</p>
                </div>

                <p v-if="notice" class="flex items-start gap-2 text-sm bg-amber-50 text-amber-800 rounded-xl px-3.5 py-2.5">
                    <Clock class="w-4 h-4 mt-0.5 flex-shrink-0" /> {{ notice }}
                </p>

                <label class="block">
                    <span :class="labelClass">Username</span>
                    <span class="relative block">
                        <User class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input ref="usernameInput" v-model="username" type="text" autocomplete="username" autocapitalize="off"
                            spellcheck="false" required :class="[inputClass, error && errClass]" @input="error = ''" />
                    </span>
                </label>

                <label class="block">
                    <span :class="labelClass">Password</span>
                    <span class="relative block">
                        <KeyRound class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" required
                            :class="[inputClass, '!pr-11', error && errClass]" @input="error = ''" @keyup="checkCaps" @keydown="checkCaps" />
                        <button type="button" :title="showPassword ? 'Hide password' : 'Show password'" :aria-pressed="showPassword"
                            class="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                            @click="showPassword = !showPassword">
                            <EyeOff v-if="showPassword" class="w-4 h-4" />
                            <Eye v-else class="w-4 h-4" />
                        </button>
                    </span>
                    <span v-if="capsLock" class="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-700">
                        <TriangleAlert class="w-3.5 h-3.5" /> Caps Lock is on
                    </span>
                </label>

                <p v-if="error" role="alert" class="flex items-start gap-2 text-sm bg-red-50 text-red-700 rounded-xl px-3.5 py-2.5">
                    <CircleAlert class="w-4 h-4 mt-0.5 flex-shrink-0" /> {{ error }}
                </p>

                <button type="submit" :disabled="busy"
                    class="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary text-white font-bold shadow-sm shadow-primary/30 hover:bg-primary-light transition disabled:opacity-70">
                    <LoaderCircle v-if="busy" class="w-4 h-4 animate-spin" />
                    {{ busy ? 'Signing in...' : 'Sign in' }}
                    <ArrowRight v-if="!busy" class="w-4 h-4" />
                </button>

                <p class="text-xs text-slate-400 text-center">
                    Forgot the password? It can be reset on the server with <code class="font-mono text-slate-500">npm run set-admin</code>.
                </p>
            </form>
        </div>
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import {
    ArrowRight, Check, CircleAlert, Clock, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, TriangleAlert, User,
} from 'lucide-vue-next'
import { signIn } from '@/services/adminAuth'
import { asset } from '@/content'
import logoUrl from '@/assets/images/pss_logo.png'

defineProps({
    title: { type: String, default: 'Admin' },
    notice: { type: String, default: '' }, // e.g. "Your session has expired."
})
const emit = defineEmits(['signed-in'])

const FEATURES = ['Page text in English, Khmer and French', 'Team, partners, stories and programs', 'Images and documents', 'Jobs and applications']
const logo = asset(logoUrl) // follows a logo replaced in the admin

const labelClass = 'block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5'
const inputClass = 'w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition'
const errClass = 'border-red-300'

const username = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)
const showPassword = ref(false)
const capsLock = ref(false)
const usernameInput = ref(null)

const checkCaps = (e) => { capsLock.value = !!e.getModifierState?.('CapsLock') }

async function submit() {
    error.value = ''
    busy.value = true
    try {
        await signIn(username.value.trim(), password.value)
        password.value = ''
        emit('signed-in')
    } catch (err) {
        error.value = err.status ? err.message : `Cannot reach the server: ${err.message}`
    } finally {
        busy.value = false
    }
}

onMounted(() => usernameInput.value?.focus())
</script>
