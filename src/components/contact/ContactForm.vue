<template>
    <!-- Messages are saved on the server and read in the admin (Messages). -->
    <div class="p-6 sm:p-8 xl:p-10">
        <div v-if="!sent">
            <span class="w-10 h-10 rounded-xl bg-sky-50 text-[#00AEEF] flex items-center justify-center"><MessageSquareText class="w-[18px] h-[18px]" /></span>
            <h2 class="mt-4 text-2xl font-bold text-slate-900">{{ t('contact.form.title') }}</h2>
            <p class="mt-1.5 text-[15px] text-slate-500">{{ t('contact.form.subtitle') }}</p>

            <form class="relative mt-7 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5" novalidate @submit.prevent="send">
                <div>
                    <label for="ct-name" :class="labelClass">{{ t('contact.form.name_label') }} <span class="text-red-500">*</span></label>
                    <input id="ct-name" ref="nameInput" v-model.trim="form.name" type="text" autocomplete="name" maxlength="120"
                        :placeholder="t('contact.form.name_placeholder')" :class="inputClass(errors.name)"
                        :aria-invalid="!!errors.name" :aria-describedby="errors.name ? 'ct-name-err' : undefined" @input="errors.name = ''" />
                    <p v-if="errors.name" id="ct-name-err" :class="errorClass">{{ errors.name }}</p>
                </div>
                <div>
                    <label for="ct-email" :class="labelClass">{{ t('contact.form.email_label') }} <span class="text-red-500">*</span></label>
                    <input id="ct-email" v-model.trim="form.email" type="email" autocomplete="email" maxlength="160"
                        :placeholder="t('contact.form.email_placeholder')" :class="inputClass(errors.email)"
                        :aria-invalid="!!errors.email" :aria-describedby="errors.email ? 'ct-email-err' : undefined" @input="errors.email = ''" />
                    <p v-if="errors.email" id="ct-email-err" :class="errorClass">{{ errors.email }}</p>
                </div>

                <fieldset class="sm:col-span-2">
                    <legend :class="labelClass">{{ t('contact.form.subject_label') }}</legend>
                    <div class="flex flex-wrap gap-2">
                        <label v-for="s in subjects" :key="s.id"
                            class="cursor-pointer select-none px-3.5 py-1.5 rounded-lg border text-[13px] font-semibold transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#00AEEF]/25"
                            :class="form.subject === s.id ? 'bg-sky-50 border-[#00AEEF] text-[#0089c2]' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'">
                            <input v-model="form.subject" type="radio" name="ct-subject" :value="s.id" class="sr-only" />
                            {{ s.label }}
                        </label>
                    </div>
                </fieldset>

                <!-- Hidden from people (and screen readers): only bots fill it in. -->
                <div class="absolute -left-[9999px] w-px h-px overflow-hidden" aria-hidden="true">
                    <label for="ct-hp">Leave this empty</label>
                    <input id="ct-hp" v-model="form.hp" type="text" name="hp_extra" tabindex="-1" autocomplete="off" data-lpignore="true" data-1p-ignore />
                </div>

                <div class="sm:col-span-2">
                    <label for="ct-message" :class="labelClass">{{ t('contact.form.message_label') }} <span class="text-red-500">*</span></label>
                    <textarea id="ct-message" v-model="form.message" rows="5" maxlength="3000"
                        :placeholder="t('contact.form.message_placeholder')" :class="[inputClass(errors.message), 'resize-y min-h-[8rem]']"
                        :aria-invalid="!!errors.message" :aria-describedby="errors.message ? 'ct-message-err' : undefined" @input="errors.message = ''"></textarea>
                    <p v-if="errors.message" id="ct-message-err" :class="errorClass">{{ errors.message }}</p>
                </div>

                <p v-if="sendError" class="sm:col-span-2 flex items-start gap-2 rounded-xl bg-red-50 text-red-700 text-sm font-semibold px-4 py-3" role="alert">
                    <AlertCircle class="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{{ sendError }} <a v-if="!rateLimited" :href="`mailto:${email}`" class="underline underline-offset-2 break-all">{{ email }}</a></span>
                </p>

                <div class="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-4 sm:justify-between">
                    <p class="flex items-start gap-2 text-xs text-slate-500 max-w-sm">
                        <ShieldCheck class="w-4 h-4 flex-shrink-0 text-emerald-500 mt-px" />
                        {{ t('contact.form.privacy') }}
                    </p>
                    <button type="submit" :disabled="sending"
                        class="group flex-shrink-0 disabled:opacity-70 whitespace-nowrap inline-flex items-center justify-center gap-2 px-6 h-11 rounded-xl bg-[#00AEEF] text-white font-semibold shadow-sm shadow-sky-200 hover:bg-[#0099d4] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#00AEEF]/30 transition">
                        {{ sending ? t('contact.form.sending') : t('contact.form.submit_button') }}
                        <Loader2 v-if="sending" class="w-4 h-4 animate-spin" />
                        <Send v-else class="w-4 h-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                </div>
            </form>
        </div>

        <!-- After sending -->
        <div v-else class="py-6 md:py-10 text-center" role="status">
            <span class="mx-auto w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center ring-8 ring-emerald-50/50">
                <MailCheck class="w-7 h-7" />
            </span>
            <h2 class="mt-6 text-2xl font-extrabold text-slate-900">{{ t('contact.form.sent_title') }}</h2>
            <p class="mt-2 text-slate-500 max-w-md mx-auto">{{ t('contact.form.sent_text') }}</p>
            <p class="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-50 border border-slate-100 px-4 py-1.5 text-sm font-semibold text-slate-700 break-all"><Mail class="w-4 h-4 text-slate-400 flex-shrink-0" />{{ sentTo }}</p>
            <div class="mt-8">
                <button type="button" class="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50 transition" @click="reset">
                    {{ t('contact.form.again') }}
                </button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { AlertCircle, Loader2, Mail, MailCheck, MessageSquareText, Send, ShieldCheck } from 'lucide-vue-next'
