<template>
    <!-- Floating Donate button, bottom right, once the visitor scrolls (App.vue decides when). -->
    <Transition name="pop">
        <router-link v-if="show" to="/get-involved" class="fab group">
            <span class="halo" aria-hidden="true"></span>
            <span class="heart" aria-hidden="true"><Heart class="w-5 h-5" fill="currentColor" stroke-width="0" /></span>
            <span class="text">
                <span class="block text-[15px] font-black leading-tight">{{ t('common.navbar.donate_short') }}</span>
                <span class="hidden sm:block text-xs font-semibold text-white/85 leading-tight">{{ t('common.navbar.donate_tagline') }}</span>
            </span>
            <ArrowRight class="arrow w-4 h-4" aria-hidden="true" />
        </router-link>
    </Transition>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { ArrowRight, Heart } from 'lucide-vue-next'

defineProps({ show: { type: Boolean, default: false } })
const { t } = useI18n()
</script>

<style scoped>
.fab {
    position: fixed;
    right: 1rem;
    bottom: 1rem;
    z-index: 45;
    display: inline-flex;
    align-items: center;
    gap: 0.625rem;
    padding: 0.4rem 1.1rem 0.4rem 0.4rem;
    border-radius: 9999px;
    color: #fff;
    background: linear-gradient(135deg, #ffb35c 0%, #ff9933 45%, #ff7a1a 100%);
    box-shadow: 0 0 0 3px #fff, 0 18px 40px -12px rgb(194 65 12 / 0.7), 0 6px 14px -6px rgb(15 23 42 / 0.3);
    transition: transform 0.25s ease, box-shadow 0.25s ease;
}
@media (min-width: 640px) {
    .fab {
        right: 2rem;
        bottom: 2rem;
        padding: 0.45rem 1.25rem 0.45rem 0.45rem;
    }
}
.fab:hover {
    transform: translateY(-3px);
    box-shadow: 0 0 0 3px #fff, 0 24px 44px -12px rgb(194 65 12 / 0.8), 0 8px 18px -6px rgb(15 23 42 / 0.3);
}
.fab:active {
    transform: scale(0.97);
}
.fab:focus-visible {
    outline: 3px solid #0f172a;
    outline-offset: 4px;
}

.heart {
    position: relative;
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 9999px;
    background: #fff;
    color: #f97316;
    animation: beat 2.4s ease-in-out infinite;
}
.fab:hover .heart {
    animation-duration: 0.9s;
}

/* a ring that gently pulses out of the button */
.halo {
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    background: #ff9933;
    animation: halo 2.8s ease-out infinite;
}

.arrow {
    margin-left: -0.25rem;
    max-width: 0;
    opacity: 0;
    transition: all 0.25s ease;
}
.fab:hover .arrow,
.fab:focus-visible .arrow {
    margin-left: 0;
    max-width: 1rem;
    opacity: 1;
}

.pop-enter-active,
.pop-leave-active {
    transition: opacity 0.3s ease, transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.pop-enter-from,
.pop-leave-to {
    opacity: 0;
    transform: translateY(16px) scale(0.9);
}

@keyframes beat {
    0%, 40%, 100% { transform: scale(1); }
    10% { transform: scale(1.18); }
    20% { transform: scale(0.96); }
    30% { transform: scale(1.1); }
}
@keyframes halo {
    0% { transform: scale(1); opacity: 0.55; }
    70%, 100% { transform: scale(1.35, 1.6); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
    .heart, .halo { animation: none; }
    .halo { opacity: 0; }
    .fab, .fab:hover { transition: none; transform: none; }
}
</style>
