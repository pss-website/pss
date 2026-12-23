<template>
    <!-- Shown only to the signed-in admin while the blog (or events) is switched off (admin text: English only). -->
    <div class="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-xl rounded-2xl bg-slate-900/95 text-white shadow-2xl px-5 py-3 flex items-center gap-3 text-sm" role="status">
        <EyeOff class="w-5 h-5 text-amber-300 flex-shrink-0" />
        <p class="flex-1"><strong>Preview.</strong> {{ text }}</p>
        <router-link v-if="adminBase" :to="{ name: adminRoute }" class="font-bold text-amber-300 hover:underline whitespace-nowrap">{{ adminLabel }}</router-link>
    </div>
</template>

<script setup>
import { EyeOff } from 'lucide-vue-next'
import { adminBase } from '@/services/adminPath'

defineProps({
    text: { type: String, default: 'News & Events are switched off: only you can see this page.' },
    adminRoute: { type: String, default: 'admin-blog' },
    adminLabel: { type: String, default: 'News & Events admin' },
})
</script>
