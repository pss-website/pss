<template>
    <NotFound v-if="off" />
    <div v-else class="bg-white text-slate-800 font-sans selection:bg-sky-100 selection:text-sky-900 overflow-x-clip">
        <PreviewBanner v-if="previewText" :text="previewText" />

        <!-- Reading progress -->
        <div v-if="post" class="fixed left-0 right-0 top-[68px] md:top-[72px] z-40 h-1 bg-transparent pointer-events-none" aria-hidden="true">
            <div class="h-full bg-gradient-to-r from-[#00AEEF] to-[#F6A240] origin-left" :style="{ transform: `scaleX(${progress})` }"></div>
        </div>

        <BlogArticle v-if="post && !loading" :post="post" :category="categoryOf(post)" :share-url="shareUrl" back-to="/blog" />

        <section v-else class="relative bg-gradient-to-b from-sky-50/80 to-white">
            <div class="relative px-6 pt-28 md:pt-32 pb-16 md:pb-24 max-w-7xl mx-auto min-h-[60vh]">
                <router-link to="/blog"
                    class="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-[#00AEEF] transition mb-8 md:mb-10">
                    <span class="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center"><ArrowLeft class="w-4 h-4" /></span>
                    {{ t('blog.post.back') }}
                </router-link>

                <div v-if="loading" class="space-y-5 animate-pulse" aria-busy="true">
                    <div class="h-6 w-40 rounded-full bg-slate-100"></div>
                    <div class="h-14 w-3/4 rounded-xl bg-slate-100"></div>
                    <div class="h-5 w-1/2 rounded bg-slate-100"></div>
                    <div class="h-80 w-full rounded-[2rem] bg-slate-100 !mt-10"></div>
                </div>

                <div v-else-if="notFound" class="max-w-2xl mx-auto bg-slate-50 border border-slate-100 rounded-[2rem] p-10 md:p-14 text-center">
                    <span class="mx-auto mb-5 w-16 h-16 rounded-3xl bg-white text-slate-400 flex items-center justify-center shadow-sm">
                        <SearchX class="w-7 h-7" />
                    </span>
                    <h1 class="text-2xl font-black text-slate-800 mb-2">{{ t('blog.post.not_found_title') }}</h1>
                    <p class="text-slate-600 mb-6">{{ t('blog.post.not_found_text') }}</p>
                    <router-link to="/blog"
                        class="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-primary text-white font-bold hover:bg-primary-light transition">
                        {{ t('blog.post.back') }} <ArrowRight class="w-4 h-4" />
                    </router-link>
                </div>

                <div v-else-if="error" class="max-w-2xl mx-auto bg-slate-50 border border-slate-100 rounded-[2rem] p-10 text-center">
                    <p class="text-slate-600 mb-5">{{ t('blog.list.error') }}</p>
                    <button type="button" @click="load"
                        class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white font-bold hover:bg-primary-light transition">
                        <RotateCw class="w-4 h-4" /> {{ t('career.list.retry') }}
                    </button>
                </div>

            </div>
        </section>

        <!-- Related posts -->
        <section v-if="post && related.length" class="relative isolate overflow-hidden bg-gradient-to-b from-slate-50 to-sky-50/60 border-t border-slate-100" aria-labelledby="more-stories">
            <div class="absolute inset-0 -z-10 opacity-50 [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,transparent,black_30%,black_70%,transparent)]" aria-hidden="true"></div>
            <div class="absolute -right-32 top-10 -z-10 w-96 h-96 rounded-full bg-sky-100/70 blur-3xl" aria-hidden="true"></div>
            <div class="max-w-7xl mx-auto py-14 md:py-20">
                <div class="px-6 flex flex-wrap items-end justify-between gap-4 mb-8 md:mb-10">
                    <div>
                        <p class="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-[#00AEEF] mb-2">
                            <span class="w-6 h-0.5 rounded-full bg-[#00AEEF]"></span>{{ t('blog.post.keep_reading') }}
                        </p>
                        <h2 id="more-stories" class="text-3xl md:text-4xl font-black text-slate-900">{{ t('blog.post.related') }}</h2>
                    </div>
                    <div class="flex items-center gap-2">
                        <template v-if="canScroll.any">
                            <button type="button" class="w-11 h-11 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition disabled:opacity-30 disabled:pointer-events-none"
                                :disabled="!canScroll.back" :aria-label="t('blog.post.prev')" @click="slide(-1)"><ArrowLeft class="w-5 h-5" /></button>
                            <button type="button" class="w-11 h-11 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition disabled:opacity-30 disabled:pointer-events-none"
                                :disabled="!canScroll.next" :aria-label="t('blog.post.next')" @click="slide(1)"><ArrowRight class="w-5 h-5" /></button>
                        </template>
                        <router-link to="/blog" class="ml-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 text-white text-sm font-bold hover:bg-[#00AEEF] transition">
                            {{ t('blog.post.back') }} <ArrowUpRight class="w-4 h-4" />
                        </router-link>
                    </div>
                </div>
                <!-- Swipeable row; on large screens three cards fit -->
                <div ref="track" class="flex gap-6 md:gap-8 overflow-x-auto snap-x snap-mandatory scroll-smooth px-6 pb-4 [scroll-padding-inline:1.5rem] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    @scroll.passive="updateScroll">
                    <BlogCard v-for="p in related" :key="p.id" :post="p" :category="categoryOf(p)" variant="story"
                        class="snap-start flex-shrink-0 w-[82%] sm:w-[calc(50%-1rem)] lg:w-[calc((100%-4rem)/3)]" />
                </div>
            </div>
        </section>

        <Footer />
    </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowLeft, ArrowRight, ArrowUpRight, RotateCw, SearchX } from 'lucide-vue-next'
