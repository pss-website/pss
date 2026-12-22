<template>
    <div class="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6 items-start">
        <!-- ============ List picker ============ -->
        <nav class="bg-white rounded-[1.5rem] border border-slate-100 p-3 lg:sticky lg:top-28 space-y-4" aria-label="Lists">
            <div v-for="group in groups" :key="group.name">
                <p class="px-3 mb-1 text-[10px] font-black uppercase tracking-widest text-slate-400">{{ group.name }}</p>
                <button v-for="id in group.ids" :key="id" type="button" @click="selectList(id)"
                    class="w-full text-left px-3 py-2 rounded-xl text-sm font-bold transition flex items-center justify-between gap-2"
                    :class="id === listId ? 'bg-primary text-white' : 'text-slate-700 hover:bg-slate-100'">
                    <span class="truncate">{{ LISTS[id].label }}</span>
                    <span class="flex items-center gap-1.5 flex-shrink-0">
                        <span v-if="id === listId && dirty" class="w-2 h-2 rounded-full bg-secondary" title="Unsaved changes"></span>
                        <span class="min-w-6 h-5 px-1.5 rounded-full text-[11px] leading-5 text-center"
                            :class="id === listId ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'">{{ countOf(id) }}</span>
                    </span>
                </button>
            </div>
        </nav>

        <div class="space-y-5 min-w-0">
            <!-- ============ Header ============ -->
            <header class="bg-white rounded-[1.5rem] border border-slate-100 p-6 space-y-5">
                <div class="flex flex-wrap items-start justify-between gap-4">
                    <div class="min-w-0">
                        <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">{{ listDef.group }}</p>
                        <h2 class="mt-1 text-2xl font-black text-slate-900 flex flex-wrap items-center gap-3">
                            {{ listDef.label }}
                            <span class="px-2.5 py-1 rounded-full text-[11px] font-bold"
                                :class="isCustom ? 'bg-sky-50 text-primary-dark' : 'bg-slate-100 text-slate-500'">
                                {{ isCustom ? 'Edited' : 'Original' }}
                            </span>
                        </h2>
                        <p class="mt-1 text-sm text-slate-500 max-w-2xl">{{ description }}</p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <a :href="pageHref" target="_blank" :class="ghostBtn" class="inline-flex items-center gap-2">
                            <ExternalLink class="w-4 h-4" /> Open page
                        </a>
                        <button v-if="isCustom" type="button" :class="ghostBtn"
                            class="inline-flex items-center gap-2 hover:!text-red-600" @click="restoreOriginal">
                            <RotateCcw class="w-4 h-4" /> Restore original
                        </button>
                    </div>
                </div>

                <div v-if="kind !== 'partner'" class="flex flex-wrap items-center gap-3">
                    <div class="inline-flex bg-slate-50 border border-slate-200 rounded-2xl p-1 gap-1" role="tablist" aria-label="Language">
                        <button v-for="l in LANG_TABS" :key="l" type="button" role="tab" :aria-selected="editLang === l"
                            class="px-4 py-2 rounded-xl text-sm font-bold transition"
                            :class="editLang === l ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-white'"
                            @click="setLang(l)">{{ LOCALE_NAMES[l] }}</button>
                    </div>
                    <span v-if="editLang !== 'en'" class="text-xs text-slate-500">
                        Empty {{ LOCALE_NAMES[editLang] }} fields show the English text on the website.
                    </span>
                </div>
            </header>

            <!-- ============ Team members ============ -->
            <div v-if="kind === 'team'" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                <article v-for="(item, index) in items" :key="item.id"
                    class="group bg-white rounded-[1.5rem] border shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
                    :class="missing(item) ? 'border-red-300' : 'border-slate-100'">
                    <label class="relative block aspect-[5/4] bg-slate-100 cursor-pointer overflow-hidden" title="Change photo">
                        <img v-if="item.image" :src="imageUrl(item.image)" alt="" class="w-full h-full object-cover object-top" />
                        <span v-else class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400">
                            <ImagePlus class="w-8 h-8" />
                            <span class="text-sm font-bold">Add photo <span class="text-red-500">*</span></span>
                        </span>
                        <span class="absolute top-3 left-3 bg-white/90 backdrop-blur rounded-full px-2.5 py-1 text-xs font-black text-slate-700 shadow-sm">
                            {{ index + 1 }}
                        </span>
                        <span v-if="item.image || uploadingId === item.id"
                            class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/75 to-transparent text-white text-sm font-bold px-4 pt-8 pb-3 flex items-center gap-2 transition"
                            :class="uploadingId === item.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'">
                            <Camera class="w-4 h-4" /> {{ uploadingId === item.id ? 'Uploading...' : 'Change photo' }}
                        </span>
                        <input type="file" class="sr-only" accept=".png,.jpg,.jpeg,.webp,.gif" @change="changeImage(item, $event)" />
                    </label>

                    <div class="p-5 space-y-4 flex-1">
                        <label class="block">
                            <span :class="labelClass">Name{{ editLang === 'en' ? ' *' : '' }}</span>
                            <input v-model="item.name[editLang]" maxlength="200" :lang="langAttr" :class="inputClass"
                                :placeholder="editLang === 'en' ? 'Full name' : item.name.en" />
                        </label>
                        <label class="block">
                            <span :class="labelClass">Role</span>
                            <input v-model="item.role[editLang]" maxlength="200" :lang="langAttr" :class="inputClass"
                                :placeholder="editLang === 'en' ? 'e.g. Chairman' : item.role.en" />
                        </label>
                        <p v-if="editLang !== 'en'" class="text-xs text-slate-500 leading-relaxed">
                            <span class="font-bold uppercase tracking-wider text-[10px] text-slate-400 mr-1">English</span>
                            {{ [item.name.en, item.role.en].filter(Boolean).join(' · ') || '—' }}
                        </p>
                    </div>

                    <footer class="px-3 py-2 border-t border-slate-100 flex items-center justify-between">
                        <div class="flex">
                            <button type="button" :class="iconBtn" :disabled="index === 0" title="Move earlier" @click="move(index, -1)">
                                <ArrowLeft class="w-4 h-4" />
                            </button>
                            <button type="button" :class="iconBtn" :disabled="index === items.length - 1" title="Move later" @click="move(index, 1)">
                                <ArrowRight class="w-4 h-4" />
                            </button>
                        </div>
                        <button type="button" :class="dangerBtn" @click="remove(index)"><Trash2 class="w-4 h-4" /> Remove</button>
                    </footer>
                </article>

                <button type="button" :class="addCard" class="min-h-[22rem]" @click="addMember">
                    <span class="w-12 h-12 rounded-full bg-sky-50 text-primary flex items-center justify-center"><Plus class="w-6 h-6" /></span>
                    <span class="font-bold">Add member</span>
                </button>
            </div>

            <!-- ============ Records (stories, majors, steps, cards, numbers) ============ -->
            <div v-else-if="kind === 'record'" class="space-y-3">
                <article v-for="(item, index) in items" :key="item.id"
                    class="bg-white rounded-[1.5rem] border shadow-sm transition overflow-hidden"
                    :class="open[item.id] ? 'border-primary/40 ring-4 ring-primary/5' : 'border-slate-100 hover:shadow-md'">
                    <div class="flex items-center gap-4 p-4">
                        <span class="w-8 h-8 rounded-full bg-slate-100 text-slate-500 text-xs font-black flex items-center justify-center flex-shrink-0">
                            {{ index + 1 }}
                        </span>
                        <div v-if="listDef.image" class="overflow-hidden bg-slate-100 flex-shrink-0 flex items-center justify-center"
                            :class="[listDef.imageShape === 'round' ? 'w-12 h-12 rounded-full' : 'w-20 h-14 rounded-xl', missing(item) && 'ring-2 ring-red-300']">
                            <img v-if="item.image" :src="imageUrl(item.image)" alt="" class="w-full h-full object-cover" />
                            <ImageIcon v-else class="w-5 h-5 text-slate-300" />
                        </div>
                        <button type="button" class="flex-1 min-w-0 text-left" @click="toggle(item)">
                            <p class="font-bold text-slate-900 truncate">{{ summary(item) || `New ${listDef.noun}` }}</p>
                            <p class="text-xs text-slate-500 truncate">{{ subtitle(item) || 'Click to edit' }}</p>
                        </button>
                        <span v-if="editLang !== 'en'" class="hidden md:inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold flex-shrink-0"
                            :class="filledCount(item, editLang) >= filledCount(item, 'en') ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'">
                            {{ filledCount(item, editLang) }}/{{ filledCount(item, 'en') }} translated
                        </span>
                        <div class="flex items-center flex-shrink-0">
                            <button type="button" :class="iconBtn" :disabled="index === 0" title="Move up" @click="move(index, -1)">
                                <ArrowUp class="w-4 h-4" />
                            </button>
                            <button type="button" :class="iconBtn" :disabled="index === items.length - 1" title="Move down" @click="move(index, 1)">
                                <ArrowDown class="w-4 h-4" />
                            </button>
                            <button type="button" :class="iconBtn" class="hover:!text-red-600 hover:!bg-red-50" title="Remove" @click="remove(index)">
                                <Trash2 class="w-4 h-4" />
                            </button>
                            <button type="button" class="ml-2" :class="open[item.id] ? primarySmallBtn : smallBtn" @click="toggle(item)">
                                {{ open[item.id] ? 'Done' : 'Edit' }}
                            </button>
                        </div>
                    </div>

                    <div v-if="open[item.id]" class="border-t border-slate-100 bg-slate-50/60 p-5 md:p-6 space-y-5">
                        <!-- Image and document -->
                        <div v-if="listDef.image || listDef.document" class="flex flex-wrap gap-4">
                            <div v-if="listDef.image" class="flex items-center gap-4 bg-white rounded-2xl border border-slate-100 p-3 pr-5">
                                <div class="overflow-hidden bg-slate-100 flex items-center justify-center"
                                    :class="listDef.imageShape === 'round' ? 'w-20 h-20 rounded-full' : 'w-32 h-20 rounded-xl'">
                                    <img v-if="item.image" :src="imageUrl(item.image)" alt="" class="w-full h-full object-cover" />
                                    <ImageIcon v-else class="w-6 h-6 text-slate-300" />
                                </div>
                                <div class="space-y-1.5">
                                    <p :class="labelClass" class="!mb-0">Image{{ listDef.image === 'required' ? ' *' : '' }}</p>
                                    <label :class="smallBtn" class="cursor-pointer inline-flex items-center gap-1.5">
                                        <Upload class="w-3.5 h-3.5" />
                                        {{ uploadingId === item.id ? 'Uploading...' : item.image ? 'Change image' : 'Upload image' }}
                                        <input type="file" class="sr-only" accept=".png,.jpg,.jpeg,.webp,.gif" @change="changeImage(item, $event)" />
                                    </label>
                                </div>
                            </div>
                            <div v-if="listDef.document" class="flex items-center gap-4 bg-white rounded-2xl border border-slate-100 p-3 pr-5">
                                <div class="w-14 h-20 rounded-xl bg-red-50 text-red-500 flex items-center justify-center"><FileText class="w-6 h-6" /></div>
                                <div class="space-y-1.5">
                                    <p :class="labelClass" class="!mb-0">{{ listDef.documentLabel || 'Document (PDF)' }}</p>
                                    <a v-if="item.document" :href="imageUrl(item.document)" target="_blank"
                                        class="block text-sm font-bold text-primary-dark hover:underline">Open current PDF ↗</a>
                                    <p v-else class="text-xs text-slate-500">None: the download button is hidden.</p>
                                    <div class="flex items-center gap-3">
                                        <label :class="smallBtn" class="cursor-pointer inline-flex items-center gap-1.5">
                                            <Upload class="w-3.5 h-3.5" />
                                            {{ uploadingId === `doc-${item.id}` ? 'Uploading...' : item.document ? 'Replace PDF' : 'Upload PDF' }}
                                            <input type="file" class="sr-only" accept=".pdf" @change="changeDocument(item, $event)" />
                                        </label>
                                        <button v-if="item.document" type="button" class="text-xs text-slate-500 hover:text-red-600 hover:underline"
                                            @click="item.document = null">Remove PDF</button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Fields that are the same in every language -->
                        <div v-if="plainFields.length" class="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <label v-for="f in plainFields" :key="f.id">
                                <span :class="labelClass">{{ f.label }}{{ f.required ? ' *' : '' }}</span>
                                <select v-if="f.type === 'select'" v-model="item[f.id]" :class="inputClass">
                                    <option v-for="o in f.options" :key="o.value" :value="o.value">{{ o.label }}</option>
                                </select>
                                <input v-else v-model="item[f.id]" inputmode="decimal" maxlength="12"
                                    :class="[inputClass, badNumber(item, f) && 'border-red-400 ring-2 ring-red-100']" />
                            </label>
                        </div>

                        <!-- Text in the selected language -->
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <label v-for="f in textFields" :key="f.id" class="block" :class="f.type !== 'text' ? 'md:col-span-2' : ''">
                                <span :class="labelClass">
                                    {{ f.label }}{{ f.required && editLang === 'en' ? ' *' : '' }}
                                    <span class="normal-case font-medium tracking-normal text-slate-400"> · {{ LOCALE_NAMES[editLang] }}</span>
                                    <span v-if="f.more" class="normal-case font-medium tracking-normal text-slate-400"> · shown after “Read more”</span>
                                </span>
                                <textarea v-if="f.type !== 'text'" v-model="item[f.id][editLang]" :rows="rowsFor(f, item[f.id][editLang])"
                                    maxlength="5000" :class="inputClass" :lang="langAttr"
                                    :placeholder="editLang !== 'en' ? item[f.id].en : f.type === 'lines' ? 'One per line' : ''"></textarea>
                                <input v-else v-model="item[f.id][editLang]" maxlength="200" :class="inputClass"
                                    :lang="langAttr" :placeholder="editLang !== 'en' ? item[f.id].en : ''" />
                            </label>
                        </div>
                    </div>
                </article>

                <button type="button" :class="addCard" class="w-full py-6 !flex-row" @click="addRecord">
                    <span class="w-9 h-9 rounded-full bg-sky-50 text-primary flex items-center justify-center"><Plus class="w-5 h-5" /></span>
                    <span class="font-bold">Add {{ listDef.noun }}</span>
                </button>
            </div>

            <!-- ============ Partners ============ -->
            <div v-else class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                <article v-for="(item, index) in items" :key="item.id"
                    class="group bg-white rounded-2xl border shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
                    :class="badUrl(item) ? 'border-red-300' : 'border-slate-100'">
                    <label class="relative h-28 flex items-center justify-center p-4 cursor-pointer border-b border-slate-100" title="Change logo">
                        <img :src="imageUrl(item.image)" alt="" class="max-h-full max-w-full object-contain" />
                        <span class="absolute top-2 left-2 text-[10px] font-black text-slate-400">{{ index + 1 }}</span>
                        <span class="absolute inset-0 bg-slate-900/60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                            :class="uploadingId === item.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'">
                            <Camera class="w-4 h-4" /> {{ uploadingId === item.id ? 'Uploading...' : 'Change logo' }}
                        </span>
                        <input type="file" class="sr-only" accept=".png,.jpg,.jpeg,.webp,.gif" @change="changeImage(item, $event)" />
                    </label>
                    <div class="p-3 space-y-2 flex-1">
                        <input v-model="item.name" maxlength="200" placeholder="Name (optional)" :class="[inputClass, '!text-xs !py-1.5']" />
                        <div class="relative">
                            <Link2 class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input v-model="item.url" maxlength="500" placeholder="Website (optional)"
                                :class="[inputClass, '!text-xs !py-1.5 !pl-7', badUrl(item) && 'border-red-400 ring-2 ring-red-100']" />
                        </div>
                    </div>
                    <footer class="px-1.5 py-1 border-t border-slate-100 flex items-center justify-between">
                        <div class="flex">
                            <button type="button" :class="iconBtn" :disabled="index === 0" title="Move earlier" @click="move(index, -1)">
                                <ArrowLeft class="w-4 h-4" />
                            </button>
                            <button type="button" :class="iconBtn" :disabled="index === items.length - 1" title="Move later" @click="move(index, 1)">
                                <ArrowRight class="w-4 h-4" />
                            </button>
                        </div>
                        <button type="button" :class="iconBtn" class="hover:!text-red-600 hover:!bg-red-50" title="Remove" @click="remove(index)">
                            <Trash2 class="w-4 h-4" />
                        </button>
                    </footer>
                </article>

                <label :class="addCard" class="min-h-[13rem] cursor-pointer">
                    <span class="w-12 h-12 rounded-full bg-sky-50 text-primary flex items-center justify-center"><Plus class="w-6 h-6" /></span>
                    <span class="text-sm font-bold">{{ uploadingId === 'new' ? 'Uploading...' : 'Add partner logo' }}</span>
                    <input type="file" class="sr-only" accept=".png,.jpg,.jpeg,.webp,.gif" @change="addPartner" />
                </label>
            </div>
        </div>

        <!-- Save bar -->
        <div v-if="dirty" class="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-2xl px-4 py-3">
            <div class="max-w-7xl mx-auto flex items-center justify-between gap-4 pr-20">
                <span class="text-sm font-bold">Unsaved changes to {{ LISTS[listId].label }}</span>
                <div class="flex gap-2">
                    <button type="button" :class="ghostBtn" @click="discard">Discard</button>
                    <button type="button" :disabled="saving" :class="secondaryBtn" @click="save">Save changes</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { computed, reactive, ref, onMounted, onBeforeUnmount } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { LOCALES, contentAdmin, imageUrl, lists, refreshContent } from '@/content'
