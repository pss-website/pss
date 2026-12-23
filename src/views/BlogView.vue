<template>
    <NotFound v-if="off" />
    <div v-else class="bg-white text-slate-800 font-sans selection:bg-sky-100 selection:text-sky-900 overflow-x-clip">
        <PreviewBanner v-if="preview && !enabled" />

        <!-- ============ Hero ============ -->
        <section class="relative isolate overflow-hidden bg-gradient-to-b from-sky-50/90 via-sky-50/30 to-white">
            <div class="absolute inset-0 -z-10 opacity-60 [background-image:radial-gradient(#bae6fd_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden="true"></div>
            <div class="absolute -top-40 -right-32 -z-10 w-[34rem] h-[34rem] rounded-full bg-sky-100/70 blur-3xl" aria-hidden="true"></div>
            <div class="absolute top-24 -left-40 -z-10 w-96 h-96 rounded-full bg-orange-100/60 blur-3xl" aria-hidden="true"></div>

            <div class="px-6 pt-28 md:pt-36 pb-10 md:pb-14 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-8 lg:gap-16 items-end">
                <div class="animate-fade-in-up">
                    <span class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-sky-100 shadow-sm text-[#00AEEF] font-bold uppercase tracking-[0.25em] text-[10px] md:text-xs mb-5">
                        <Newspaper class="w-3.5 h-3.5" /> {{ t('blog.hero.badge') }}
                    </span>
                    <h1 class="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold leading-[1.1] tracking-tight pb-1 bg-gradient-to-r from-slate-900 via-slate-900 to-[#00AEEF] bg-clip-text text-transparent">
                        {{ t('blog.hero.title') }}
                    </h1>
                    <p class="mt-5 text-base md:text-lg text-slate-600 leading-relaxed max-w-2xl">{{ t('blog.hero.subtitle') }}</p>
                </div>

                <dl v-if="!loading && !error && posts.length" class="grid grid-cols-2 gap-3 w-full lg:w-auto">
                    <div v-for="s in heroStats" :key="s.label" class="bg-white/80 backdrop-blur rounded-2xl border border-slate-100 shadow-sm px-4 py-3 lg:px-5 lg:py-4 lg:min-w-[7.5rem]">
                        <dd class="text-2xl md:text-3xl font-black leading-none" :class="s.tone">{{ s.value }}</dd>
                        <dt class="mt-1.5 text-[11px] md:text-xs font-bold text-slate-500 uppercase tracking-wider">{{ s.label }}</dt>
                    </div>
                </dl>
            </div>
        </section>

        <!-- ============ Filters (stay at the top while scrolling) ============ -->
        <div v-if="!loading && !error && posts.length" class="sticky top-[68px] md:top-[72px] z-30 bg-white/85 backdrop-blur-md border-y border-slate-100">
            <div class="max-w-7xl mx-auto px-6 py-3 flex flex-col md:flex-row md:items-center gap-3">
                <div class="relative flex-1 min-w-0">
                    <div class="flex gap-2 overflow-x-auto -mx-1 px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" :aria-label="t('blog.hero.topics')">
                        <button type="button" :aria-pressed="!activeSlug"
                            class="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold border transition"
                            :class="!activeSlug ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'"
                            @click="setCategory('')">
                            {{ t('blog.list.all') }} <span class="text-xs font-semibold opacity-60">{{ posts.length }}</span>
                        </button>
                        <button v-for="c in usedCategories" :key="c.id" type="button" :aria-pressed="activeSlug === c.slug"
                            class="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold border transition shadow-sm"
                            :class="activeSlug === c.slug ? colorOf(c).active : 'bg-white border-slate-200 text-slate-600 shadow-transparent hover:border-slate-400'"
                            @click="setCategory(c.slug)">
                            <span v-if="activeSlug !== c.slug" class="w-2 h-2 rounded-full" :class="colorOf(c).dot"></span>
                            {{ pick(c.name, locale) }} <span class="text-xs font-semibold opacity-60">{{ countOf(c.id) }}</span>
                        </button>
                    </div>
                </div>
                <label class="relative md:w-72 flex-shrink-0">
                    <span class="sr-only">{{ t('blog.list.search') }}</span>
                    <Search class="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input v-model="search" type="search" :placeholder="t('blog.list.search')"
                        class="w-full rounded-full border border-slate-200 bg-white pl-10 pr-10 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00AEEF]/30 focus:border-[#00AEEF] [&::-webkit-search-cancel-button]:hidden" />
                    <button v-if="search" type="button" class="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        :aria-label="t('blog.list.clear')" @click="search = ''"><X class="w-4 h-4" /></button>
                </label>
            </div>
        </div>

        <section class="px-6 max-w-7xl mx-auto py-10 md:py-14 min-h-[40vh]">
            <!-- Loading -->
            <div v-if="loading" class="grid grid-cols-1 lg:grid-cols-5 gap-6 animate-pulse" aria-busy="true">
                <div class="lg:col-span-3 rounded-[2rem] bg-slate-100 min-h-[24rem] md:min-h-[30rem]"></div>
                <div class="lg:col-span-2 space-y-4">
                    <div v-for="n in 3" :key="n" class="flex gap-4 p-4 rounded-[1.5rem] border border-slate-100">
                        <div class="w-32 aspect-[4/3] rounded-2xl bg-slate-100"></div>
                        <div class="flex-1 space-y-3 py-2"><div class="h-3 w-20 rounded bg-slate-100"></div><div class="h-4 w-full rounded bg-slate-100"></div><div class="h-3 w-24 rounded bg-slate-100"></div></div>
                    </div>
                </div>
            </div>

            <!-- Error -->
            <div v-else-if="error" class="max-w-xl mx-auto bg-slate-50 border border-slate-100 rounded-[2rem] p-10 text-center">
                <span class="mx-auto mb-4 w-14 h-14 rounded-2xl bg-white text-slate-400 flex items-center justify-center shadow-sm"><WifiOff class="w-6 h-6" /></span>
                <p class="text-slate-600 mb-5">{{ t('blog.list.error') }}</p>
                <button type="button" @click="load"
                    class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white font-bold hover:bg-primary-light transition">
                    <RotateCw class="w-4 h-4" /> {{ t('career.list.retry') }}
                </button>
            </div>

            <!-- No posts at all -->
            <div v-else-if="!posts.length" class="max-w-xl mx-auto bg-slate-50 border border-slate-100 rounded-[2rem] md:rounded-[3rem] p-10 md:p-14 text-center">
                <span class="mx-auto mb-5 w-16 h-16 rounded-3xl bg-white text-[#00AEEF] flex items-center justify-center shadow-sm"><Newspaper class="w-7 h-7" /></span>
                <p class="text-slate-600 text-lg">{{ t('blog.list.empty') }}</p>
            </div>

            <!-- ===== Filtered or searched ===== -->
            <template v-else-if="filtering">
                <div class="flex flex-wrap items-center justify-between gap-3 mb-8">
                    <p class="text-slate-500 font-semibold" aria-live="polite">
                        <span class="text-2xl font-black text-slate-900 mr-1.5">{{ matches.length }}</span>{{ t('blog.list.results') }}
                    </p>
                    <button type="button" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold text-slate-600 bg-slate-50 hover:bg-slate-100 transition" @click="clearFilters">
                        <X class="w-4 h-4" /> {{ t('blog.list.clear') }}
                    </button>
                </div>
                <div v-if="!matches.length" class="max-w-xl mx-auto bg-slate-50 border border-slate-100 rounded-[2rem] p-10 md:p-14 text-center">
                    <span class="mx-auto mb-5 w-16 h-16 rounded-3xl bg-white text-slate-400 flex items-center justify-center shadow-sm"><SearchX class="w-7 h-7" /></span>
                    <p class="text-slate-600 text-lg">{{ search.trim() ? t('blog.list.no_results') : t('blog.list.empty_category') }}</p>
                </div>
                <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                    <BlogCard v-for="p in matches.slice(0, shown)" :key="p.id" :post="p" :category="categoryOf(p)" />
                </div>
                <MoreButton v-if="matches.length > shown" @click="shown += PAGE" />
            </template>

            <!-- ===== Front page of the blog ===== -->
            <template v-else>
                <!-- Featured + latest -->
                <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    <BlogCard :post="posts[0]" :category="categoryOf(posts[0])" variant="overlay" :class="latest.length ? 'lg:col-span-3' : 'lg:col-span-5'" />
                    <div v-if="latest.length" class="lg:col-span-2 flex flex-col">
                        <h2 class="flex items-center gap-3 text-sm font-black uppercase tracking-[0.2em] text-slate-400 mb-4">
                            {{ t('blog.list.latest') }}<span class="flex-1 h-px bg-slate-100"></span>
                        </h2>
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 flex-1 lg:grid-rows-3">
                            <BlogCard v-for="p in latest" :key="p.id" :post="p" :category="categoryOf(p)" variant="compact" />
                        </div>
                    </div>
                </div>

                <!-- The rest -->
                <section v-if="rest.length" class="mt-16 md:mt-20">
                    <h2 class="flex items-center gap-4 text-2xl md:text-3xl font-black text-slate-900 mb-8">
                        {{ t('blog.post.related') }}<span class="flex-1 h-px bg-slate-100"></span>
                    </h2>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                        <BlogCard v-for="p in rest.slice(0, shown)" :key="p.id" :post="p" :category="categoryOf(p)" />
                    </div>
                    <MoreButton v-if="rest.length > shown" @click="shown += PAGE" />
                </section>
            </template>
        </section>

        <!-- ============ Follow us ============ -->
        <section v-if="!loading" class="px-6 max-w-7xl mx-auto pb-16 md:pb-24">
            <div class="relative isolate overflow-hidden rounded-[2rem] md:rounded-[2.5rem] bg-gradient-to-br from-[#00AEEF] to-sky-600 px-6 py-10 sm:px-10 md:px-14 md:py-14 flex flex-col lg:flex-row lg:items-center gap-8 text-white">
                <div class="absolute inset-0 -z-10 opacity-20 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:20px_20px]" aria-hidden="true"></div>
                <div class="absolute -right-16 -bottom-24 -z-10 w-72 h-72 rounded-full bg-white/10" aria-hidden="true"></div>
                <span class="w-16 h-16 rounded-3xl bg-white/15 flex items-center justify-center flex-shrink-0"><BellRing class="w-8 h-8" /></span>
                <div class="flex-1">
                    <h2 class="text-2xl md:text-3xl font-black">{{ t('blog.cta.title') }}</h2>
                    <p class="mt-2 text-white/85 md:text-lg max-w-2xl">{{ t('blog.cta.text') }}</p>
                </div>
                <div class="flex flex-col sm:flex-row gap-3">
                    <a :href="facebook.url.value" target="_blank" rel="noopener noreferrer"
                        class="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-slate-900 font-bold shadow-btn hover:shadow-btn-hover hover:-translate-y-0.5 transition">
                        <FacebookIcon class="w-5 h-5 text-[#1877F2]" /> {{ t('blog.cta.button') }}
                    </a>
                    <router-link to="/contact"
                        class="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl border-2 border-white/40 font-bold hover:bg-white/10 transition">
                        {{ t('blog.cta.contact') }}
                    </router-link>
                </div>
            </div>
        </section>

        <Footer />
    </div>
</template>

<script setup>
import { computed, h, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { BellRing, ChevronDown, Newspaper, RotateCw, Search, SearchX, WifiOff, X } from 'lucide-vue-next'
import Footer from '@/components/common/Footer.vue'
import FacebookIcon from '@/components/common/FacebookIcon.vue'
import NotFound from '@/views/NotFound.vue'
import BlogCard from '@/components/blog/BlogCard.vue'
import PreviewBanner from '@/components/blog/PreviewBanner.vue'
import { colorOf, pick } from '@/components/blog/blog'
import { useFacebook } from '@/composables/useFacebook'
import { getBlog } from '@/services/blogApi'

const PAGE = 9
const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const facebook = useFacebook()

const posts = ref([])
const categories = ref([])
const loading = ref(true)
const error = ref(false)
const off = ref(false)
const enabled = ref(true)
const preview = ref(false)
const shown = ref(PAGE)
const search = ref('')

const categoryOf = (post) => categories.value.find((c) => c.id === post.categoryId) || null
const countOf = (id) => posts.value.filter((p) => p.categoryId === id).length
const usedCategories = computed(() => categories.value.filter((c) => countOf(c.id)))
const titleOf = (p) => pick(p.title, locale.value)

// ----- filters -----
const activeSlug = computed(() => (typeof route.query.category === 'string' ? route.query.category : ''))
const filtering = computed(() => !!activeSlug.value || !!search.value.trim())
const matches = computed(() => {
    const cat = categories.value.find((c) => c.slug === activeSlug.value)
    const q = search.value.trim().toLowerCase()
    return posts.value
        .filter((p) => !activeSlug.value || p.categoryId === cat?.id)
        .filter((p) => !q || [p.title[locale.value], p.title.en, p.excerpt[locale.value], p.excerpt.en, pick(categoryOf(p)?.name, locale.value)]
            .some((v) => v && v.toLowerCase().includes(q)))
})
function setCategory(slug) {
    router.replace({ query: slug ? { category: slug } : {} })
}
function clearFilters() {
    search.value = ''
    setCategory('')
}
watch([activeSlug, search], () => (shown.value = PAGE))

// ----- front page -----
const latest = computed(() => posts.value.slice(1, 4))
const rest = computed(() => posts.value.slice(4))
const heroStats = computed(() => [
    { value: posts.value.length, label: t('blog.hero.stories'), tone: 'text-slate-900' },
    { value: usedCategories.value.length, label: t('blog.hero.topics'), tone: 'text-[#00AEEF]' },
])

// "Show more" button (same look in both lists).
const MoreButton = (_, { attrs }) =>
    h('div', { class: 'mt-12 text-center' }, [
        h('button', {
            type: 'button',
            class: 'inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl border-2 border-slate-200 font-bold text-slate-700 hover:border-[#00AEEF] hover:text-[#00AEEF] transition',
            onClick: attrs.onClick,
        }, [t('blog.list.load_more'), h(ChevronDown, { class: 'w-4 h-4' })]),
    ])
MoreButton.inheritAttrs = false

async function load() {
    loading.value = true
    error.value = false
    try {
        const data = await getBlog()
        posts.value = data.posts
        categories.value = data.categories
        enabled.value = data.enabled
        preview.value = !!data.preview
    } catch (e) {
        if (e.status === 404) off.value = true
        else error.value = true
    } finally {
        loading.value = false
    }
}
onMounted(load)
</script>
