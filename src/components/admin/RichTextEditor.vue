<template>
    <div class="rich-editor rounded-xl border bg-white transition focus-within:ring-2 focus-within:ring-primary/40 focus-within:border-primary"
        :class="invalid ? 'border-red-400' : 'border-slate-200'">
        <!-- Toolbar -->
        <div v-if="editor" class="flex flex-wrap items-center gap-0.5 px-1.5 py-1.5 border-b border-slate-100 rounded-t-xl"
            :class="stickyToolbar ? 'sticky top-0 z-10 bg-slate-50/95 backdrop-blur' : 'bg-slate-50/70'"
            role="toolbar" :aria-label="`${label} formatting`" @mousedown.prevent>
            <button v-for="b in groups.text" :key="b.title" type="button" :title="b.title" :aria-pressed="b.active?.() || false"
                :class="btn(b.active?.())" @click="b.run()"><component :is="b.icon" class="w-4 h-4" /></button>
            <span :class="divider"></span>
            <button v-for="b in groups.blocks" :key="b.title" type="button" :title="b.title" :aria-pressed="b.active?.() || false"
                :class="btn(b.active?.())" @click="b.run()"><component :is="b.icon" class="w-4 h-4" /></button>
            <span :class="divider"></span>
            <button type="button" title="Link" :aria-pressed="editor.isActive('link')" :class="btn(editor.isActive('link'))" @click="setLink">
                <Link2 class="w-4 h-4" />
            </button>
            <button type="button" title="Insert table" :class="btn(false)" @click="insertTable"><Table2 class="w-4 h-4" /></button>
            <template v-if="uploadImage">
                <button type="button" title="Insert image" :class="btn(false)" :disabled="imageBusy" @click="imageInput.click()">
                    <LoaderCircle v-if="imageBusy" class="w-4 h-4 animate-spin" />
                    <ImagePlus v-else class="w-4 h-4" />
                </button>
                <input ref="imageInput" type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="hidden" @change="addImage" />
            </template>
            <span :class="divider"></span>
            <button type="button" title="Undo" :class="btn(false)" :disabled="!editor.can().undo()" @click="editor.chain().focus().undo().run()">
                <Undo2 class="w-4 h-4" />
            </button>
            <button type="button" title="Redo" :class="btn(false)" :disabled="!editor.can().redo()" @click="editor.chain().focus().redo().run()">
                <Redo2 class="w-4 h-4" />
            </button>

            <p v-if="imageError" role="alert" class="w-full px-1.5 pt-1 text-xs font-bold text-red-600">{{ imageError }}</p>

            <!-- Table tools, shown while the cursor is in a table -->
            <div v-if="editor.isActive('table')" class="w-full flex flex-wrap items-center gap-1 pt-1.5 mt-1 border-t border-slate-100">
                <span class="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1.5">Table</span>
                <button v-for="b in tableTools" :key="b.title" type="button" :class="[smallBtn, b.danger && 'hover:!text-red-600 hover:!bg-red-50']"
                    @click="b.run()">{{ b.title }}</button>
            </div>
        </div>

        <EditorContent :editor="editor" class="rich-text text-[15px]" :class="tall && 'rich-editor-tall'" />
    </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import { TableKit } from '@tiptap/extension-table'
import { Placeholder } from '@tiptap/extensions'
import { Image } from '@tiptap/extension-image'
import {
    Bold, Heading2, Heading3, Heading4, ImagePlus, Italic, Link2, List, ListOrdered, LoaderCircle, Pilcrow, Quote, Redo2, Strikethrough, Table2,
    Underline, Undo2,
} from 'lucide-vue-next'
import { toRichHtml } from '@/services/richText'

const props = defineProps({
    modelValue: { type: String, default: '' },
    label: { type: String, default: 'Text' },
    placeholder: { type: String, default: '' },
    asList: { type: Boolean, default: false }, // older plain text: one bullet per line
    invalid: { type: Boolean, default: false },
    // async (file) => image address. When given, the toolbar gets an "Insert image" button.
    uploadImage: { type: Function, default: null },
    headingLevels: { type: Array, default: () => [3, 4] }, // the two heading sizes offered in the toolbar
    stickyToolbar: { type: Boolean, default: false }, // keep the toolbar visible while scrolling a long text
    tall: { type: Boolean, default: false }, // more room to write (blog posts)
})
const emit = defineEmits(['update:modelValue'])

const btn = (active) => [
    'w-8 h-8 inline-flex items-center justify-center rounded-lg transition disabled:opacity-30 disabled:pointer-events-none',
    active ? 'bg-primary text-white' : 'text-slate-600 hover:bg-white hover:text-slate-900',
]
const divider = 'w-px h-5 bg-slate-200 mx-1'
const smallBtn = 'px-2.5 py-1 rounded-lg text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 transition'

