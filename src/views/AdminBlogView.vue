<template>
    <div :class="embedded ? 'text-slate-800' : 'bg-slate-50 min-h-screen text-slate-800 font-sans pt-28 pb-16 px-4 md:px-8'">
        <div class="max-w-7xl mx-auto">

            <AdminLogin v-if="!token" title="Blog Admin" :notice="loginNotice" />

            <template v-else>
                <!-- ============ Header ============ -->
                <div v-if="!embedded" class="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <h1 class="text-2xl md:text-3xl font-black text-slate-900">Blog</h1>
                    <div class="flex flex-wrap gap-2">
                        <router-link :to="{ name: 'admin-content' }" :class="ghostBtn">Website content</router-link>
                        <router-link :to="{ name: 'admin-career' }" :class="ghostBtn">Careers</router-link>
                        <router-link :to="{ name: 'admin-events' }" :class="ghostBtn">Events</router-link>
                        <button type="button" :class="ghostBtn" @click="securityOpen = true">Security</button>
                        <button type="button" :class="ghostBtn" @click="logout">Sign out</button>
                    </div>
                </div>

                <SecurityDialog v-if="!embedded" :open="securityOpen" @close="securityOpen = false" @session-expired="onSecuritySessionExpired" />

                <p v-if="notice" class="mb-4 rounded-xl px-4 py-3 text-sm" role="status"
                    :class="notice.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'">
                    {{ notice.text }}
                </p>

                <!-- ============ On / off ============ -->
                <section v-if="!embedded" class="mb-6 rounded-[1.75rem] border p-5 md:p-6 flex flex-col md:flex-row md:items-center gap-5 transition"
                    :class="enabled ? 'bg-green-50/70 border-green-100' : 'bg-white border-slate-100'">
                    <span class="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
                        :class="enabled ? 'bg-green-500 text-white' : 'bg-slate-100 text-slate-500'">
                        <component :is="enabled ? Eye : EyeOff" class="w-6 h-6" />
                    </span>
                    <div class="flex-1 min-w-0">
                        <h2 class="text-lg font-black text-slate-900">
                            {{ enabled ? 'The blog is on' : 'The blog is off' }}
                        </h2>
                        <p class="text-sm text-slate-600 mt-0.5">
                            <template v-if="enabled">Visitors see "Blog" in the menu and footer, and can read published posts at /blog.</template>
                            <template v-else>Hidden from visitors: no menu link, and /blog shows "page not found". You can still write posts and preview them.</template>
                        </p>
                    </div>
                    <div class="flex flex-wrap items-center gap-3">
                        <router-link to="/blog" :class="[ghostBtn, 'inline-flex items-center gap-2']">
                            <ExternalLink class="w-4 h-4" /> {{ enabled ? 'View blog' : 'Preview blog' }}
                        </router-link>
                        <button type="button" role="switch" :aria-checked="enabled" :disabled="switching"
                            class="inline-flex items-center gap-3 pl-2 pr-4 py-2 rounded-2xl font-bold text-sm border transition disabled:opacity-60"
                            :class="enabled ? 'bg-green-600 border-green-600 text-white hover:bg-green-700' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'"
                            @click="toggleBlog">
                            <span class="relative w-11 h-6 rounded-full transition" :class="enabled ? 'bg-white/30' : 'bg-slate-200'">
                                <span class="absolute top-0.5 w-5 h-5 rounded-full shadow transition-all"
                                    :class="enabled ? 'left-[1.375rem] bg-white' : 'left-0.5 bg-white'"></span>
                            </span>
                            {{ switching ? 'Saving...' : enabled ? 'On' : 'Off' }}
                        </button>
                    </div>
                </section>

                <!-- ============ Summary ============ -->
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div v-for="s in stats" :key="s.label" class="bg-white rounded-[1.5rem] border border-slate-100 p-5 flex items-center gap-4">
                        <span class="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0" :class="s.tone">
                            <component :is="s.icon" class="w-5 h-5" />
                        </span>
                        <div class="min-w-0">
                            <p class="text-2xl font-black text-slate-900 leading-tight">{{ s.value }}</p>
                            <p class="text-xs font-bold text-slate-500 truncate">{{ s.label }}</p>
                        </div>
                    </div>
                </div>

                <!-- ============ Posts ============ -->
                <section class="space-y-4">
                    <header class="bg-white rounded-[1.5rem] border border-slate-100 p-4 flex flex-wrap items-center gap-3">
                        <div class="inline-flex flex-wrap bg-slate-50 border border-slate-200 rounded-2xl p-1 gap-1" role="tablist" aria-label="Post status">
                            <button v-for="f in FILTERS" :key="f.id" type="button" role="tab" :aria-selected="statusFilter === f.id"
                                class="px-3.5 py-2 rounded-xl text-sm font-bold transition inline-flex items-center gap-2"
                                :class="statusFilter === f.id ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-white'"
                                @click="statusFilter = f.id">
                                {{ f.label }}
                                <span class="text-[11px] font-medium" :class="statusFilter === f.id ? 'text-white/80' : 'text-slate-400'">{{ countBy(f.id) }}</span>
                            </button>
                        </div>
                        <select v-model="categoryFilter" :class="[inputClass, '!w-auto min-w-[170px]']" aria-label="Category">
                            <option :value="0">All categories</option>
                            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name.en }}</option>
                        </select>
                        <div class="relative flex-1 min-w-[180px]">
                            <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input v-model="search" type="search" placeholder="Search posts..." aria-label="Search posts" :class="[inputClass, '!pl-10']" />
                        </div>
                        <button type="button" :class="[ghostBtn, 'inline-flex items-center gap-2']" @click="openCategories">
                            <Tags class="w-4 h-4" /> Categories
                        </button>
                        <button type="button" :class="[secondaryBtn, 'inline-flex items-center gap-2']" @click="startEdit()">
                            <Plus class="w-4 h-4" /> New post
                        </button>
                    </header>

                    <div v-if="loading" class="bg-white rounded-[1.5rem] border border-slate-100 p-12 text-center text-slate-400 text-sm">Loading...</div>

                    <div v-else-if="!visiblePosts.length" class="bg-white rounded-[1.5rem] border border-slate-100 p-12 text-center">
                        <span class="mx-auto w-14 h-14 rounded-2xl bg-sky-50 text-primary flex items-center justify-center mb-4">
                            <Newspaper class="w-6 h-6" />
                        </span>
                        <p class="font-bold text-slate-900">{{ posts.length ? 'No posts match.' : 'No posts yet' }}</p>
                        <p v-if="!posts.length" class="text-sm text-slate-500 mt-1">Write your first news story, event or workshop. Drafts stay hidden until you publish them.</p>
                        <button v-if="!posts.length" type="button" :class="[secondaryBtn, 'mt-5 inline-flex items-center gap-2']" @click="startEdit()">
                            <Plus class="w-4 h-4" /> New post
                        </button>
                    </div>

                    <article v-for="p in visiblePosts" :key="p.id"
                        class="bg-white rounded-[1.5rem] border shadow-sm hover:shadow-md transition p-4 flex flex-col sm:flex-row sm:items-center gap-4"
                        :class="p.pinned ? 'border-primary/30 ring-1 ring-primary/10' : 'border-slate-100'">
                        <button type="button" class="w-full sm:w-36 aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 flex-shrink-0 flex items-center justify-center"
                            :aria-label="`Edit ${p.title.en}`" @click="startEdit(p)">
                            <img v-if="p.cover" :src="imageUrl(p.cover)" alt="" class="w-full h-full object-cover" loading="lazy" />
                            <ImageIcon v-else class="w-6 h-6 text-slate-300" />
                        </button>
                        <div class="flex-1 min-w-0">
                            <div class="flex flex-wrap items-center gap-2 mb-1.5">
                                <span v-if="p.pinned" class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary text-white" title="Shown first on the Blog page">
                                    <Pin class="w-3 h-3" /> Pinned
                                </span>
                                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold" :class="STATUS[stateOf(p)].cls">{{ STATUS[stateOf(p)].label }}</span>
                                <span v-if="categoryOf(p)" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold" :class="colorOf(categoryOf(p)).chip">{{ categoryOf(p).name.en }}</span>
                            </div>
                            <button type="button" class="text-left text-lg font-black text-slate-900 hover:text-primary-dark transition line-clamp-2"
                                @click="startEdit(p)">{{ p.title.en }}</button>
                            <div class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                                <span class="inline-flex items-center gap-1.5"><CalendarDays class="w-3.5 h-3.5" />
                                    {{ p.publishedAt ? (stateOf(p) === 'scheduled' ? `Goes live ${shortDay(p.publishedAt)}` : shortDay(p.publishedAt)) : 'Not published' }}
                                </span>
                                <span class="inline-flex items-center gap-1" title="Languages written">
                                    <span v-for="l in LANGS" :key="l.id" class="px-1.5 py-0.5 rounded-md text-[10px] font-black"
                                        :class="p.title[l.id] ? 'bg-sky-50 text-primary-dark' : 'bg-slate-50 text-slate-300 line-through'">{{ l.short }}</span>
                                </span>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 sm:pl-2">
                            <router-link :to="`/blog/${p.slug}`" :target="isLive(p) ? '_blank' : undefined" :class="iconBtn"
                                :title="isLive(p) ? 'View on website' : 'Preview page'"><ExternalLink class="w-4 h-4" /></router-link>
                            <!-- More actions -->
                            <div class="relative" data-post-menu>
                                <button type="button" :class="[iconBtn, menuFor === p.id && '!bg-slate-100 !text-slate-900']" title="More actions"
                                    aria-haspopup="menu" :aria-expanded="menuFor === p.id" :aria-controls="`post-menu-${p.id}`"
                                    @click="toggleMenu(p.id, $event)"><MoreVertical class="w-4 h-4" /></button>
                                <Transition enter-from-class="opacity-0 scale-95" leave-to-class="opacity-0 scale-95" enter-active-class="transition duration-100" leave-active-class="transition duration-75">
                                    <div v-if="menuFor === p.id" :id="`post-menu-${p.id}`" role="menu" :aria-label="`Actions for ${p.title.en}`"
                                        class="absolute right-0 z-30 w-44 origin-top-right rounded-2xl bg-white border border-slate-100 shadow-xl shadow-slate-200/70 p-1.5"
                                        :class="menuUp ? 'bottom-full mb-2' : 'top-full mt-2'" @keydown="onMenuKey">
                                        <button type="button" role="menuitem" class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                                            @click="closeMenu(); startEdit(p)"><Pencil class="w-4 h-4 text-slate-400" /> Edit</button>
                                        <button type="button" role="menuitem" class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                                            @click="closeMenu(); togglePin(p)">
                                            <component :is="p.pinned ? PinOff : Pin" class="w-4 h-4 text-slate-400" /> {{ p.pinned ? 'Unpin' : 'Pin to top' }}
                                        </button>
                                        <div class="my-1 h-px bg-slate-100"></div>
                                        <button type="button" role="menuitem" class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 focus:bg-red-50 focus:outline-none"
                                            @click="closeMenu(); removePost(p)"><Trash2 class="w-4 h-4" /> Delete</button>
                                    </div>
                                </Transition>
                            </div>
                        </div>
                    </article>
                </section>
            </template>
        </div>

        <!-- ============ Post editor (large window) ============ -->
        <Transition enter-from-class="opacity-0 scale-[0.98]" leave-to-class="opacity-0 scale-[0.98]" enter-active-class="transition duration-200" leave-active-class="transition duration-150">
            <div v-if="editing" class="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex sm:p-4 lg:p-6" @mousedown.self="cancelEdit()">
                <form class="w-full max-w-[1500px] mx-auto bg-white sm:rounded-[1.75rem] shadow-2xl flex flex-col overflow-hidden" role="dialog" aria-modal="true"
                    :aria-label="editing.id ? 'Edit post' : 'New post'" novalidate @submit.prevent="savePost">
                    <!-- Top bar -->
                    <div class="flex flex-wrap items-center gap-3 px-4 sm:px-6 py-3 border-b border-slate-100">
                        <div class="min-w-0 flex-1">
                            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                {{ editing.id ? 'Edit post' : 'New post' }}
                                <span class="px-2 py-0.5 rounded-full normal-case tracking-normal text-[10px]" :class="STATUS[editingState].cls">{{ STATUS[editingState].label }}</span>
                                <span v-if="isDirty()" class="normal-case tracking-normal font-bold text-amber-600">· Unsaved changes</span>
                            </p>
                            <h2 class="text-lg md:text-xl font-black text-slate-900 truncate">{{ editing.title.en || 'Untitled post' }}</h2>
                        </div>
                        <div class="inline-flex bg-slate-100 rounded-xl p-1 gap-1" role="tablist" aria-label="View">
                            <button v-for="m in MODES" :key="m.id" type="button" role="tab" :aria-selected="mode === m.id"
                                class="px-3 py-1.5 rounded-lg text-sm font-bold transition items-center gap-1.5"
                                :class="[mode === m.id ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-800', m.id === 'split' ? 'hidden xl:inline-flex' : 'inline-flex']"
                                @click="mode = m.id">
                                <component :is="m.icon" class="w-3.5 h-3.5" /> {{ m.label }}
                            </button>
                        </div>
                        <button type="button" :class="iconBtn" title="Close" @click="cancelEdit()"><X class="w-5 h-5" /></button>
                    </div>

                    <!-- Language tabs (writing and preview) -->
                    <div class="px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/60" role="tablist" aria-label="Language">
                        <button v-for="l in LANGS" :key="l.id" type="button" role="tab" :aria-selected="lang === l.id"
                            class="px-3.5 py-1.5 rounded-xl text-sm font-bold border transition inline-flex items-center gap-2"
                            :class="lang === l.id ? 'bg-primary border-primary text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'"
                            @click="lang = l.id">
                            <span class="w-2 h-2 rounded-full" :class="langDot(l.id)"></span>
                            {{ l.label }}
                        </button>
                        <span class="text-xs text-slate-400 ml-1">{{ lang === 'en' ? 'English is required.' : 'Optional: when empty, visitors see the English version.' }}</span>
                    </div>

                    <!-- Body: one scroll on small screens; separate scrolling columns on large screens -->
                    <div class="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden lg:flex">
                        <!-- Writing -->
                        <div v-show="mode !== 'preview'" class="lg:flex-1 min-w-0 lg:overflow-y-auto">
                            <div class="mx-auto px-4 sm:px-8 py-6 md:py-8" :class="mode === 'split' ? 'max-w-3xl' : 'max-w-4xl'">
                                <fieldset class="space-y-4">
                                    <legend class="sr-only">Text</legend>
                                    <div>
                                        <label :for="`title-${lang}`" :class="labelClass">Title{{ lang === 'en' ? ' *' : '' }}</label>
                                        <input :id="`title-${lang}`" ref="titleInput" v-model="editing.title[lang]" maxlength="200"
                                            :placeholder="lang === 'en' ? 'e.g. Climate Fresk workshop with our students' : editing.title.en"
                                            :aria-describedby="errors[`title_${lang}`] ? `title-${lang}-err` : undefined"
                                            :class="[inputClass, '!text-2xl md:!text-3xl font-black !px-4 !py-3', errors[`title_${lang}`] && errClass]" @input="errors[`title_${lang}`] = null" />
                                        <span v-if="errors[`title_${lang}`]" :id="`title-${lang}-err`" class="text-xs text-red-600 mt-1 block">{{ errors[`title_${lang}`] }}</span>
                                    </div>
                                    <div>
                                        <label :for="`excerpt-${lang}`" :class="labelClass">Summary</label>
                                        <textarea :id="`excerpt-${lang}`" v-model="editing.excerpt[lang]" rows="2" maxlength="400"
                                            placeholder="One or two sentences for the post list. Leave empty to use the start of the text."
                                            :class="[inputClass, errors[`excerpt_${lang}`] && errClass]"></textarea>
                                        <span class="text-xs text-slate-400 mt-1 block text-right">{{ editing.excerpt[lang].length }}/400</span>
                                    </div>
                                    <div>
                                        <span :class="labelClass">Text{{ lang === 'en' ? ' *' : '' }}</span>
                                        <RichTextEditor :key="`body-${lang}-${editorKey}`" v-model="editing.body[lang]" :label="`Text (${langLabel(lang)})`"
                                            placeholder="Write the story. Use headings, lists, links and images." :invalid="!!errors[`body_${lang}`]"
                                            :upload-image="uploadInline" :heading-levels="[2, 3]" sticky-toolbar tall @update:model-value="errors[`body_${lang}`] = null" />
                                        <span v-if="errors[`body_${lang}`]" class="text-xs text-red-600 mt-1 block">{{ errors[`body_${lang}`] }}</span>
                                    </div>
                                </fieldset>
                            </div>
                        </div>

                        <!-- Post settings -->
                        <aside v-show="mode === 'write'" class="lg:w-[23rem] xl:w-[25rem] flex-shrink-0 lg:overflow-y-auto border-t lg:border-t-0 lg:border-l border-slate-100 bg-slate-50/50">
                            <div class="px-4 sm:px-6 py-6 space-y-8">
                                <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Post settings</p>
                                <!-- Publishing -->
                                <fieldset class="space-y-4">
                                    <legend class="text-sm font-black text-slate-900 mb-3">Publishing</legend>
                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <label v-for="s in ['draft', 'published']" :key="s" class="cursor-pointer rounded-2xl border p-3 transition"
                                            :class="editing.status === s ? 'border-primary bg-sky-50/60 ring-2 ring-primary/20' : 'border-slate-200 hover:bg-slate-50'">
                                            <input v-model="editing.status" type="radio" :value="s" class="sr-only" />
                                            <span class="flex items-center gap-2 text-sm font-bold text-slate-900">
                                                <span class="w-2 h-2 rounded-full" :class="STATUS[s].dot"></span>{{ STATUS[s].label }}
                                            </span>
                                            <span class="block text-xs text-slate-500 mt-1">{{ STATUS[s].hint }}</span>
                                        </label>
                                    </div>
                                    <label class="flex items-start gap-3 rounded-2xl border p-3 cursor-pointer transition"
                                        :class="editing.pinned ? 'border-primary bg-sky-50/60' : 'border-slate-200 hover:bg-slate-50'">
                                        <span class="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" :class="editing.pinned ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500'">
                                            <Pin class="w-4 h-4" />
                                        </span>
                                        <span class="flex-1 min-w-0">
                                            <span class="block text-sm font-bold text-slate-900">Pin to top</span>
                                            <span class="block text-xs text-slate-500 mt-0.5">Show this post first on the Blog page, before newer posts.</span>
                                        </span>
                                        <input v-model="editing.pinned" type="checkbox" role="switch" class="sr-only peer" />
                                        <span aria-hidden="true" class="mt-1.5 relative w-10 h-6 rounded-full transition flex-shrink-0 peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40"
                                            :class="editing.pinned ? 'bg-primary' : 'bg-slate-300'">
                                            <span class="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition" :class="editing.pinned && 'translate-x-4'"></span>
                                        </span>
                                    </label>
                                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                                        <div>
                                            <label for="post-category" :class="labelClass">Category *</label>
                                            <select id="post-category" v-model="editing.categoryId" :class="[inputClass, errors.categoryId && errClass]">
                                                <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name.en }}</option>
                                            </select>
                                            <span v-if="errors.categoryId" class="text-xs text-red-600 mt-1 block">{{ errors.categoryId }}</span>
                                        </div>
                                        <div>
                                            <label for="post-date" :class="labelClass">Publish date</label>
                                            <input id="post-date" v-model="editing.publishedAt" type="date" :class="[inputClass, errors.publishedAt && errClass]" />
                                            <span v-if="errors.publishedAt" class="text-xs text-red-600 mt-1 block">{{ errors.publishedAt }}</span>
                                            <span v-else class="text-xs text-slate-400 mt-1 block">
                                                {{ editing.status === 'published' && editing.publishedAt > serverToday ? 'Scheduled: it goes live on this day.' : 'Empty: today, when you publish. A later day schedules it.' }}
                                            </span>
                                        </div>
                                    </div>
                                </fieldset>

                                <!-- Cover -->
                                <fieldset>
                                    <legend class="text-sm font-black text-slate-900 mb-3">Cover image</legend>
                                    <div class="flex flex-col sm:flex-row lg:flex-col gap-4 sm:items-center lg:items-stretch">
                                        <div class="w-full sm:w-56 lg:w-full aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0">
                                            <img v-if="editing.cover" :src="imageUrl(editing.cover)" alt="Cover" class="w-full h-full object-cover" />
                                            <ImageIcon v-else class="w-8 h-8 text-slate-300" />
                                        </div>
                                        <div class="space-y-2">
                                            <div class="flex flex-wrap gap-2">
                                                <label :class="[ghostBtn, 'inline-flex items-center gap-2 cursor-pointer', coverBusy && 'opacity-60 pointer-events-none']">
                                                    <Upload class="w-4 h-4" /> {{ coverBusy ? 'Uploading...' : editing.cover ? 'Replace' : 'Upload image' }}
                                                    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="sr-only" @change="onCover" />
                                                </label>
                                                <button v-if="editing.cover" type="button" class="px-3 py-2 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition"
                                                    @click="editing.cover = null">Remove</button>
                                            </div>
                                            <p class="text-xs text-slate-400">JPG, PNG, WebP or GIF, up to 8 MB. A wide photo (about 1600 × 900) looks best.</p>
                                            <p v-if="coverError" class="text-xs text-red-600" role="alert">{{ coverError }}</p>
                                        </div>
                                    </div>
                                </fieldset>

                                <!-- Photo album -->
                                <fieldset>
                                    <legend class="text-sm font-black text-slate-900 mb-1">Photo album <span class="font-medium text-slate-400">(optional)</span></legend>
                                    <p class="text-xs text-slate-500 mb-3">For events with many photos: shown as a grid below the text. Visitors can open them full screen and swipe through them.</p>
                                    <div class="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-2">
                                        <div v-for="(src, i) in editing.gallery" :key="src" class="group relative aspect-square rounded-xl overflow-hidden bg-slate-100">
                                            <img :src="imageUrl(src)" alt="" class="w-full h-full object-cover" loading="lazy" />
                                            <div class="absolute inset-0 bg-slate-900/55 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition flex flex-col justify-between p-1.5">
                                                <div class="flex justify-between">
                                                    <button type="button" class="w-7 h-7 rounded-lg bg-white/90 text-slate-700 flex items-center justify-center disabled:opacity-30" :disabled="i === 0" title="Move left" @click="moveGallery(i, -1)"><ArrowLeft class="w-3.5 h-3.5" /></button>
                                                    <button type="button" class="w-7 h-7 rounded-lg bg-white/90 text-red-600 flex items-center justify-center" title="Remove" @click="editing.gallery.splice(i, 1)"><X class="w-3.5 h-3.5" /></button>
                                                </div>
                                                <div class="flex justify-between items-end">
                                                    <button type="button" class="px-2 h-7 rounded-lg bg-white/90 text-slate-700 text-[10px] font-black" title="Use as cover image" @click="editing.cover = src">Cover</button>
                                                    <button type="button" class="w-7 h-7 rounded-lg bg-white/90 text-slate-700 flex items-center justify-center disabled:opacity-30" :disabled="i === editing.gallery.length - 1" title="Move right" @click="moveGallery(i, 1)"><ArrowRight class="w-3.5 h-3.5" /></button>
                                                </div>
                                            </div>
                                        </div>
                                        <label v-if="editing.gallery.length < MAX_GALLERY"
                                            class="aspect-square rounded-xl border-2 border-dashed border-slate-200 hover:border-primary hover:bg-sky-50/50 text-slate-400 hover:text-primary flex flex-col items-center justify-center gap-1 cursor-pointer transition text-center px-1"
                                            :class="galleryBusy && 'pointer-events-none opacity-60'">
                                            <ImagePlus class="w-6 h-6" />
                                            <span class="text-[11px] font-bold leading-tight">{{ galleryBusy || 'Add photos' }}</span>
                                            <input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" class="sr-only" aria-label="Add photos to the album" @change="onGallery" />
                                        </label>
                                    </div>
                                    <p class="text-xs text-slate-400 mt-2">{{ editing.gallery.length }} / {{ MAX_GALLERY }} photos. Select many at once. Hover a photo to move, remove or use it as the cover.</p>
                                    <p v-for="e in galleryErrors" :key="e" class="text-xs text-red-600 mt-1" role="alert">{{ e }}</p>
                                    <p v-if="errors.gallery" class="text-xs text-red-600 mt-1">{{ errors.gallery }}</p>
                                </fieldset>

                                <!-- Address -->
                                <fieldset>
                                    <legend class="text-sm font-black text-slate-900 mb-3">Web address</legend>
                                    <div class="flex items-stretch rounded-xl border border-slate-200 overflow-hidden focus-within:ring-2 focus-within:ring-primary/40 focus-within:border-primary"
                                        :class="errors.slug && errClass">
                                        <span class="px-3 flex items-center bg-slate-50 text-slate-400 text-sm border-r border-slate-200">/blog/</span>
                                        <input v-model="editing.slug" aria-label="Web address" maxlength="80" :placeholder="slugFromTitle || 'made-from-the-title'"
                                            class="flex-1 min-w-0 px-3 py-2 focus:outline-none" @input="errors.slug = null" />
                                    </div>
                                    <span v-if="errors.slug" class="text-xs text-red-600 mt-1 block">{{ errors.slug }}</span>
                                    <span v-else class="text-xs text-slate-400 mt-1 block">Leave empty to make it from the English title. Changing it breaks links already shared.</span>
                                </fieldset>
                            </div>
                        </aside>

                        <!-- Preview -->
                        <div v-if="mode !== 'write'" class="lg:flex-1 min-w-0 lg:overflow-y-auto bg-slate-100/70" :class="mode === 'split' && 'border-l border-slate-200'">
                            <div class="mx-auto px-3 sm:px-6 py-6 md:py-8" :class="mode === 'split' ? 'max-w-3xl' : 'max-w-5xl'">
                                <div class="bg-white rounded-[1.75rem] shadow-sm p-3 sm:p-5 md:p-8">
                                    <BlogArticle :post="previewPost" :category="categories.find((c) => c.id === editing.categoryId) || null" :language="lang" preview />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="flex flex-wrap items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/60">
                        <p v-if="Object.values(errors).some(Boolean)" class="mr-auto text-sm text-red-600">Please check the highlighted fields.</p>
                        <button type="button" :class="ghostBtn" @click="cancelEdit()">Cancel</button>
                        <button type="submit" :disabled="busy || coverBusy || !!galleryBusy" :class="secondaryBtn">
                            {{ busy ? 'Saving...' : saveLabel }}
                        </button>
                    </div>
                </form>
            </div>
        </Transition>

        <!-- ============ Categories ============ -->
        <Transition enter-from-class="opacity-0" leave-to-class="opacity-0" enter-active-class="transition duration-200" leave-active-class="transition duration-200">
            <div v-if="catDraft" class="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4" @mousedown.self="closeCategories()">
                <form class="w-full max-w-4xl max-h-[94vh] sm:max-h-[90vh] bg-white rounded-t-[1.75rem] sm:rounded-[1.75rem] shadow-2xl flex flex-col overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="cat-title"
                    novalidate @submit.prevent="saveCategories">
                    <!-- Header -->
                    <div class="flex items-start justify-between gap-4 px-5 sm:px-7 pt-5 pb-4 border-b border-slate-100">
                        <div class="flex items-start gap-3">
                            <span class="w-11 h-11 rounded-2xl bg-sky-50 text-primary flex items-center justify-center flex-shrink-0"><Tags class="w-5 h-5" /></span>
                            <div>
                                <h2 id="cat-title" class="text-xl font-black text-slate-900">Categories</h2>
                                <p class="text-sm text-slate-500">Shown as filters on the Blog page, in this order. An empty Khmer or French name uses the English one.</p>
                            </div>
                        </div>
                        <button type="button" :class="iconBtn" title="Close" @click="closeCategories()"><X class="w-5 h-5" /></button>
                    </div>

                    <div ref="catList" class="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-4 bg-slate-50/60">
                        <!-- Live preview -->
                        <div class="rounded-2xl bg-white border border-slate-100 p-4">
                            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Preview on the Blog page <span class="normal-case tracking-normal font-semibold">· click a category to edit it</span></p>
                            <div class="flex flex-wrap gap-2">
                                <span class="px-3.5 py-1.5 rounded-full text-sm font-bold bg-slate-900 text-white">All</span>
                                <button v-for="c in catDraft" :key="c.key" type="button" class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-bold border transition"
                                    :class="openCat === c.key ? 'border-slate-900 text-slate-900 bg-white ring-2 ring-slate-900/10' : 'border-slate-200 text-slate-600 bg-white hover:border-slate-400'" @click="toggleCat(c.key, true)">
                                    <span class="w-2 h-2 rounded-full" :class="CATEGORY_COLORS[c.color].dot"></span>{{ c.name.en || 'Untitled' }}
                                </button>
                            </div>
                        </div>

                        <!-- One card per category -->
                        <TransitionGroup tag="div" class="space-y-3" move-class="transition duration-300">
                            <article v-for="(c, i) in catDraft" :key="c.key" :data-cat="c.key"
                                class="rounded-2xl bg-white border shadow-sm transition"
                                :class="catErrors[i] ? 'border-red-300 ring-2 ring-red-100' : 'border-slate-100'">
                                <!-- Card header -->
                                <div class="flex items-center gap-2 pl-2 pr-3 py-2" :class="openCat === c.key && 'border-b border-slate-100'">
                                    <button type="button" class="group flex-1 min-w-0 flex items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-slate-50 transition"
                                        :aria-expanded="openCat === c.key" :aria-controls="`cat-${c.key}-body`" @click="toggleCat(c.key)">
                                        <span class="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-black flex-shrink-0" :class="CATEGORY_COLORS[c.color].chip">{{ i + 1 }}</span>
                                        <span class="min-w-0 flex-1">
                                            <span class="block font-black text-slate-900 truncate">{{ c.name.en || 'New category' }}</span>
                                            <span class="block text-xs font-semibold text-slate-400 truncate">
                                                <template v-if="c.id">{{ postCount(c.id) }} post{{ postCount(c.id) === 1 ? '' : 's' }}</template>
                                                <span v-else class="text-primary">New: saved when you click Save</span>
                                                <template v-if="openCat !== c.key">
                                                    <template v-for="l in LANGS.slice(1)" :key="l.id">
                                                        <span class="mx-1.5 text-slate-300">·</span>
                                                        <span v-if="c.name[l.id]">{{ c.name[l.id] }}</span>
                                                        <span v-else class="text-amber-600">{{ l.short }} missing</span>
                                                    </template>
                                                </template>
                                            </span>
                                        </span>
                                        <ChevronDown class="w-5 h-5 text-slate-400 group-hover:text-slate-700 transition flex-shrink-0" :class="openCat === c.key && 'rotate-180'" />
                                    </button>
                                    <div class="flex items-center gap-0.5">
                                        <button type="button" :class="[iconBtn, 'disabled:opacity-25 disabled:pointer-events-none']" :disabled="i === 0" :aria-label="`Move ${c.name.en || 'category'} up`" title="Move up" @click="moveCat(i, -1)"><ArrowUp class="w-4 h-4" /></button>
                                        <button type="button" :class="[iconBtn, 'disabled:opacity-25 disabled:pointer-events-none']" :disabled="i === catDraft.length - 1" :aria-label="`Move ${c.name.en || 'category'} down`" title="Move down" @click="moveCat(i, 1)"><ArrowDown class="w-4 h-4" /></button>
                                        <span class="w-px h-6 bg-slate-100 mx-1"></span>
                                        <button type="button" :class="[iconBtn, 'hover:!text-red-600 hover:!bg-red-50 disabled:opacity-25 disabled:pointer-events-none']"
                                            :disabled="!!postCount(c.id) || catDraft.length === 1" :aria-label="`Remove ${c.name.en || 'category'}`"
                                            :title="postCount(c.id) ? 'Move or delete its posts first' : catDraft.length === 1 ? 'Keep at least one category' : 'Remove'"
                                            @click="removeCat(i)"><Trash2 class="w-4 h-4" /></button>
                                    </div>
                                </div>

                                <!-- Names and colour -->
                                <div v-show="openCat === c.key" :id="`cat-${c.key}-body`" class="p-4 space-y-4">
                                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <div v-for="l in LANGS" :key="l.id">
                                            <label :for="`cat-${c.key}-${l.id}`" class="flex items-center gap-1.5 text-xs font-bold text-slate-500 mb-1.5">
                                                <span class="px-1.5 py-0.5 rounded-md bg-slate-100 text-[10px] font-black text-slate-500">{{ l.short }}</span>
                                                {{ l.label }}<span v-if="l.id === 'en'" class="text-red-500">*</span>
                                            </label>
                                            <input :id="`cat-${c.key}-${l.id}`" v-model="c.name[l.id]" maxlength="60"
                                                :placeholder="l.id === 'en' ? 'e.g. Workshops' : c.name.en || ''"
                                                :aria-invalid="l.id === 'en' && !!catErrors[i]"
                                                :class="[inputClass, l.id === 'en' && catErrors[i] && errClass]"
                                                @input="l.id === 'en' && (catErrors[i] = false)" />
                                            <p v-if="l.id === 'en' && catErrors[i]" class="text-xs text-red-600 mt-1">The English name is required.</p>
                                        </div>
                                    </div>
                                    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
                                        <span :id="`cat-${c.key}-colour`" class="text-xs font-bold text-slate-500">Colour</span>
                                        <div class="flex flex-wrap gap-2" role="radiogroup" :aria-labelledby="`cat-${c.key}-colour`">
                                            <button v-for="(cls, color) in CATEGORY_COLORS" :key="color" type="button" role="radio" :aria-checked="c.color === color" :aria-label="color" :title="color"
                                                class="w-8 h-8 rounded-full flex items-center justify-center transition hover:scale-110" :class="[cls.dot, c.color === color && 'ring-2 ring-offset-2 ring-slate-300 scale-110']"
                                                @click="c.color = color"><Check v-if="c.color === color" class="w-4 h-4 text-white" /></button>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        </TransitionGroup>

                        <button type="button" class="w-full flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-dashed border-slate-200 text-sm font-bold text-slate-500 hover:border-primary hover:text-primary hover:bg-sky-50/50 transition"
                            @click="addCat"><Plus class="w-4 h-4" /> Add category</button>
                    </div>

                    <div class="flex flex-wrap items-center justify-end gap-2 px-5 sm:px-7 py-4 border-t border-slate-100 bg-white">
                        <p v-if="catErrors.some(Boolean)" class="mr-auto text-sm text-red-600" role="alert">Every category needs an English name.</p>
                        <p v-else class="mr-auto text-xs text-slate-400 hidden sm:block">{{ catDraft.length }} categor{{ catDraft.length === 1 ? 'y' : 'ies' }}</p>
                        <button type="button" :class="ghostBtn" @click="closeCategories()">Cancel</button>
                        <button type="submit" :disabled="busy" :class="primaryBtn">{{ busy ? 'Saving...' : 'Save categories' }}</button>
                    </div>
                </form>
            </div>
        </Transition>
    </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
    ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CalendarClock, Check, ChevronDown, Columns2, CalendarDays, ExternalLink, Eye, EyeOff, FileEdit, Image as ImageIcon, ImagePlus, MoreVertical, Newspaper,
    Pencil, Pin, PinOff, Plus, Search, Tags, Trash2, Upload, X,
} from 'lucide-vue-next'
import { ApiError, blogAdmin, imageUrl } from '@/services/blogApi'
import { adminToken as token, signOut, checkSession } from '@/services/adminAuth'
import { siteSettings } from '@/content'
import AdminLogin from '@/components/admin/AdminLogin.vue'
import SecurityDialog from '@/components/admin/SecurityDialog.vue'
import RichTextEditor from '@/components/admin/RichTextEditor.vue'
import BlogArticle from '@/components/blog/BlogArticle.vue'
import { CATEGORY_COLORS, colorOf } from '@/components/blog/blog'