import { LISTS, currentItems } from '@/content/lists'
import {
    ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Camera, ExternalLink, FileText, Image as ImageIcon, ImagePlus, Link2,
    Plus, RotateCcw, Trash2, Upload,
} from 'lucide-vue-next'

const props = defineProps({ token: { type: String, required: true } })
const emit = defineEmits(['notice', 'error'])

const LOCALE_NAMES = { en: 'English', fr: 'Français', kh: 'ខ្មែរ Khmer' }
const LANG_TABS = ['en', 'kh', 'fr']
const labelClass = 'block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1'
const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary'
const primarySmallBtn = 'px-3 py-1.5 rounded-lg bg-primary border border-primary text-white text-xs font-bold transition'
const smallBtn = 'px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold hover:bg-slate-100 transition disabled:opacity-40 disabled:pointer-events-none'
const secondaryBtn = 'px-4 py-2 rounded-xl bg-secondary text-white text-sm font-bold hover:bg-secondary-light transition disabled:opacity-60'
const ghostBtn = 'px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold hover:bg-slate-100 transition'
const iconBtn = 'w-9 h-9 inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition disabled:opacity-30 disabled:pointer-events-none'
const dangerBtn = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition'
const addCard = 'rounded-[1.5rem] border-2 border-dashed border-slate-300 flex flex-col items-center justify-center gap-3 text-slate-500 hover:border-primary hover:text-primary-dark hover:bg-sky-50/50 transition'