// The editor emits HTML; an empty editor is stored as ''.
// Empty paragraphs at the end (e.g. the one kept after a list or table) are not saved.
const toValue = (ed) => (ed.isEmpty ? '' : ed.getHTML().replace(/(<p><\/p>)+$/, ''))

const editor = useEditor({
    content: toRichHtml(props.modelValue, props.asList),
    extensions: [
        StarterKit.configure({
            heading: { levels: [2, 3, 4] }, // all kept when loading a text; the toolbar offers headingLevels
            code: false,
            codeBlock: false,
            link: { openOnClick: false, autolink: true, defaultProtocol: 'https', protocols: ['mailto', 'tel'] },
        }),
        TableKit.configure({ table: { resizable: false } }),
        Placeholder.configure({ placeholder: () => props.placeholder }),
        ...(props.uploadImage ? [Image.configure({ inline: false, allowBase64: false })] : []),
    ],
    editorProps: { attributes: { 'aria-label': props.label, role: 'textbox', 'aria-multiline': 'true' } },
    onUpdate: ({ editor: ed }) => {
        lastEmitted = toValue(ed)
        emit('update:modelValue', lastEmitted)
    },
})

// Reload the editor only when the value is replaced from outside. (Comparing with the editor's
// current content would undo fast typing: the prop can lag a few keystrokes behind the editor.)
let lastEmitted = props.modelValue
watch(() => props.modelValue, (value) => {
    const ed = editor.value
    if (!ed || value === lastEmitted) return
    lastEmitted = value
    ed.commands.setContent(toRichHtml(value, props.asList), { emitUpdate: false })
})

const HEADING_ICONS = { 2: Heading2, 3: Heading3, 4: Heading4 }
const run = (fn) => () => fn(editor.value.chain().focus()).run()
const groups = computed(() => {
    const ed = editor.value
    if (!ed) return { text: [], blocks: [] }
    return {
        text: [
            { title: 'Bold', icon: Bold, run: run((c) => c.toggleBold()), active: () => ed.isActive('bold') },
            { title: 'Italic', icon: Italic, run: run((c) => c.toggleItalic()), active: () => ed.isActive('italic') },
            { title: 'Underline', icon: Underline, run: run((c) => c.toggleUnderline()), active: () => ed.isActive('underline') },
            { title: 'Strikethrough', icon: Strikethrough, run: run((c) => c.toggleStrike()), active: () => ed.isActive('strike') },
        ],
        blocks: [
            { title: 'Paragraph', icon: Pilcrow, run: run((c) => c.setParagraph()), active: () => ed.isActive('paragraph') && !ed.isActive('listItem') },
            ...props.headingLevels.map((level, i) => ({
                title: i === 0 ? 'Heading' : 'Small heading',
                icon: HEADING_ICONS[level],
                run: run((c) => c.toggleHeading({ level })),
                active: () => ed.isActive('heading', { level }),
            })),
            { title: 'Bullet list', icon: List, run: run((c) => c.toggleBulletList()), active: () => ed.isActive('bulletList') },
            { title: 'Numbered list', icon: ListOrdered, run: run((c) => c.toggleOrderedList()), active: () => ed.isActive('orderedList') },
            { title: 'Quote', icon: Quote, run: run((c) => c.toggleBlockquote()), active: () => ed.isActive('blockquote') },
        ],
    }
})

const tableTools = [
    { title: '+ Row', run: run((c) => c.addRowAfter()) },
    { title: '+ Column', run: run((c) => c.addColumnAfter()) },
    { title: '− Row', run: run((c) => c.deleteRow()) },
    { title: '− Column', run: run((c) => c.deleteColumn()) },
    { title: 'Header row', run: run((c) => c.toggleHeaderRow()) },
    { title: 'Delete table', run: run((c) => c.deleteTable()), danger: true },
]

function insertTable() {
    editor.value.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
}

const imageInput = ref(null)
const imageBusy = ref(false)
const imageError = ref('')

async function addImage(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    imageError.value = ''
    imageBusy.value = true
    try {
        const src = await props.uploadImage(file)
        editor.value.chain().focus().setImage({ src, alt: '' }).run()
    } catch (err) {
        imageError.value = err.message || 'The image could not be uploaded.'
    } finally {
        imageBusy.value = false
    }
}

function setLink() {
    const ed = editor.value
    const previous = ed.getAttributes('link').href || ''
    const url = window.prompt('Link address (https://…, mailto:… or tel:…). Leave empty to remove the link.', previous)
    if (url === null) return
    const value = url.trim()
    if (!value) {
        ed.chain().focus().extendMarkRange('link').unsetLink().run()
        return
    }
    const href = /^(https?:|mailto:|tel:)/i.test(value) ? value : `https://${value}`
    ed.chain().focus().extendMarkRange('link').setLink({ href }).run()
}

</script>