// Inside the News & Events page, which has the header and the on/off switch.
const props = defineProps({
    embedded: { type: Boolean, default: false },
    active: { type: Boolean, default: true }, // the tab is shown (both tabs stay loaded)
})
// Coming back to this tab: refresh quietly, without replacing the list by "Loading...".
watch(() => props.active, (on) => { if (on && token.value) load().catch(() => {}) })

const LANGS = [
    { id: 'en', label: 'English', short: 'EN' },
    { id: 'kh', label: 'Khmer', short: 'KH' },
    { id: 'fr', label: 'French', short: 'FR' },
]
const langLabel = (id) => LANGS.find((l) => l.id === id).label
const STATUS = {
    draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', hint: 'Hidden while you work on it.' },
    published: { label: 'Published', cls: 'bg-green-50 text-green-700', dot: 'bg-green-500', hint: 'Shown on the Blog page (from the publish date).' },
    scheduled: { label: 'Scheduled', cls: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500', hint: '' },
}
const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'published', label: 'Published' },
    { id: 'scheduled', label: 'Scheduled' },
    { id: 'draft', label: 'Drafts' },
    { id: 'pinned', label: 'Pinned' },
]
const MAX_IMAGE = 8 * 1024 * 1024
const MAX_GALLERY = 60
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

