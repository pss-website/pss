<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useList } from '@/content/lists';
const { t } = useI18n();

// Partner logos are edited in the admin (Website content > Team & partners).
const allLogos = useList('partners');

// Split logos evenly across 3 rows
const rows = computed(() => {
  const logos = allLogos.value;
  const size = Math.ceil(logos.length / 3);
  return [
    logos.slice(0, size),
    logos.slice(size, size * 2),
    logos.slice(size * 2),
  ].filter((row) => row.length);
});
</script>

<template>
  <section class="py-16 px-4 bg-white overflow-hidden">
    <div class="max-w-7xl mx-auto">

      <div class="text-center mb-12">
        <h2 class="text-3xl font-extrabold text-gray-900 sm:text-4xl">
          {{ t('home.partner.title') }}
        </h2>
        <p class="mt-3 text-lg text-gray-500">
          {{ t('home.partner.subtitle') }}
        </p>
      </div>

      <!-- Three marquee rows, alternating direction -->
      <div class="flex flex-col gap-6">
        <div
          v-for="(row, rowIndex) in rows"
          :key="rowIndex"
          class="marquee-wrapper"
        >
          <div
            class="marquee-track"
            :class="rowIndex % 2 === 0 ? 'animate-scroll-left' : 'animate-scroll-right'"
          >
            <!-- Duplicate logos for seamless loop -->
            <template v-for="pass in 2" :key="pass">
              <div
                v-for="logo in row"
                :key="`${pass}-${logo.id}`"
                class="logo-card"
              >
                <a v-if="logo.url" :href="logo.url" target="_blank" rel="noopener noreferrer"
                  class="flex items-center justify-center w-full h-full" :title="logo.name">
                  <img :src="logo.src" :alt="logo.name || 'Partner logo'" class="max-h-full max-w-full object-contain" />
                </a>
                <img v-else :src="logo.src" :alt="logo.name || 'Partner logo'" :title="logo.name || undefined"
                  class="max-h-full max-w-full object-contain" />
              </div>
            </template>
          </div>
        </div>
      </div>

    </div>
  </section>
</template>

<style scoped>
.marquee-wrapper {
  overflow: hidden;
  /* Fade edges for a polished look */
  -webkit-mask-image: linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%);
  mask-image: linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%);
}

.marquee-track {
  display: flex;
  gap: 1.25rem;
  width: max-content;
  will-change: transform;
}

.logo-card {
  flex-shrink: 0;
  width: 220px;      /* was 160px */
  height: 140px;     /* was 100px */
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;   /* was 1rem */
  background: #fff;
  border: 1px solid #f3f4f6;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  transition: box-shadow 0.3s ease, transform 0.3s ease;
}

.logo-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

/* Scroll left (→ direction): row 1 & 3 */
@keyframes scroll-left {
  0%   { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

/* Scroll right (← direction): row 2 */
@keyframes scroll-right {
  0%   { transform: translateX(-50%); }
  100% { transform: translateX(0); }
}

.animate-scroll-left {
  animation: scroll-left 50s linear infinite;
}

.animate-scroll-right {
  animation: scroll-right 50s linear infinite;
}

/* Pause on hover for better UX */
.marquee-wrapper:hover .marquee-track {
  animation-play-state: paused;
}
</style>