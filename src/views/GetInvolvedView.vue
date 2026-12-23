<template>
  <!-- Switched off in the admin: everyone sees "page not found", the admin too. The admin's
       "Preview page" button opens it with ?preview=1 to check it before switching it on. -->
  <NotFound v-if="!siteSettings.getInvolved && !previewing" />
  <div v-else class="bg-white text-slate-800 font-sans selection:bg-sky-100 selection:text-sky-900 overflow-x-hidden">
    <GetInvolvedHero />
    <GetInvolvedQRCode />
    <GetInvolvedPathSection />
    <Footer />
    <PreviewBanner v-if="!siteSettings.getInvolved" text="Get Involved is switched off: only you can see this page."
      admin-route="admin-content" admin-label="Website content" />
  </div>
</template>

<script setup>
import Footer from '@/components/common/Footer.vue'
import GetInvolvedHero from '@/components/get-involved/GetInvolvedHero.vue'
import GetInvolvedQRCode from '@/components/get-involved/GetInvolvedQRCode.vue'
import GetInvolvedPathSection from '@/components/get-involved/GetInvolvedPathSection.vue'
import PreviewBanner from '@/components/blog/PreviewBanner.vue'
import NotFound from './NotFound.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'
import { siteSettings } from '@/content'
import { adminToken } from '@/services/adminAuth'
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const previewing = computed(() => !!adminToken.value && route.query.preview === '1')

useScrollReveal()
</script>
