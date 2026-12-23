<template>
    <!-- The Donate button in the top bar. "full": desktop menu. "compact": phones and tablets
         (a heart only on small phones, with the word from 640px). -->
    <router-link to="/get-involved" class="donate group" :class="[variant, active && 'is-active']"
        :aria-label="variant === 'compact' ? t('common.navbar.donate') : undefined" @click="$emit('navigate')">
        <span class="shine" aria-hidden="true"></span>
        <span class="heart" aria-hidden="true"><Heart class="w-4 h-4" fill="currentColor" stroke-width="0" /></span>
        <span class="label" :class="variant === 'compact' && 'hidden sm:inline'">
            {{ variant === 'compact' ? t('common.navbar.donate_short') : t('common.navbar.donate') }}
        </span>
    </router-link>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { Heart } from 'lucide-vue-next'

defineProps({ variant: { type: String, default: 'full' } }) // 'full' | 'compact'
defineEmits(['navigate'])

const { t } = useI18n()
const route = useRoute()
const active = computed(() => route.name === 'get-involved')
</script>

<style scoped>
.donate {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    flex-shrink: 0;
    white-space: nowrap;
    border-radius: 9999px;
    color: #fff;
    font-weight: 800;
    background: linear-gradient(135deg, #ffb35c 0%, #ff9933 45%, #ff7a1a 100%);
    box-shadow: 0 0 0 2px rgb(255 255 255 / 0.35), 0 10px 24px -8px rgb(194 65 12 / 0.75);
    transition: transform 0.25s ease, box-shadow 0.25s ease, filter 0.25s ease;
}
.donate:hover {
    transform: translateY(-2px);
    filter: saturate(1.1);
    box-shadow: 0 0 0 3px rgb(255 255 255 / 0.55), 0 16px 30px -10px rgb(194 65 12 / 0.85);
}
.donate:active {
    transform: translateY(0) scale(0.97);
}
.donate:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
}
.donate.is-active {
    box-shadow: 0 0 0 3px #fff, 0 10px 24px -8px rgb(194 65 12 / 0.75);
}

.full {
    padding: 0.375rem 1.1rem 0.375rem 0.375rem;
    font-size: 0.875rem;
}
.compact {
    padding: 0.3rem;
    font-size: 0.875rem;
}
@media (min-width: 640px) {
    .compact {
        padding: 0.3rem 0.95rem 0.3rem 0.3rem;
    }
}

.heart {
    display: grid;
    place-items: center;
    width: 1.875rem;
    height: 1.875rem;
    border-radius: 9999px;
    background: #fff;
    color: #f97316;
    box-shadow: 0 2px 6px rgb(0 0 0 / 0.12);
    animation: beat 2.4s ease-in-out infinite;
}
.compact .heart {
    width: 2.1rem;
    height: 2.1rem;
}
.donate:hover .heart {
    animation-duration: 0.9s;
}

/* a soft light that crosses the button every few seconds */
.shine {
    position: absolute;
    inset: 0;
    z-index: -1;
    background: linear-gradient(110deg, transparent 30%, rgb(255 255 255 / 0.55) 50%, transparent 70%);
    transform: translateX(-120%);
    animation: shine 5s ease-in-out infinite 1.5s;
}

@keyframes beat {
    0%, 40%, 100% { transform: scale(1); }
    10% { transform: scale(1.18); }
    20% { transform: scale(0.96); }
    30% { transform: scale(1.1); }
}
@keyframes shine {
    0%, 70% { transform: translateX(-120%); }
    100% { transform: translateX(120%); }
}
@media (prefers-reduced-motion: reduce) {
    .heart, .shine { animation: none; }
    .donate, .donate:hover { transition: none; transform: none; }
}
</style>
