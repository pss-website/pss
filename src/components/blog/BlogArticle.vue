<template>
    <article>
        <!-- ============ Header ============ -->
        <header class="relative isolate overflow-hidden"
            :class="[post.cover ? 'bg-slate-900 text-white' : 'bg-gradient-to-br from-sky-50 via-white to-orange-50/60 text-slate-900',
                wide ? 'min-h-[32rem] md:min-h-[38rem] lg:min-h-[44rem] flex items-end' : 'rounded-[2rem] min-h-[22rem] flex items-end']">
            <template v-if="post.cover">
                <img :src="imageUrl(post.cover)" alt="" class="absolute inset-0 -z-20 w-full h-full object-cover" />
                <div class="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950 via-slate-950/55 to-slate-950/10"></div>
            </template>
            <template v-else>
                <div class="absolute inset-0 -z-10 opacity-60 [background-image:radial-gradient(#bae6fd_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]"></div>
                <div class="absolute -top-32 -right-24 -z-10 w-[28rem] h-[28rem] rounded-full bg-sky-100/80 blur-3xl"></div>
            </template>

            <div class="w-full mx-auto" :class="wide ? 'max-w-7xl px-6 pt-32 pb-10 md:pb-14' : 'px-6 sm:px-8 pt-16 pb-8'">
                <router-link v-if="backTo" :to="backTo"
                    class="inline-flex items-center gap-2 text-sm font-bold mb-8 md:mb-12 transition"
                    :class="post.cover ? 'text-white/80 hover:text-white' : 'text-slate-500 hover:text-[#00AEEF]'">
                    <span class="w-9 h-9 rounded-full flex items-center justify-center border transition"
                        :class="post.cover ? 'border-white/30 bg-white/10 backdrop-blur' : 'border-slate-200 bg-white'"><ArrowLeft class="w-4 h-4" /></span>
                    {{ t('blog.post.back') }}
                </router-link>

                <div class="flex flex-wrap items-center gap-2 mb-5">
                    <span v-if="category" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                        :class="post.cover ? 'bg-white/15 backdrop-blur text-white' : colorOf(category).chip">
                        <span class="w-1.5 h-1.5 rounded-full" :class="colorOf(category).dot"></span>{{ pick(category.name, lang) }}
                    </span>
                </div>
                <h1 class="font-extrabold leading-[1.1] tracking-tight max-w-4xl" :class="wide ? 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl' : 'text-3xl md:text-4xl'">{{ title }}</h1>
                <p v-if="lead" class="mt-5 max-w-3xl text-lg md:text-xl leading-relaxed" :class="post.cover ? 'text-white/85' : 'text-slate-600'">{{ lead }}</p>

                <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold" :class="post.cover ? 'text-white/80' : 'text-slate-500'">
                    <span class="inline-flex items-center gap-3">
                        <img :src="logo" alt="" class="w-10 h-10 rounded-full bg-white p-0.5 shadow-sm" />
                        <span class="leading-tight">
                            <span class="block text-[11px] uppercase tracking-wider opacity-70">{{ t('blog.post.published_by') }}</span>
                            <span class="font-bold" :class="post.cover ? 'text-white' : 'text-slate-800'">PSS Cambodia</span>
                        </span>
                    </span>
                    <time v-if="post.publishedAt" :datetime="post.publishedAt" class="inline-flex items-center gap-1.5"><CalendarDays class="w-4 h-4" />{{ formatDay(post.publishedAt, locale) }}</time>
                    <span v-if="minutes" class="inline-flex items-center gap-1.5"><Clock class="w-4 h-4" />{{ minutes }} {{ t('blog.list.min_read') }}</span>
                    <button v-if="photos.length" type="button" class="inline-flex items-center gap-1.5 hover:underline underline-offset-4" @click="openPhoto(0)">
                        <Images class="w-4 h-4" />{{ photos.length }} {{ t('blog.post.photos') }}
                    </button>
                </div>
            </div>
        </header>

        <!-- ============ Body ============ -->
        <div :class="wide ? 'max-w-7xl mx-auto px-6 py-12 md:py-16 lg:grid lg:grid-cols-[3rem_minmax(0,1fr)_17rem] xl:grid-cols-[3rem_minmax(0,1fr)_19rem] lg:gap-10 xl:gap-14' : 'py-10'">
            <!-- Share rail -->
            <aside v-if="wide && shareUrl" class="hidden lg:block">
                <div class="sticky top-36 z-10 flex flex-col items-center gap-3">
                    <span class="text-[10px] font-black uppercase tracking-widest text-slate-400 [writing-mode:vertical-rl] rotate-180 mb-1">{{ t('blog.post.share') }}</span>
                    <a v-for="s in shareLinks" :key="s.name" :href="s.href" target="_blank" rel="noopener noreferrer" :aria-label="s.name" :title="s.name"
                        class="w-11 h-11 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:text-white hover:border-transparent transition" :class="s.hover">
                        <component :is="s.icon" class="w-4 h-4" />
                    </a>
                    <button type="button" :aria-label="t('blog.post.copy_link')" :title="t('blog.post.copy_link')" @click="copyLink"
                        class="w-11 h-11 rounded-full border flex items-center justify-center transition"
                        :class="copied ? 'bg-green-500 border-green-500 text-white' : 'border-slate-200 text-slate-500 hover:bg-slate-900 hover:border-slate-900 hover:text-white'">
                        <component :is="copied ? Check : LinkIcon" class="w-4 h-4" />
                    </button>
                    <template v-if="siteSettings.getInvolved">
                        <span class="w-6 h-px bg-slate-200 my-1" aria-hidden="true"></span>
                        <router-link to="/get-involved" class="rail-donate group relative w-11 h-11 rounded-full flex items-center justify-center text-white"
                            :aria-label="t('common.navbar.donate')">
                            <Heart class="rail-heart w-4 h-4" fill="currentColor" stroke-width="0" />
                            <span class="pointer-events-none absolute left-full ml-3 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 transition">{{ t('common.navbar.donate_short') }}</span>
                        </router-link>
                    </template>
                </div>
            </aside>

            <div class="min-w-0" :class="wide ? 'max-w-3xl lg:max-w-none mx-auto w-full' : ''">
                <div class="rich-text rich-article" v-html="body.html" @click="onBodyClick"></div>

                <!-- Photo album -->
                <section v-if="gallery.length" id="photos" class="mt-14 scroll-mt-32">
                    <div class="flex flex-wrap items-end justify-between gap-3 mb-5">
                        <h2 class="flex items-center gap-3 text-2xl md:text-3xl font-black text-slate-900">
                            <span class="w-11 h-11 rounded-2xl bg-sky-50 text-[#00AEEF] flex items-center justify-center"><Images class="w-5 h-5" /></span>
                            {{ t('blog.post.photo_album') }}
                            <span class="text-base font-bold text-slate-400">{{ gallery.length }}</span>
                        </h2>
                        <button v-if="gallery.length > ALBUM_TILES" type="button" class="text-sm font-bold text-[#00AEEF] hover:underline underline-offset-4"
                            @click="openPhoto(photos.indexOf(gallery[0]))">{{ t('blog.post.view_all') }}</button>
                    </div>
                    <div class="grid gap-2 sm:gap-3 grid-cols-2 sm:grid-cols-4 auto-rows-[8rem] sm:auto-rows-[9rem] md:auto-rows-[10rem]">
                        <button v-for="(src, i) in gallery.slice(0, ALBUM_TILES)" :key="src" type="button"
                            class="group relative overflow-hidden rounded-2xl bg-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#00AEEF]/40"
                            :class="albumTileClass(i)" :aria-label="`${t('blog.post.photos')} ${i + 1}`" @click="openPhoto(photos.indexOf(src))">
                            <img :src="src" alt="" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                            <span class="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/15 transition"></span>
                            <span v-if="i === ALBUM_TILES - 1 && gallery.length > ALBUM_TILES"
                                class="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px] flex flex-col items-center justify-center text-white">
                                <span class="text-3xl font-black">+{{ gallery.length - ALBUM_TILES }}</span>
                                <span class="text-xs font-bold uppercase tracking-wider">{{ t('blog.post.view_all') }}</span>
                            </span>
                        </button>
                    </div>
                </section>

                <!-- Share (small screens) -->
                <div v-if="shareUrl" class="mt-12 pt-8 border-t border-slate-100 flex flex-wrap items-center gap-3" :class="wide ? 'lg:hidden' : ''">
                    <span class="text-sm font-black text-slate-800 mr-1">{{ t('blog.post.share') }}</span>
                    <a v-for="s in shareLinks" :key="s.name" :href="s.href" target="_blank" rel="noopener noreferrer"
                        class="inline-flex items-center gap-2 px-4 py-2 rounded-full text-white text-sm font-bold hover:opacity-90 transition" :class="s.solid">
                        <component :is="s.icon" class="w-4 h-4" /> {{ s.name }}
                    </a>
                    <button type="button" @click="copyLink"
                        class="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 text-slate-700 text-sm font-bold hover:border-[#00AEEF] hover:text-[#00AEEF] transition">
                        <component :is="copied ? Check : LinkIcon" class="w-4 h-4" />
                        <span aria-live="polite">{{ copied ? t('blog.post.copied') : t('blog.post.copy_link') }}</span>
                    </button>
                    <router-link v-if="siteSettings.getInvolved" to="/get-involved"
                        class="rail-donate inline-flex items-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full text-white text-sm font-bold">
                        <span class="w-7 h-7 rounded-full bg-white text-orange-500 flex items-center justify-center"><Heart class="rail-heart w-3.5 h-3.5" fill="currentColor" stroke-width="0" /></span>
                        {{ t('common.navbar.donate_short') }}
                    </router-link>
                </div>

                <!-- Author -->
                <div class="mt-12 rounded-[1.75rem] bg-slate-50 border border-slate-100 p-6 flex flex-col sm:flex-row sm:items-center gap-5">
                    <img :src="logo" alt="" class="w-16 h-16 rounded-full bg-white p-1 shadow-sm flex-shrink-0" />
                    <div class="flex-1">
                        <p class="text-[11px] font-black uppercase tracking-widest text-slate-400">{{ t('blog.post.published_by') }}</p>
                        <p class="text-lg font-black text-slate-900">Promoting Skills for Success</p>
                        <p class="text-sm text-slate-600 leading-relaxed mt-1">{{ t('blog.post.about_pss') }}</p>
                    </div>
                    <router-link v-if="wide" to="/about" class="inline-flex items-center gap-1.5 text-sm font-bold text-[#00AEEF] hover:underline underline-offset-4 whitespace-nowrap">
                        {{ t('blog.list.read_more') }} <ArrowRight class="w-4 h-4" />
                    </router-link>
                </div>
            </div>

            <!-- Side column -->
            <aside v-if="wide" class="hidden lg:block">
                <div class="sticky top-36 space-y-5">
                    <nav v-if="body.headings.length > 1" class="rounded-[1.5rem] border border-slate-100 p-5" :aria-label="t('blog.post.contents')">
                        <p class="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-3">{{ t('blog.post.contents') }}</p>
                        <ol class="space-y-1 border-l-2 border-slate-100">
                            <li v-for="h in body.headings" :key="h.id">
                                <a :href="`#${h.id}`" class="block -ml-0.5 border-l-2 py-1.5 text-sm leading-snug transition"
                                    :class="[h.level === 3 ? 'pl-6' : 'pl-4', activeHeading === h.id ? 'border-[#00AEEF] text-[#00AEEF] font-bold' : 'border-transparent text-slate-500 hover:text-slate-900']"
                                    @click.prevent="scrollToId(h.id)">{{ h.text }}</a>
                            </li>
                        </ol>
                    </nav>
                    <button v-if="gallery.length" type="button" class="group w-full rounded-[1.5rem] overflow-hidden border border-slate-100 text-left" @click="scrollToId('photos')">
                        <span class="grid grid-cols-3 gap-0.5">
                            <img v-for="src in gallery.slice(0, 3)" :key="src" :src="src" alt="" loading="lazy" class="aspect-square w-full object-cover" />
                        </span>
                        <span class="flex items-center justify-between px-5 py-3 text-sm font-bold text-slate-700 group-hover:text-[#00AEEF] transition">
                            <span class="inline-flex items-center gap-2"><Images class="w-4 h-4" /> {{ t('blog.post.photo_album') }} · {{ gallery.length }}</span>
                            <ArrowDown class="w-4 h-4" />
                        </span>
                    </button>
                </div>
            </aside>
        </div>

        <PhotoViewer ref="viewer" :photos="photos" />
    </article>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    ArrowDown, ArrowLeft, ArrowRight, CalendarDays, Check, Clock, Heart, Images, Link as LinkIcon, Send,
} from 'lucide-vue-next'
import { siteSettings } from '@/content'
import FacebookIcon from '@/components/common/FacebookIcon.vue'
import { formatDay } from '@/components/career/dates'
import { imageUrl } from '@/services/blogApi'
import { renderRichText } from '@/services/richText'
import logo from '@/assets/images/pss_logo.png'
import PhotoViewer from './PhotoViewer.vue'
import { colorOf, pick } from './blog'