import { useContact } from './contact'
import { ApiError, SUBJECTS, sendMessage } from '@/services/messagesApi'

const { t, locale } = useI18n()
const { email } = useContact()

const labelClass = 'block text-sm font-semibold text-slate-700 mb-1.5'
const errorClass = 'mt-1.5 text-sm font-semibold text-red-600'
const inputClass = (error) => [
    'w-full rounded-xl border bg-white px-4 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 shadow-sm shadow-slate-100 transition',
    'focus:outline-none focus:ring-4',
    error ? 'border-red-300 focus:ring-red-100 focus:border-red-400' : 'border-slate-200 focus:ring-[#00AEEF]/15 focus:border-[#00AEEF]',
]

const subjects = computed(() => [1, 2, 3, 4].map((n) => ({ id: n, label: t(`contact.form.subject_option_${n}`) })))
const form = reactive({ name: '', email: '', subject: 1, message: '', hp: '' })
const errors = reactive({ name: '', email: '', message: '' })
const sent = ref(false)
let openedAt = Date.now()
const sentTo = ref('')
const sending = ref(false)
const sendError = ref('')
const rateLimited = ref(false)
const nameInput = ref(null)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function validate() {
    errors.name = form.name ? '' : t('contact.form.required')
    errors.email = !form.email ? t('contact.form.required') : EMAIL_RE.test(form.email) ? '' : t('contact.form.email_invalid')
    errors.message = form.message.trim() ? '' : t('contact.form.required')
    const first = ['name', 'email', 'message'].find((k) => errors[k])
    if (first) document.getElementById(`ct-${first}`)?.focus()
    return !first
}

async function send() {
    sendError.value = ''
    if (!validate() || sending.value) return
    sending.value = true
    try {
        await sendMessage({
            name: form.name,
            email: form.email,
            subject: SUBJECTS[form.subject - 1],
            message: form.message,
            locale: locale.value,
            hp_extra: form.hp,
            t: Date.now() - openedAt, // how long the form was open (spam check)
        })
        sentTo.value = form.email
        sent.value = true
    } catch (err) {
        rateLimited.value = err instanceof ApiError && err.status === 429
        if (err instanceof ApiError && err.status === 400 && err.errors && Object.keys(err.errors).length) {
            // the server found a problem the browser didn't: show it on the field
            for (const k of ['name', 'email', 'message']) {
                if (err.errors[k]) errors[k] = err.errors[k] === 'invalid' ? t('contact.form.email_invalid') : t('contact.form.required')
            }
        } else {
            sendError.value = rateLimited.value ? t('contact.form.error_rate') : t('contact.form.error_send')
        }
    } finally {
        sending.value = false
    }
}

async function reset() {
    Object.assign(form, { name: '', email: '', subject: 1, message: '', hp: '' })
    sent.value = false
    sendError.value = ''
    openedAt = Date.now()
    await nextTick()
    nameInput.value?.focus()
}
</script>