const labelClass = 'block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5'
const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary'
const errClass = 'border-red-400 ring-2 ring-red-100'
const primaryBtn = 'px-4 py-2 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-light transition disabled:opacity-60'
const secondaryBtn = 'px-4 py-2 rounded-xl bg-secondary text-white text-sm font-bold hover:bg-secondary-light transition disabled:opacity-60'
const ghostBtn = 'px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold hover:bg-slate-100 transition'
const iconBtn = 'w-9 h-9 inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition'

const loginNotice = ref('')
const notice = ref(null)
const busy = ref(false)
const loading = ref(false)

const enabled = ref(false)
const switching = ref(false)
watch(() => siteSettings.blog, (on) => { enabled.value = on })
const posts = ref([])
const categories = ref([])
const serverToday = ref(new Date().toISOString().slice(0, 10))

const statusFilter = ref('all')
const categoryFilter = ref(0)
const search = ref('')

function flash(text, type = 'success') {
    notice.value = { text, type }
    setTimeout(() => { if (notice.value?.text === text) notice.value = null }, 4000)
}

// Wraps admin calls: shows errors, and signs out if the session has ended.
async function run(fn, { quiet = false } = {}) {
    try {
        return await fn()
    } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
            sessionEnded()
        } else if (!quiet && !Object.keys(err.errors || {}).length) {
            flash(err.message, 'error')
        }
        throw err
    }
}

