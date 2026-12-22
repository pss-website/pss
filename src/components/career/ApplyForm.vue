<template>
    <div class="relative overflow-hidden bg-slate-50 rounded-[2rem] md:rounded-[2.5rem] border border-slate-100">
        <div class="h-1.5 bg-gradient-to-r from-[#00AEEF] via-sky-400 to-[#F6A240]" aria-hidden="true"></div>

        <div v-if="submitted" class="text-center px-8 py-14" role="status">
            <div class="w-16 h-16 mx-auto mb-5 bg-green-100 text-green-600 rounded-3xl flex items-center justify-center">
                <CheckCircle class="w-8 h-8" />
            </div>
            <h3 class="text-2xl md:text-3xl font-black text-slate-900 mb-3">{{ t('career.form.success_title') }}</h3>
            <p class="text-slate-600 max-w-md mx-auto mb-8">{{ t('career.form.success_text') }}</p>
            <router-link to="/careers"
                class="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-white border border-slate-200 font-bold text-slate-700 hover:border-[#00AEEF] hover:text-[#00AEEF] transition">
                <ArrowLeft class="w-4 h-4" /> {{ t('career.detail.back') }}
            </router-link>
        </div>

        <form v-else class="p-6 md:p-10 space-y-6" novalidate @submit.prevent="submit">
            <div class="flex items-start gap-4">
                <span class="w-12 h-12 rounded-2xl bg-white text-[#F6A240] shadow-sm flex items-center justify-center flex-shrink-0">
                    <Send class="w-5 h-5" />
                </span>
                <div>
                    <h3 class="text-xl md:text-2xl font-black text-slate-900">{{ t('career.detail.apply_title') }}</h3>
                    <p class="text-slate-600 text-sm mt-1">{{ t('career.detail.apply_subtitle') }}</p>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                <label class="block">
                    <span :class="labelClass">{{ t('career.form.full_name') }} *</span>
                    <span class="relative block">
                        <User :class="fieldIcon" />
                        <input v-model="form.full_name" type="text" required maxlength="120" autocomplete="name"
                            :class="[inputClass, errors.full_name && errorClass]" @input="clear('full_name')" />
                    </span>
                </label>

                <label class="block">
                    <span :class="labelClass">{{ t('career.form.email') }} *</span>
                    <span class="relative block">
                        <Mail :class="fieldIcon" />
                        <input v-model="form.email" type="email" required maxlength="200" autocomplete="email"
                            :class="[inputClass, errors.email && errorClass]" @input="clear('email')" />
                    </span>
                </label>

                <label class="block md:col-span-2">
                    <span :class="labelClass">{{ t('career.form.phone') }} <span class="normal-case font-medium tracking-normal">{{ t('career.form.optional') }}</span></span>
                    <span class="relative block">
                        <Phone :class="fieldIcon" />
                        <input v-model="form.phone" type="tel" maxlength="40" autocomplete="tel"
                            :class="[inputClass, errors.phone && errorClass]" @input="clear('phone')" />
                    </span>
                </label>

                <label class="block md:col-span-2">
                    <span :class="labelClass">{{ t('career.form.cover_letter') }} <span class="normal-case font-medium tracking-normal">{{ t('career.form.optional') }}</span></span>
                    <textarea v-model="form.cover_letter" rows="5" maxlength="5000"
                        :placeholder="t('career.form.cover_letter_placeholder')"
                        :class="[inputClass, '!pl-4', errors.cover_letter && errorClass]" @input="clear('cover_letter')"></textarea>
                    <span class="block text-right text-xs text-slate-400 mt-1">{{ form.cover_letter.length }}/5000</span>
                </label>
            </div>

            <!-- CV upload -->
            <div>
                <span :class="labelClass">{{ t('career.form.cv') }} *</span>
                <div v-if="cv" class="flex items-center gap-4 bg-white rounded-2xl border px-4 py-3"
                    :class="errors.cv ? 'border-red-400 ring-2 ring-red-100' : 'border-slate-200'">
                    <span class="w-11 h-11 rounded-xl bg-red-50 text-red-500 flex items-center justify-center flex-shrink-0">
                        <FileText class="w-5 h-5" />
                    </span>
                    <span class="flex-1 min-w-0">
                        <span class="block font-bold text-slate-800 truncate">{{ cv.name }}</span>
                        <span class="block text-xs" :class="errors.cv ? 'text-red-600' : 'text-slate-500'">{{ fileSize(cv.size) }}</span>
                    </span>
                    <button type="button" class="px-3 py-1.5 rounded-lg text-sm font-bold text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
                        @click="removeFile">{{ t('career.form.remove') }}</button>
                </div>
                <label v-else
                    class="flex flex-col items-center justify-center gap-2 text-center rounded-2xl border-2 border-dashed px-6 py-8 cursor-pointer transition"
                    :class="dragging ? 'border-[#00AEEF] bg-sky-50' : errors.cv ? 'border-red-300 bg-red-50/50' : 'border-slate-300 bg-white hover:border-[#00AEEF] hover:bg-sky-50/50'"
                    @dragover.prevent="dragging = true" @dragleave="dragging = false" @drop.prevent="onDrop">
                    <span class="w-12 h-12 rounded-2xl bg-sky-50 text-[#00AEEF] flex items-center justify-center">
                        <CloudUpload class="w-6 h-6" />
                    </span>
                    <span class="font-bold text-slate-700">{{ t('career.form.drop') }}</span>
                    <input ref="fileInput" type="file" class="sr-only" accept=".pdf,.doc,.docx" @change="onFile" />
                </label>
            </div>

            <p v-if="message" role="alert" class="flex items-start gap-2 text-sm bg-red-50 text-red-700 rounded-xl px-4 py-3">
                <CircleAlert class="w-4 h-4 mt-0.5 flex-shrink-0" /> {{ message }}
            </p>

            <button type="submit" :disabled="submitting"
                class="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-secondary text-white font-bold text-lg shadow-lg shadow-orange-200 hover:bg-secondary-light hover:-translate-y-0.5 transition disabled:opacity-60 disabled:hover:translate-y-0">
                <LoaderCircle v-if="submitting" class="w-5 h-5 animate-spin" />
                <Send v-else class="w-5 h-5" />
                {{ submitting ? t('career.form.submitting') : t('career.form.submit') }}
            </button>

            <p class="flex items-start justify-center gap-2 text-sm text-slate-500 text-center">
                <Mail class="w-4 h-4 mt-0.5 flex-shrink-0 text-slate-400" />
                <span>
                    {{ t('career.detail.or_email') }} {{ t('career.detail.email_text') }}
                    <a :href="mailto" class="font-bold text-[#00AEEF] hover:underline break-all">{{ email }}</a>
                </span>
            </p>
        </form>
    </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    ArrowLeft, CheckCircle, CircleAlert, FileText, LoaderCircle, Mail, Phone, Send, CloudUpload, User,
} from 'lucide-vue-next'
import { applyToJob, ApiError } from '@/services/careerApi'

