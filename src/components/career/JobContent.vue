<template>
    <!-- Text of a job in groups (see jobContent.js): icon and title, then nested points -->
    <div class="rich-text job-content text-[15px] text-slate-600" :style="{ '--accent': accent }">
        <div v-for="(g, i) in groups" :key="i" class="job-group">
            <h3 v-if="g.title">
                <span class="job-icon" aria-hidden="true"><component :is="g.icon" class="w-4 h-4" /></span>
                <span class="min-w-0">{{ g.title }}</span>
            </h3>
            <div v-if="g.html" class="job-body" :class="g.title && 'has-title'" v-html="g.html"></div>
        </div>
    </div>
</template>

<script setup>
defineProps({
    groups: { type: Array, required: true }, // [{ title, icon, html }], html already clean
    accent: { type: String, default: '#00aeef' },
})
</script>

<style scoped>
/* ----- Job text: groups with a title, then up to three levels of points ----- */
.job-content {
    --accent: #00aeef;
    line-height: 1.7;
}
/* A group: icon and title, then its points; a thin line between groups */
.job-group {
    margin: 0;
}
.job-group + .job-group {
    margin-top: 1.5rem;
    padding-top: 1.5rem;
    border-top: 1px solid #f1f5f9;
}
.job-group > h3 {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin: 0;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.45;
    color: #0f172a;
}
.job-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 2rem;
    height: 2rem;
    border-radius: 0.625rem;
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 12%, #fff);
}
.job-body.has-title {
    margin-top: 0.75rem;
}
@media (min-width: 640px) {
    .job-body.has-title {
        padding-left: 2.75rem; /* under the title, not the icon */
    }
}
.job-body > :deep(* + *) {
    margin-top: 0.75rem;
}
/* Level 1: small dot in the colour of the section */
.job-content :deep(ul),
.job-content :deep(ol) {
    margin: 0;
    padding: 0;
    list-style: none;
}
.job-body > :deep(* + ul),
.job-body > :deep(* + ol) {
    margin-top: 0.75rem;
}
.job-content :deep(li) {
    position: relative;
    margin: 0;
    padding-left: 1.375rem;
}
.job-content :deep(li + li) {
    margin-top: 0.625rem;
}
.job-content :deep(ul > li)::before {
    content: '';
    position: absolute;
    left: 0.125rem;
    top: calc(0.85em - 3px); /* middle of the first line */
    width: 6px;
    height: 6px;
    border-radius: 9999px;
    background: var(--accent);
}
/* Level 2: ring; level 3 and deeper: dash */
.job-content :deep(li > ul),
.job-content :deep(li > ol) {
    margin-top: 0.5rem;
}
.job-content :deep(li li + li) {
    margin-top: 0.375rem;
}
.job-content :deep(li ul > li)::before {
    background: #fff;
    border: 1.5px solid #94a3b8;
}
.job-content :deep(li li ul > li)::before {
    top: 0.85em;
    height: 1.5px;
    width: 8px;
    border: 0;
    border-radius: 0;
    background: #94a3b8;
}
.job-content :deep(.job-lead) {
    font-weight: 600;
    color: #1e293b;
}
/* Numbered lists keep their numbers */
.job-content :deep(ol) {
    list-style: decimal;
    padding-left: 1.375rem;
}
.job-content :deep(ol > li) {
    padding-left: 0.25rem;
}
.job-content :deep(ol > li)::marker {
    color: #475569;
    font-weight: 600;
}
</style>