function sessionEnded() {
    signOut({ server: false })
    clearData()
    loginNotice.value = 'Your session has expired. Please sign in again.'
}

watch(token, (now, before) => { if (now && !before) { loginNotice.value = ''; load().catch(() => {}) } })

function clearData() {
    posts.value = []
    editing.value = null
    catDraft.value = null
}

function logout() {
    signOut()
    clearData()
}

const securityOpen = ref(false)
function onSecuritySessionExpired() {
    securityOpen.value = false
    sessionEnded()
}

async function load() {
    loading.value = !posts.value.length // only the first time: later loads keep the list on screen
    try {
        const data = await run(() => blogAdmin.list())
        enabled.value = data.enabled
        categories.value = data.categories
        posts.value = data.posts
        serverToday.value = data.today
        siteSettings.blog = data.enabled
    } finally {
        loading.value = false
    }
}

// ---------- on / off ----------

async function toggleBlog() {
    const next = !enabled.value
    if (next && !counts.value.published
        && !confirm('No post is published yet, so visitors will see an empty blog. Switch the blog on anyway?')) return
    if (!next && !confirm('Switch the blog off? The menu link disappears and visitors can no longer open the posts. Nothing is deleted.')) return
    switching.value = true
    try {
        await run(() => blogAdmin.setEnabled(next))
        enabled.value = next
        siteSettings.blog = next // the menu updates at once
        flash(next ? 'The blog is on: visitors can see it now.' : 'The blog is off: it is hidden from visitors.')
    } catch { /* shown by run */ } finally {
        switching.value = false
    }
}