import Footer from '@/components/common/Footer.vue'
import NotFound from '@/views/NotFound.vue'
import BlogArticle from '@/components/blog/BlogArticle.vue'
import BlogCard from '@/components/blog/BlogCard.vue'
import PreviewBanner from '@/components/blog/PreviewBanner.vue'
import { todayYmd } from '@/components/blog/blog'
import { getPost } from '@/services/blogApi'
import { shareUrlOf } from '@/services/shareUrl'

const { t, locale } = useI18n()
const route = useRoute()

const post = ref(null)
const related = ref([])
const categories = ref([])
const preview = ref(false)
const enabled = ref(true)
const loading = ref(true)
const error = ref(false)
const notFound = ref(false)
const off = ref(false)

const categoryOf = (p) => categories.value.find((c) => c.id === p.categoryId) || null
const shareUrl = computed(() => (post.value ? shareUrlOf(locale.value) : ''))

// What the admin sees that visitors don't.
const previewText = computed(() => {
    if (!preview.value || !post.value) return ''
    const p = post.value
    if (p.status !== 'published') return 'This post is a draft: visitors can\'t see it.'
    if (p.publishedAt > todayYmd()) return 'This post is scheduled: visitors will see it from its publish date.'
    if (!enabled.value) return 'News & Events are switched off: only you can see this page.'
    return ''
})

async function load() {
    loading.value = true
    error.value = false
    notFound.value = false
    try {
        const data = await getPost(route.params.slug)
        post.value = data.post
        related.value = data.related
        categories.value = data.categories
        preview.value = !!data.preview
        enabled.value = data.enabled !== false
    } catch (e) {
        post.value = null
        if (e.status === 404 && e.data?.enabled === false) off.value = true
        else if (e.status === 404) notFound.value = true
        else error.value = true
    } finally {
        loading.value = false
    }
}
// More stories carousel: arrows scroll one card; they are hidden when everything fits.
const track = ref(null)
const canScroll = reactive({ any: false, back: false, next: false })
function updateScroll() {
    const el = track.value
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    canScroll.any = max > 4
    canScroll.back = el.scrollLeft > 4
    canScroll.next = el.scrollLeft < max - 4
}
function slide(step) {
    const el = track.value
    const card = el?.firstElementChild
    if (card) el.scrollBy({ left: step * (card.getBoundingClientRect().width + 24), behavior: 'smooth' })
}
watch(related, () => nextTick(updateScroll))
onMounted(() => window.addEventListener('resize', updateScroll))
onBeforeUnmount(() => window.removeEventListener('resize', updateScroll))

// How far the reader is (0 to 1), for the bar under the menu.
const progress = ref(0)
function onScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight
    progress.value = max > 0 ? Math.min(1, window.scrollY / max) : 0
}
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))

watch(() => route.params.slug, (slug) => slug && load(), { immediate: true })
</script>