const props = defineProps({
    jobId: { type: [Number, String], required: true },
    jobTitle: { type: String, default: '' },
})
const { t } = useI18n()

// Applying by email is also accepted (same address as the footer).
const email = computed(() => t('common.footer.contact.email').trim())
const mailto = computed(() =>
    `mailto:${email.value}?subject=${encodeURIComponent(`${t('career.detail.email_subject')}: ${props.jobTitle}`)}`)

const labelClass = 'block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2'
const inputClass = 'w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition'
const fieldIcon = 'w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none'
const errorClass = 'border-red-400 ring-2 ring-red-100'

const form = reactive({ full_name: '', email: '', phone: '', cover_letter: '' })
const cv = ref(null)
const fileInput = ref(null)
const dragging = ref(false)
const errors = ref({})
const message = ref('')
const submitting = ref(false)
const submitted = ref(false)

const MAX_CV = 5 * 1024 * 1024
const isValidCv = (file) => !!file && file.size <= MAX_CV && /\.(pdf|docx?)$/i.test(file.name)
const fileSize = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

function clear(field) {
    if (errors.value[field]) errors.value = { ...errors.value, [field]: undefined }
}

function setFile(file) {
    cv.value = file || null
    errors.value = { ...errors.value, cv: file && !isValidCv(file) ? true : undefined }
}
const onFile = (e) => setFile(e.target.files?.[0])
function onDrop(e) {
    dragging.value = false
    setFile(e.dataTransfer?.files?.[0])
}
function removeFile() {
    cv.value = null
    errors.value = { ...errors.value, cv: undefined }
}

function validate() {
    const e = {}
    if (!form.full_name.trim()) e.full_name = true
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = true
    if (!isValidCv(cv.value)) e.cv = true
    errors.value = e
    return !Object.keys(e).length
}

async function submit() {
    message.value = ''
    if (!validate()) return

    const data = new FormData()
    Object.entries(form).forEach(([k, v]) => data.append(k, v.trim()))
    data.append('cv', cv.value)

    submitting.value = true
    try {
        await applyToJob(props.jobId, data)
        submitted.value = true
    } catch (err) {
        if (err instanceof ApiError && err.errors) errors.value = err.errors
        message.value = err instanceof ApiError && err.status !== 500 ? err.message : t('career.form.error')
    } finally {
        submitting.value = false
    }
}
</script>