// ---------- list ----------

const stateOf = (p) => (p.status !== 'published' ? 'draft' : p.publishedAt > serverToday.value ? 'scheduled' : 'published')
const isLive = (p) => enabled.value && stateOf(p) === 'published'
const categoryOf = (p) => categories.value.find((c) => c.id === p.categoryId) || null
const postCount = (id) => (id ? posts.value.filter((p) => p.categoryId === id).length : 0)
const shortDay = (ymd) => new Date(`${ymd}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const counts = computed(() => {
    const c = { all: posts.value.length, published: 0, scheduled: 0, draft: 0 }
    for (const p of posts.value) c[stateOf(p)]++
    c.pinned = posts.value.filter((p) => p.pinned).length
    return c
})
const countBy = (id) => counts.value[id]
const stats = computed(() => [
    { label: 'Published', value: counts.value.published, icon: Newspaper, tone: 'bg-green-50 text-green-600' },
    { label: 'Scheduled', value: counts.value.scheduled, icon: CalendarClock, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Drafts', value: counts.value.draft, icon: FileEdit, tone: 'bg-slate-100 text-slate-600' },
    { label: 'Categories', value: categories.value.length, icon: Tags, tone: 'bg-sky-50 text-primary' },
])
const visiblePosts = computed(() => {
    const q = search.value.trim().toLowerCase()
    return posts.value
        .filter((p) => statusFilter.value === 'all' || (statusFilter.value === 'pinned' ? p.pinned : stateOf(p) === statusFilter.value))
        .filter((p) => !categoryFilter.value || p.categoryId === categoryFilter.value)
        .filter((p) => !q || LANGS.some((l) => (p.title[l.id] || '').toLowerCase().includes(q)))
})

async function togglePin(p) {
    const pinned = !p.pinned
    try {
        await run(() => blogAdmin.setPinned(p.id, pinned))
        flash(pinned ? 'Pinned: this post now shows first on the Blog page.' : 'Unpinned: the post is back in date order.')
        await load()
    } catch { /* shown by run */ }
}

async function removePost(p) {
    if (!confirm(`Delete "${p.title.en}"? This cannot be undone.`)) return
    try {
        await run(() => blogAdmin.remove(p.id))
        posts.value = posts.value.filter((x) => x.id !== p.id)
        flash('Post deleted.')
    } catch { /* shown by run */ }
}

// Row menu ("more actions"): one open at a time; opens upwards near the bottom of the screen.
const menuFor = ref(null)
const menuUp = ref(false)
let menuButton = null
function toggleMenu(id, event) {
    if (menuFor.value === id) return closeMenu(true)
    menuButton = event.currentTarget
    menuUp.value = menuButton.getBoundingClientRect().bottom > window.innerHeight - 140
    menuFor.value = id
    nextTick(() => document.querySelector(`#post-menu-${id} [role=menuitem]`)?.focus())
}
function closeMenu(refocus = false) {
    menuFor.value = null
    if (refocus) menuButton?.focus()
}
function onMenuKey(e) {
    const items = [...e.currentTarget.querySelectorAll('[role=menuitem]')]
    const i = items.indexOf(document.activeElement)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus()
    } else if (e.key === 'Tab') closeMenu()
}
const onOutsideClick = (e) => { if (menuFor.value && !e.target.closest('[data-post-menu]')) closeMenu() }

