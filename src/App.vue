<template>
  <div class="min-h-screen bg-white">
    
    <header v-if="!$route.meta.bare" class="fixed w-full top-0 z-50 bg-primary shadow-md">
      <Navbar />
    </header>

    <main>
      <router-view />
    </main>

    <Transition name="fade">
      <button
        v-show="showButton && !$route.meta.bare"
        @click="scrollToTop"
        :class="showDonate ? 'bottom-24 right-5 sm:bottom-28 sm:right-8' : $route.name === 'career-detail' ? 'bottom-24 right-5 lg:bottom-8 lg:right-8' : 'bottom-8 right-8'"
        class="fixed z-50 p-4 rounded-full bg-primary text-white shadow-lg hover:bg-opacity-90 transition-all duration-300 flex items-center justify-center"
        aria-label="Back to top"
      >
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          class="h-6 w-6" 
          fill="none" 
          viewBox="0 0 24 24" 
          stroke="currentColor"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7" />
        </svg>
      </button>
    </Transition>

    <FloatingDonate :show="showDonate" />

    <PwaPrompt v-if="!$route.meta.bare" />

  </div>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import Navbar from './components/common/Navbar.vue';
import FloatingDonate from './components/common/FloatingDonate.vue';
import { siteSettings } from './content';
import PwaPrompt from './components/common/PwaPrompt.vue';

const showButton = ref(false);
const route = useRoute();

// Floating Donate button: once the visitor scrolls, on every public page except the Donate page itself
// and job pages (their own "Apply now" bar sits at the bottom on phones).
const showDonate = computed(() => showButton.value && siteSettings.getInvolved && !route.meta.bare && !route.meta.admin && !['get-involved', 'career-detail'].includes(route.name));

const handleScroll = () => {
  showButton.value = window.scrollY > 300;
};

const scrollToTop = () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
};

onMounted(() => {
  window.addEventListener('scroll', handleScroll);
});

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);
});
</script>

<style scoped>
/* Main App Fade Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Splash Screen Fade Out Transition */
.splash-fade-leave-active {
  transition: all 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}
.splash-fade-leave-to {
  opacity: 0;
  transform: scale(1.05); /* Slight zoom-out effect on exit */
}

/* Custom CSS Keyframe Animations */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes pulseSlow {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.05); opacity: 0.9; }
}

.animate-fade-in {
  animation: fadeIn 0.8s ease-out forwards;
}
</style>