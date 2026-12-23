<template>
    <!-- Featured: photo with the text over it -->
    <article v-if="variant === 'overlay'"
        class="group relative isolate flex flex-col justify-end overflow-hidden rounded-[2rem] bg-slate-900 min-h-[24rem] md:min-h-[30rem] h-full shadow-xl shadow-slate-200/70">
        <img v-if="post.cover" :src="imageUrl(post.cover)" alt=""
            class="absolute inset-0 -z-10 w-full h-full object-cover group-hover:scale-105 transition duration-700" />
        <div v-else class="absolute inset-0 -z-10 bg-gradient-to-br from-[#00AEEF] to-sky-700"></div>
        <div class="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent"></div>

        <div class="p-6 sm:p-8 md:p-10 text-white">
            <div class="flex flex-wrap items-center gap-2 mb-4">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F6A240] text-white text-xs font-black">
                    <component :is="post.pinned ? Pin : Star" class="w-3.5 h-3.5" /> {{ t(post.pinned ? 'blog.list.pinned' : 'blog.list.featured') }}
                </span>
                <span v-if="category" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-xs font-bold">
                    <span class="w-1.5 h-1.5 rounded-full" :class="colorOf(category).dot"></span>{{ pick(category.name, locale) }}
                </span>
            </div>
            <h3 class="text-2xl sm:text-3xl lg:text-4xl font-black leading-tight max-w-2xl">
                <router-link :to="`/blog/${post.slug}`" class="after:absolute after:inset-0 focus:outline-none">{{ title }}</router-link>
            </h3>
            <p class="hidden sm:block mt-3 text-white/80 leading-relaxed max-w-2xl line-clamp-2">{{ excerpt }}</p>
            <div class="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/75 font-semibold">
                <time v-if="post.publishedAt" :datetime="post.publishedAt" class="inline-flex items-center gap-1.5"><CalendarDays class="w-4 h-4" />{{ formatDay(post.publishedAt, locale) }}</time>
                <span v-if="minutes" class="inline-flex items-center gap-1.5"><Clock class="w-4 h-4" />{{ minutes }} {{ t('blog.list.min_read') }}</span>
                <span class="ml-auto inline-flex items-center justify-center w-11 h-11 rounded-full bg-white text-slate-900 group-hover:bg-[#00AEEF] group-hover:text-white transition">
                    <ArrowUpRight class="w-5 h-5 group-hover:rotate-45 transition" />
                </span>
            </div>
        </div>
    </article>

    <!-- Story: clean editorial card (carousel of related posts) -->
    <article v-else-if="variant === 'story'" class="group relative flex flex-col">
        <div class="relative aspect-[16/10] overflow-hidden rounded-[1.5rem] bg-slate-100 shadow-sm group-hover:shadow-xl group-hover:shadow-slate-300/50 transition duration-500">
            <img v-if="post.cover" :src="imageUrl(post.cover)" alt="" loading="lazy"
                class="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.06] transition duration-700 ease-out" />
            <div v-else class="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-sky-50 to-orange-50">
                <Newspaper class="w-12 h-12 text-sky-200" />
            </div>
        </div>

        <div class="flex flex-col flex-1 pt-5 px-1">
            <p class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-bold">
                <span v-if="category" class="inline-flex items-center gap-1.5 uppercase tracking-wider" :class="colorOf(category).text">
                    <span class="w-1.5 h-1.5 rounded-full" :class="colorOf(category).dot"></span>{{ pick(category.name, locale) }}
                </span>
                <span v-if="category && post.publishedAt" class="w-1 h-1 rounded-full bg-slate-300"></span>
                <time v-if="post.publishedAt" :datetime="post.publishedAt" class="text-slate-400">{{ formatDay(post.publishedAt, locale) }}</time>
            </p>
            <h3 class="mt-3 text-xl md:text-[1.35rem] font-black text-slate-900 leading-snug">
                <router-link :to="`/blog/${post.slug}`"
                    class="bg-[linear-gradient(currentColor,currentColor)] bg-no-repeat bg-[length:0%_2px] bg-[position:0_100%] group-hover:bg-[length:100%_2px] transition-[background-size] duration-500 after:absolute after:inset-0 focus:outline-none focus-visible:bg-[length:100%_2px]">{{ title }}</router-link>
            </h3>
            <p v-if="excerpt" class="mt-2.5 text-slate-600 leading-relaxed line-clamp-2">{{ excerpt }}</p>
            <span class="mt-auto pt-5 inline-flex items-center gap-3 text-sm font-bold text-slate-900 group-hover:text-[#00AEEF] transition">
                {{ t('blog.list.read_more') }}
                <span class="relative h-0.5 w-6 group-hover:w-12 bg-current rounded-full transition-all duration-500">
                    <ArrowRight class="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4" />
                </span>
            </span>
        </div>
    </article>

    <!-- Compact: small photo beside the text -->
    <article v-else-if="variant === 'compact'"
        class="group relative flex items-center gap-4 sm:gap-5 p-3 sm:p-4 rounded-[1.5rem] bg-white border border-slate-100 hover:border-sky-100 hover:shadow-lg hover:shadow-slate-200/60 transition h-full">
        <div class="relative w-28 sm:w-36 aspect-[4/3] flex-shrink-0 overflow-hidden rounded-2xl bg-slate-100">
            <img v-if="post.cover" :src="imageUrl(post.cover)" alt="" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
            <Newspaper v-else class="absolute inset-0 m-auto w-8 h-8 text-sky-200" />
        </div>
        <div class="min-w-0 flex-1">
            <span v-if="post.pinned" class="inline-flex items-center gap-1 mr-2 text-[11px] font-black uppercase tracking-wider text-[#F6A240]">
                <Pin class="w-3 h-3" />{{ t('blog.list.pinned') }}
            </span>
            <span v-if="category" class="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider" :class="colorOf(category).text">
                <span class="w-1.5 h-1.5 rounded-full" :class="colorOf(category).dot"></span>{{ pick(category.name, locale) }}
            </span>
            <h3 class="mt-1 font-black text-slate-900 leading-snug line-clamp-2 group-hover:text-[#00AEEF] transition">
                <router-link :to="`/blog/${post.slug}`" class="after:absolute after:inset-0 focus:outline-none">{{ title }}</router-link>
            </h3>
            <p class="mt-1.5 text-xs font-semibold text-slate-400">
                <time v-if="post.publishedAt" :datetime="post.publishedAt">{{ formatDay(post.publishedAt, locale) }}</time>
                <template v-if="minutes"> · {{ minutes }} {{ t('blog.list.min_read') }}</template>
            </p>
        </div>
    </article>

    <!-- Standard card -->
    <article v-else
        class="group relative flex flex-col h-full bg-white rounded-[1.75rem] border border-slate-100 overflow-hidden hover:border-sky-100 hover:shadow-xl hover:shadow-slate-200/60 hover:-translate-y-1 transition duration-300">
        <div class="relative aspect-[16/10] overflow-hidden bg-slate-100">
            <img v-if="post.cover" :src="imageUrl(post.cover)" alt="" loading="lazy"
                class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500" />
            <div v-else class="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-sky-50 to-orange-50">
                <Newspaper class="w-12 h-12 text-sky-200" />
            </div>
            <span v-if="category"
                class="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur text-slate-800 text-xs font-bold shadow-sm">
                <span class="w-1.5 h-1.5 rounded-full" :class="colorOf(category).dot"></span>{{ pick(category.name, locale) }}
            </span>
            <span v-if="post.pinned"
                class="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00AEEF] text-white text-xs font-black shadow">
                <Pin class="w-3.5 h-3.5" /> {{ t('blog.list.pinned') }}
            </span>
        </div>

        <div class="flex flex-col flex-1 p-6">
            <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-400 mb-3">
                <time v-if="post.publishedAt" :datetime="post.publishedAt">{{ formatDay(post.publishedAt, locale) }}</time>
                <span v-if="minutes" class="inline-flex items-center gap-1"><Clock class="w-3.5 h-3.5" /> {{ minutes }} {{ t('blog.list.min_read') }}</span>
            </p>
            <h3 class="text-lg md:text-xl font-black text-slate-900 leading-snug group-hover:text-[#00AEEF] transition">
                <router-link :to="`/blog/${post.slug}`" class="after:absolute after:inset-0 focus:outline-none">{{ title }}</router-link>
            </h3>
            <p class="mt-2.5 text-slate-600 leading-relaxed line-clamp-3">{{ excerpt }}</p>
            <div class="mt-auto pt-5">
                <span class="flex items-center justify-between pt-4 border-t border-slate-100 text-sm font-bold text-slate-700 group-hover:text-[#00AEEF] transition">
                    {{ t('blog.list.read_more') }}
                    <span class="w-9 h-9 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-[#00AEEF] group-hover:text-white transition">
                        <ArrowRight class="w-4 h-4 group-hover:translate-x-0.5 transition" />
                    </span>
                </span>
            </div>
        </div>
    </article>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowRight, ArrowUpRight, CalendarDays, Clock, Newspaper, Pin, Star } from 'lucide-vue-next'
import { formatDay } from '@/components/career/dates'
import { imageUrl } from '@/services/blogApi'
import { colorOf, pick } from './blog'

const props = defineProps({
    post: { type: Object, required: true },
    category: { type: Object, default: null },
    variant: { type: String, default: 'card' }, // card | overlay | compact | story
})
const { t, locale } = useI18n()

// Each post is shown in the site language when that translation is written, otherwise in English.
const lang = computed(() => (props.post.title?.[locale.value] ? locale.value : 'en'))
const title = computed(() => pick(props.post.title, lang.value))
const excerpt = computed(() => props.post.excerpt?.[lang.value] || props.post.excerpt?.en || '')
const minutes = computed(() => props.post.minutes?.[lang.value] || props.post.minutes?.en || 0)
</script>