// ---------- editor ----------

const editing = ref(null)
const editingStart = ref('')
const errors = ref({})
const lang = ref('en')
const mode = ref('write') // write | split | preview
const MODES = [
    { id: 'write', label: 'Write', icon: Pencil },
    { id: 'split', label: 'Side by side', icon: Columns2 },
    { id: 'preview', label: 'Preview', icon: Eye },
]
const editorKey = ref(0)
const titleInput = ref(null)
const coverBusy = ref(false)
const coverError = ref('')

const emptyText = () => ({ en: '', kh: '', fr: '' })

async function startEdit(p) {
    errors.value = {}
    coverError.value = ''
    galleryErrors.value = []
    lang.value = 'en'
    mode.value = 'write'
    let full = null
    if (p) {
        try { full = await run(() => blogAdmin.get(p.id)) } catch { return }
    }
    editing.value = full
        ? {
            id: full.id, slug: full.slug, categoryId: full.categoryId, status: full.status, publishedAt: full.publishedAt || '',
            cover: full.cover, gallery: [...(full.gallery || [])], pinned: !!full.pinned,
            title: { ...emptyText(), ...noNull(full.title) }, excerpt: { ...emptyText(), ...noNull(full.excerptOwn) }, body: { ...emptyText(), ...noNull(full.body) },
        }
        : {
            id: null, slug: '', categoryId: categories.value[0]?.id ?? null, status: 'draft', publishedAt: '',
            cover: null, gallery: [], pinned: false, title: emptyText(), excerpt: emptyText(), body: emptyText(),
        }
    editorKey.value++
    editingStart.value = JSON.stringify(editing.value)
    if (!p) nextTick(() => titleInput.value?.focus())
}
const noNull = (obj) => Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [k, v ?? '']))