const listId = ref('executive')
const items = ref([])
const savedJson = ref('[]')
const saving = ref(false)
const uploadingId = ref(null)
const open = reactive({}) // record id -> expanded in the editor
// Language being edited; shared with the Page text tab.
const LANG_KEY = 'pss_admin_lang'
const editLang = ref(LANG_TABS.includes(localStorage.getItem(LANG_KEY)) ? localStorage.getItem(LANG_KEY) : 'en')
function setLang(l) {
    editLang.value = l
    localStorage.setItem(LANG_KEY, l)
}
const langAttr = computed(() => (editLang.value === 'kh' ? 'km' : editLang.value))

const groups = Object.entries(LISTS).reduce((acc, [id, list]) => {
    const group = acc.find((g) => g.name === list.group) || acc[acc.push({ name: list.group, ids: [] }) - 1]
    group.ids.push(id)
    return acc
}, [])

const listDef = computed(() => ({ id: listId.value, ...LISTS[listId.value] }))
const kind = computed(() => listDef.value.kind)
const TEXT_TYPES = ['text', 'long', 'lines']
const textFields = computed(() => (listDef.value.fields || []).filter((f) => TEXT_TYPES.includes(f.type)))
const plainFields = computed(() => (listDef.value.fields || []).filter((f) => !TEXT_TYPES.includes(f.type)))
const isCustom = computed(() => !!lists[listId.value])
const dirty = computed(() => JSON.stringify(items.value) !== savedJson.value)
const countOf = (id) => (id === listId.value ? items.value.length : currentItems(id).length)
const description = computed(() => listDef.value.hint || {
    team: 'Click a photo to change it. Use the arrows to change the order on the page.',
    partner: 'Logos scroll on the home page in this order, split into three rows. With a website, the logo becomes a link.',
}[kind.value] || 'Click Edit to change an item. Use the arrows to change the order on the page.')
const pageHref = computed(() => `${import.meta.env.BASE_URL.replace(/\/$/, '')}${listDef.value.page}`)