const props = defineProps({
    post: { type: Object, required: true },
    category: { type: Object, default: null },
    shareUrl: { type: String, default: '' }, // empty: no share buttons (admin preview)
    language: { type: String, default: '' }, // admin preview of one translation; default: the site language
    backTo: { type: String, default: '' },
    preview: { type: Boolean, default: false }, // narrow layout for the admin editor
})
const { t, locale } = useI18n()
const wide = computed(() => !props.preview)
const ALBUM_TILES = 9

// A translation is shown only when its text is written; otherwise the whole post is in English.
const lang = computed(() => {
    const want = props.language || locale.value
    return props.post.body?.[want] ? want : 'en'
})
const title = computed(() => props.post.title?.[lang.value] || props.post.title?.en || '')
const lead = computed(() => props.post.excerptOwn?.[lang.value] || '')
const minutes = computed(() => props.post.minutes?.[lang.value] || 0)

// ----- body: anchors for headings, clickable images, runs of images shown as a grid -----
const body = computed(() => {
    const html = renderRichText(props.post.body?.[lang.value] || '', false, { allowImages: true })
    const tpl = document.createElement('template')
    tpl.innerHTML = html
    const headings = []
    tpl.content.querySelectorAll('h2, h3').forEach((el, i) => {
        const text = el.textContent.trim()
        if (!text) return
        el.id = `section-${i + 1}`
        el.classList.add('scroll-mt-32')
        headings.push({ id: el.id, text, level: el.tagName === 'H3' ? 3 : 2 })
    })
    const images = []
    for (const img of tpl.content.querySelectorAll('img')) {
        const src = imageUrl(img.getAttribute('src'))
        img.setAttribute('src', src)
        img.dataset.photo = '1'
        images.push(src)
    }
    // Two or more images in a row become a photo mosaic.
    const top = [...tpl.content.childNodes].filter((n) => n.nodeType === 1)
    for (let i = 0; i < top.length; i++) {
        if (top[i].tagName !== 'IMG') continue
        let j = i
        while (j + 1 < top.length && top[j + 1].tagName === 'IMG') j++
        if (j > i) {
            const spot = document.createComment('')
            top[i].before(spot) // mark the place first: building the group moves the images
            spot.replaceWith(photoGroup(top.slice(i, j + 1)))
        }
        i = j
    }
    return { html: tpl.innerHTML, headings, images }
})

