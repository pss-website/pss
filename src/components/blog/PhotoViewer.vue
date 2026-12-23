<template>
    <Teleport to="body">
        <Transition enter-from-class="opacity-0" leave-to-class="opacity-0" enter-active-class="transition duration-200" leave-active-class="transition duration-200">
            <div v-if="index !== null" ref="root" class="fixed inset-0 z-[300] bg-slate-950/95 backdrop-blur-sm flex flex-col text-white select-none"
                role="dialog" aria-modal="true" :aria-label="t('blog.post.photos')" tabindex="-1"
                @keydown.esc.prevent="close" @keydown.left.prevent="go(-1)" @keydown.right.prevent="go(1)">
                <!-- Top bar -->
                <div class="flex items-center justify-between px-4 sm:px-6 py-3">
                    <p class="text-sm font-bold text-white/70 tabular-nums" aria-live="polite">{{ index + 1 }} / {{ photos.length }}</p>
                    <button ref="closeBtn" type="button" class="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
                        :aria-label="t('blog.post.close')" @click="close"><X class="w-5 h-5" /></button>
                </div>

                <!-- Photo -->
                <div class="relative flex-1 min-h-0 flex items-center justify-center px-2 sm:px-16"
                    @touchstart.passive="onTouchStart" @touchend="onTouchEnd" @click.self="close">
                    <Transition :name="direction > 0 ? 'pv-next' : 'pv-prev'" mode="out-in">
                        <img :key="photos[index]" :src="photos[index]" alt="" class="max-w-full max-h-full object-contain rounded-xl shadow-2xl" draggable="false" />
                    </Transition>
                    <template v-if="photos.length > 1">
                        <button type="button" class="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/25 items-center justify-center transition"
                            :aria-label="t('blog.post.prev')" @click="go(-1)"><ChevronLeft class="w-6 h-6" /></button>
                        <button type="button" class="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/25 items-center justify-center transition"
                            :aria-label="t('blog.post.next')" @click="go(1)"><ChevronRight class="w-6 h-6" /></button>
                    </template>
                </div>

                <!-- Thumbnails -->
                <div v-if="photos.length > 1" ref="strip" class="flex gap-2 overflow-x-auto px-4 sm:px-6 py-4 [&>*:first-child]:ml-auto [&>*:last-child]:mr-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <button v-for="(src, i) in photos" :key="src" type="button" :data-i="i"
                        class="flex-shrink-0 w-16 h-12 sm:w-20 sm:h-14 rounded-lg overflow-hidden transition"
                        :class="i === index ? 'ring-2 ring-[#00AEEF] opacity-100' : 'opacity-40 hover:opacity-80'"
                        :aria-label="`${t('blog.post.photos')} ${i + 1}`" :aria-current="i === index" @click="show(i)">
                        <img :src="src" alt="" loading="lazy" class="w-full h-full object-cover" />
                    </button>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronLeft, ChevronRight, X } from 'lucide-vue-next'

const props = defineProps({
    photos: { type: Array, default: () => [] }, // image addresses
})
const { t } = useI18n()

const index = ref(null)
const direction = ref(1)
const root = ref(null)
const closeBtn = ref(null)
const strip = ref(null)
let opener = null

function open(i = 0) {
    opener = document.activeElement
    direction.value = 1
    index.value = Math.max(0, Math.min(i, props.photos.length - 1))
}
function close() {
    index.value = null
}
function show(i) {
    direction.value = i >= index.value ? 1 : -1
    index.value = i
}
function go(step) {
    if (props.photos.length < 2) return
    direction.value = step
    index.value = (index.value + step + props.photos.length) % props.photos.length
}
defineExpose({ open })

// Swipe left / right on phones.
let startX = 0
const onTouchStart = (e) => { startX = e.touches[0].clientX }
function onTouchEnd(e) {
    const dx = e.changedTouches[0].clientX - startX
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
}

watch(index, async (i, before) => {
    document.body.style.overflow = i === null ? '' : 'hidden'
    if (i === null) {
        opener?.focus?.()
        return
    }
    await nextTick()
    if (before === null) closeBtn.value?.focus()
    strip.value?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
})
</script>

<style scoped>
.pv-next-enter-active, .pv-next-leave-active, .pv-prev-enter-active, .pv-prev-leave-active { transition: opacity 0.18s ease, transform 0.18s ease; }
.pv-next-enter-from, .pv-prev-leave-to { opacity: 0; transform: translateX(24px); }
.pv-next-leave-to, .pv-prev-enter-from { opacity: 0; transform: translateX(-24px); }
@media (prefers-reduced-motion: reduce) {
    .pv-next-enter-active, .pv-next-leave-active, .pv-prev-enter-active, .pv-prev-leave-active { transition: none; }
}
</style>