// Editable copy, with every language present so inputs can bind to it.
function normalize(item) {
    if (kind.value === 'partner') return { id: item.id, name: item.name || '', url: item.url || '', image: item.image }
    const fill = (v) => Object.fromEntries(LOCALES.map((l) => [l, v?.[l] || '']))
    if (kind.value === 'record') {
        const def = listDef.value
        const out = { id: item.id }
        if (def.image) out.image = item.image || null
        if (def.document) out.document = item.document || null
        for (const f of def.fields) {
            if (f.type === 'select') out[f.id] = item[f.id] ?? f.options[0].value
            else if (f.type === 'number') out[f.id] = item[f.id] ?? ''
            else out[f.id] = fill(item[f.id])
        }
        return out
    }
    return { id: item.id, name: fill(item.name), role: fill(item.role), image: item.image || null }
}

function load() {
    items.value = currentItems(listId.value).map(normalize)
    savedJson.value = JSON.stringify(items.value)
}

function selectList(id) {
    if (id === listId.value) return
    if (dirty.value && !confirm('Discard unsaved changes to this list?')) return
    listId.value = id
    load()
}

const newId = () => `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const missing = (item) => !item.image

function move(index, delta) {
    const list = items.value
    const [item] = list.splice(index, 1)
    list.splice(index + delta, 0, item)
}

function remove(index) {
    const item = items.value[index]
    const label = kind.value === 'partner' ? item.name || 'this logo'
        : kind.value === 'record' ? `“${summary(item) || `this ${listDef.value.noun}`}”` : item.name.en || 'this member'
    if (confirm(`Remove ${label}?`)) items.value.splice(index, 1)
}

function addMember() {
    items.value.push(normalize({ id: newId() }))
}

function addRecord() {
    const item = normalize({ id: newId() })
    items.value.push(item)
    open[item.id] = true
    setLang('en')
}

const toggle = (item) => { open[item.id] = !open[item.id] }

const filledCount = (item, l) => textFields.value.filter((f) => item[f.id][l]?.trim()).length
const isNumber = (v) => /^\d+(\.\d+)?$/.test(String(v ?? '').trim())
const badNumber = (item, f) => f.type === 'number' && item[f.id] !== '' && !isNumber(item[f.id])

/** One-line title for a record in the editor, e.g. "1800+ Graduates" or a story's name. */
function summary(item) {
    const fields = listDef.value.fields
    const number = fields.find((f) => f.type === 'number')
    const main = fields.find((f) => f.required && TEXT_TYPES.includes(f.type))
    return [number && item[number.id] ? `${item[number.id]}${item.suffix || ''}` : '', main ? item[main.id].en : '']
        .filter(Boolean).join(' ')
}

function subtitle(item) {
    const parts = textFields.value.filter((f) => !f.required).map((f) => item[f.id].en?.trim()).filter(Boolean)
    return parts.slice(0, 2).join(' · ').replace(/\s+/g, ' ')
}

const rowsFor = (f, value) => Math.min(10, Math.max(f.type === 'lines' ? 4 : 2, Math.ceil((value || '').length / 90) + ((value || '').match(/\n/g)?.length || 0)))

async function upload(file) {
    return contentAdmin.uploadImage(props.token, file)
}

async function changeImage(item, event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    uploadingId.value = item.id
    try {
        item.image = { file: await upload(file) }
    } catch (err) {
        emit('error', err)
    } finally {
        uploadingId.value = null
    }
}

async function changeDocument(item, event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    uploadingId.value = `doc-${item.id}`
    try {
        item.document = { file: await contentAdmin.uploadDocument(props.token, file) }
    } catch (err) {
        emit('error', err)
    } finally {
        uploadingId.value = null
    }
}

async function addPartner(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    uploadingId.value = 'new'
    try {
        items.value.push({ id: newId(), name: file.name.replace(/\.[^.]+$/, ''), url: '', image: { file: await upload(file) } })
    } catch (err) {
        emit('error', err)
    } finally {
        uploadingId.value = null
    }
}

const badUrl = (item) => !!item.url && !/^https?:\/\//i.test(item.url.trim())

function problems() {
    if (kind.value === 'partner') {
        const bad = items.value.findIndex(badUrl)
        return bad >= 0 ? `Logo ${bad + 1}: the website must start with http:// or https://` : null
    }
    if (kind.value === 'record') {
        const def = listDef.value
        const noun = def.noun[0].toUpperCase() + def.noun.slice(1)
        for (const [i, item] of items.value.entries()) {
            for (const f of def.fields) {
                if (f.type === 'number' && !isNumber(item[f.id])) return `${noun} ${i + 1}: “${f.label}” must be a number`
                if (f.required && TEXT_TYPES.includes(f.type) && !item[f.id].en.trim()) {
                    return `${noun} ${i + 1}: “${f.label}” in English is required`
                }
            }
            if (def.image === 'required' && !item.image) return `${noun} ${i + 1}: an image is required`
        }
        return null
    }
    const i = items.value.findIndex((m) => !m.name.en.trim() || !m.image)
    if (i < 0) return null
    return `Member ${i + 1}: ${!items.value[i].name.en.trim() ? 'an English name' : 'a photo'} is required`
}

async function save() {
    const problem = problems()
    if (problem) return emit('error', new Error(problem))
    saving.value = true
    try {
        await contentAdmin.saveList(props.token, listId.value, items.value)
        await refreshContent()
        load()
        emit('notice', `${LISTS[listId.value].label} saved. The website is updated.`)
    } catch (err) {
        emit('error', err)
    } finally {
        saving.value = false
    }
}

function discard() {
    if (confirm('Discard unsaved changes to this list?')) load()
}

async function restoreOriginal() {
    if (!confirm(`Restore the original ${LISTS[listId.value].label}? Your edited version will be deleted.`)) return
    try {
        await contentAdmin.restoreList(props.token, listId.value)
        await refreshContent()
        load()
        emit('notice', `${LISTS[listId.value].label} restored to the original.`)
    } catch (err) {
        emit('error', err)
    }
}

const warnUnload = (e) => { if (dirty.value) e.preventDefault() }
onBeforeRouteLeave(() => !dirty.value || confirm('You have unsaved changes. Leave anyway?'))
onMounted(() => {
    load()
    window.addEventListener('beforeunload', warnUnload)
})
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnUnload))

defineExpose({ dirty, load })
</script>