/** A mosaic for images that follow each other: up to 4 tiles, the last one shows "+N" for the rest. */
function photoGroup(imgs) {
    const shown = Math.min(imgs.length, 4)
    const figure = document.createElement('figure')
    figure.className = `rich-gallery rich-gallery-${shown}`
    const grid = document.createElement('div')
    grid.className = 'rg-grid'
    imgs.forEach((img, i) => {
        const tile = document.createElement('span')
        tile.className = i < shown ? 'rg-item' : 'rg-item rg-hidden'
        if (i === shown - 1 && imgs.length > shown) tile.dataset.more = `+${imgs.length - shown}`
        img.before(tile)
        tile.appendChild(img)
        grid.appendChild(tile)
    })
    const caption = document.createElement('figcaption')
    caption.textContent = `${imgs.length} ${t('blog.post.photos')}`
    figure.append(grid, caption)
    return figure
}

const gallery = computed(() => (props.post.gallery || []).map(imageUrl))
// Every photo of the post, for the full-screen viewer: cover, photos in the text, album.
const photos = computed(() => [...new Set([props.post.cover ? imageUrl(props.post.cover) : null, ...body.value.images, ...gallery.value].filter(Boolean))])

const viewer = ref(null)
const openPhoto = (i) => viewer.value?.open(Math.max(0, i))
function onBodyClick(e) {
    const img = e.target.closest?.('img[data-photo]')
    if (img) openPhoto(photos.value.indexOf(img.getAttribute('src')))
}

