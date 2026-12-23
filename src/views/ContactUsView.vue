<template>
  <div class="bg-white text-slate-800 font-sans selection:bg-sky-100 selection:text-sky-900 overflow-x-hidden">
    <ContactHero />
    <ContactDetails />

    <section class="reveal px-6 py-12 md:py-20 max-w-7xl mx-auto">
      <!-- Form and map share one card, like the contact panel above -->
      <div class="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] rounded-3xl bg-white border border-slate-200/70 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.28)] overflow-hidden">
        <ContactForm />
        <div class="border-t lg:border-t-0 lg:border-l border-slate-100">
          <ContactMap />
        </div>
      </div>
    </section>

    <Footer />
  </div>
</template>

<script setup>
import Footer from '@/components/common/Footer.vue'
import ContactHero from '@/components/contact/ContactHero.vue'
import ContactDetails from '@/components/contact/ContactDetails.vue'
import ContactForm from '@/components/contact/ContactForm.vue'
import ContactMap from '@/components/contact/ContactMap.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'

useScrollReveal()
</script>