const editingState = computed(() => (editing.value ? stateOf({ status: editing.value.status, publishedAt: editing.value.publishedAt || serverToday.value }) : 'draft'))
const isDirty = () => editing.value && JSON.stringify(editing.value) !== editingStart.value

function cancelEdit(force = false) {
    if (!force && isDirty() && !confirm('Discard your changes to this post?')) return
    editing.value = null
    errors.value = {}
}

const slugFromTitle = computed(() =>
    (editing.value?.title.en || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, ''),
)

const plain = (html) => (html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim()
function langDot(id) {
    const e = editing.value
    if (!e) return 'bg-slate-300'
    if (Object.keys(errors.value).some((k) => k.endsWith(`_${id}`) && errors.value[k])) return 'bg-red-500'
    if (e.title[id] && plain(e.body[id])) return 'bg-green-500'
    if (e.title[id] || plain(e.body[id])) return 'bg-amber-400'
    return 'bg-slate-300'
}

const saveLabel = computed(() => {
    const e = editing.value
    if (e.status === 'draft') return e.id ? 'Save draft' : 'Create draft'
    if (e.publishedAt && e.publishedAt > serverToday.value) return 'Schedule post'
    return e.id && editingStart.value.includes('"status":"published"') ? 'Save changes' : 'Publish post'
})

// What the preview shows: the post as it would look now.
const previewPost = computed(() => {
    const e = editing.value
    const minutes = {}
    for (const l of LANGS) {
        const words = plain(e.body[l.id]).split(/\s+/).filter(Boolean).length
        minutes[l.id] = words ? Math.max(1, Math.round(words / 200)) : 0
    }
    return {
        ...e,
        publishedAt: e.publishedAt || serverToday.value,
        excerptOwn: e.excerpt,
        minutes,
        title: { ...e.title, en: e.title.en || 'Untitled post' },
        body: { ...e.body, en: e.body.en || '<p><em>No text yet.</em></p>' },
    }
})

async function savePost() {
    const e = editing.value
    busy.value = true
    try {
        const saved = await run(() => blogAdmin.save({ ...e, publishedAt: e.publishedAt || null }))
        const live = saved.status === 'published' && saved.publishedAt <= serverToday.value
        flash(saved.status === 'draft' ? 'Draft saved.' : live ? (enabled.value ? 'Post published.' : 'Post published. Switch News & Events on to show it to visitors.') : 'Post scheduled.')
        cancelEdit(true)
        await load()
    } catch (err) {
        errors.value = err.errors || {}
        // Show the first language with a problem.
        const bad = LANGS.find((l) => Object.keys(errors.value).some((k) => k.endsWith(`_${l.id}`)))
        if (bad) { lang.value = bad.id; if (mode.value === 'preview') mode.value = 'write' }
        else if (Object.keys(errors.value).length) mode.value = 'write' // the settings column has the problem
    } finally {
        busy.value = false
    }
}

function checkImage(file) {
    if (!IMAGE_TYPES.includes(file.type)) return 'Choose a JPG, PNG, WebP or GIF image.'
    if (file.size > MAX_IMAGE) return 'The image must be 8 MB or smaller.'
    return ''
}

async function onCover(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    coverError.value = checkImage(file)
    if (coverError.value) return
    coverBusy.value = true
    try {
        const { url } = await run(() => blogAdmin.uploadImage(file), { quiet: true })
        editing.value.cover = url
    } catch (err) {
        if (err.status !== 401) coverError.value = err.message
    } finally {
        coverBusy.value = false
    }
}

// Photo album: uploads the chosen photos one after the other.
const galleryBusy = ref('')
const galleryErrors = ref([])
async function onGallery(event) {
    const files = [...(event.target.files || [])]
    event.target.value = ''
    galleryErrors.value = []
    const room = MAX_GALLERY - editing.value.gallery.length
    if (files.length > room) galleryErrors.value.push(`Only ${room} more photo${room === 1 ? '' : 's'} can be added (at most ${MAX_GALLERY}).`)
    const todo = files.slice(0, room)
    const target = editing.value
    for (const [i, file] of todo.entries()) {
        galleryBusy.value = `Uploading ${i + 1} / ${todo.length}...`
        const problem = checkImage(file)
        if (problem) { galleryErrors.value.push(`${file.name}: ${problem}`); continue }
        try {
            const { url } = await run(() => blogAdmin.uploadImage(file), { quiet: true })
            if (editing.value !== target) break // the editor was closed
            target.gallery.push(url)
        } catch (err) {
            if (err.status === 401) break
            galleryErrors.value.push(`${file.name}: ${err.message}`)
        }
    }
    galleryBusy.value = ''
}
function moveGallery(i, step) {
    const list = editing.value.gallery
    ;[list[i], list[i + step]] = [list[i + step], list[i]]
}

// Images inside the text (the editor shows the error).
async function uploadInline(file) {
    const problem = checkImage(file)
    if (problem) throw new Error(problem)
    const { url } = await run(() => blogAdmin.uploadImage(file), { quiet: true })
    return url
}

// ---------- categories ----------

const catDraft = ref(null)
const catErrors = ref([])
const catList = ref(null)
const openCat = ref(null) // the one category card that is open (its key)
function toggleCat(key, reveal = false) {
    openCat.value = openCat.value === key && !reveal ? null : key
    if (reveal) nextTick(() => catList.value?.querySelector(`[data-cat="${key}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
}
let catStart = ''
let catKey = 0

function openCategories() {
    catDraft.value = categories.value.map((c) => ({ key: ++catKey, id: c.id, color: c.color, name: { ...emptyText(), ...noNull(c.name) } }))
    catErrors.value = catDraft.value.map(() => false)
    openCat.value = null
    catStart = JSON.stringify(catDraft.value)
}
function closeCategories(force = false) {
    if (!force && JSON.stringify(catDraft.value) !== catStart && !confirm('Discard your changes to the categories?')) return
    catDraft.value = null
}
function addCat() {
    const used = new Set(catDraft.value.map((c) => c.color))
    const color = Object.keys(CATEGORY_COLORS).find((c) => !used.has(c)) || 'sky'
    const key = ++catKey
    catDraft.value.push({ key, id: null, color, name: emptyText() })
    catErrors.value.push(false)
    openCat.value = key // only the new one is open
    // Show the new card and put the cursor in its English name.
    nextTick(() => {
        const card = catList.value?.querySelector(`[data-cat="${key}"]`)
        card?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        card?.querySelector('input')?.focus({ preventScroll: true })
    })
}
function removeCat(i) {
    catDraft.value.splice(i, 1)
    catErrors.value.splice(i, 1)
}
function moveCat(i, step) {
    const list = catDraft.value
    const errs = catErrors.value
    ;[errs[i], errs[i + step]] = [errs[i + step], errs[i]]
    ;[list[i], list[i + step]] = [list[i + step], list[i]]
}
async function saveCategories() {
    catErrors.value = catDraft.value.map((c) => !c.name.en.trim())
    if (catErrors.value.some(Boolean)) {
        const first = catDraft.value[catErrors.value.indexOf(true)]
        openCat.value = first.key
        nextTick(() => catList.value?.querySelector(`[data-cat="${first.key}"] input`)?.focus())
        return
    }
    busy.value = true
    try {
        categories.value = await run(() => blogAdmin.saveCategories(catDraft.value.map(({ id, color, name }) => ({ id, color, name }))))
        closeCategories(true)
        flash('Categories saved.')
    } catch { /* shown by run */ } finally {
        busy.value = false
    }
}

// ---------- page ----------

const onKey = (e) => {
    if (e.key !== 'Escape') return
    if (menuFor.value) return closeMenu(true)
    if (catDraft.value) closeCategories()
    else if (editing.value) cancelEdit()
}
watch(() => !!(editing.value || catDraft.value), (open) => { document.body.style.overflow = open ? 'hidden' : '' })
const onBeforeUnload = (e) => { if (isDirty()) e.preventDefault() }

onMounted(async () => {
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onOutsideClick)
    window.addEventListener('beforeunload', onBeforeUnload)
    if (!token.value) return
    try {
        await checkSession()
        load().catch(() => {})
    } catch (err) {
        if (err.status === 401) loginNotice.value = 'Your session has expired. Please sign in again.'
        else flash(`Cannot reach the server: ${err.message}`, 'error')
    }
})
onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKey)
    document.removeEventListener('mousedown', onOutsideClick)
    window.removeEventListener('beforeunload', onBeforeUnload)
    document.body.style.overflow = ''
})
</script>