// Big album tile first, then small ones.
const albumTileClass = (i) => (i === 0 ? 'col-span-2 row-span-2' : '')

// ----- table of contents -----
const activeHeading = ref('')
function scrollToId(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
let observer = null
function watchHeadings() {
    observer?.disconnect()
    if (!wide.value || body.value.headings.length < 2 || !('IntersectionObserver' in window)) return
    observer = new IntersectionObserver((entries) => {
        for (const e of entries) if (e.isIntersecting) activeHeading.value = e.target.id
    }, { rootMargin: '-120px 0px -65% 0px' })
    for (const h of body.value.headings) {
        const el = document.getElementById(h.id)
        if (el) observer.observe(el)
    }
}
onMounted(watchHeadings)
watch(() => body.value.html, () => nextTick(watchHeadings))
onBeforeUnmount(() => observer?.disconnect())

// ----- sharing -----
const shareLinks = computed(() => [
    { name: 'Facebook', icon: FacebookIcon, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(props.shareUrl)}`, solid: 'bg-[#1877F2]', hover: 'hover:bg-[#1877F2]' },
    { name: 'Telegram', icon: Send, href: `https://t.me/share/url?url=${encodeURIComponent(props.shareUrl)}&text=${encodeURIComponent(title.value)}`, solid: 'bg-[#229ED9]', hover: 'hover:bg-[#229ED9]' },
])
const copied = ref(false)
async function copyLink() {
    try {
        await navigator.clipboard.writeText(props.shareUrl)
        copied.value = true
        setTimeout(() => (copied.value = false), 2500)
    } catch {
        window.prompt(t('blog.post.copy_link'), props.shareUrl)
    }
}

</script>

<style scoped>
/* Donate next to the share buttons */
.rail-donate {
    background: linear-gradient(135deg, #ffb35c 0%, #ff9933 45%, #ff7a1a 100%);
    box-shadow: 0 8px 18px -8px rgb(194 65 12 / 0.7);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.rail-donate:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 22px -8px rgb(194 65 12 / 0.8);
}
.rail-donate:focus-visible {
    outline: 3px solid #ff9933;
    outline-offset: 3px;
}
.rail-heart {
    animation: rail-beat 2.4s ease-in-out infinite;
}
.rail-donate:hover .rail-heart {
    animation-duration: 0.9s;
}
@keyframes rail-beat {
    0%, 40%, 100% { transform: scale(1); }
    10% { transform: scale(1.2); }
    20% { transform: scale(0.95); }
    30% { transform: scale(1.1); }
}
@media (prefers-reduced-motion: reduce) {
    .rail-heart { animation: none; }
    .rail-donate, .rail-donate:hover { transition: none; transform: none; }
}
</style>
