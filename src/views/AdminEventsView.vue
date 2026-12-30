<template>
    <div :class="embedded ? 'text-slate-800' : 'bg-slate-50 min-h-screen text-slate-800 font-sans pt-28 pb-16 px-4 md:px-8'">
        <div class="max-w-7xl mx-auto">

            <AdminLogin v-if="!token" title="Events Admin" :notice="loginNotice" />

            <template v-else>
                <!-- ============ Header ============ -->
                <div v-if="!embedded" class="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <h1 class="text-2xl md:text-3xl font-black text-slate-900">Events</h1>
                    <div class="flex flex-wrap gap-2">
                        <router-link :to="{ name: 'admin-content' }" :class="ghostBtn">Website content</router-link>
                        <router-link :to="{ name: 'admin-career' }" :class="ghostBtn">Careers</router-link>
                        <router-link :to="{ name: 'admin-blog' }" :class="ghostBtn">Blog</router-link>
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
                        <h2 class="text-lg font-black text-slate-900">{{ enabled ? 'Events are on' : 'Events are off' }}</h2>
                        <p class="text-sm text-slate-600 mt-0.5">
                            <template v-if="enabled">Visitors see "Events" in the menu and footer, and can register for published events at /events.</template>
                            <template v-else>Hidden from visitors: no menu link, and /events shows "page not found". You can still prepare events and preview them.</template>
                        </p>
                    </div>
                    <div class="flex flex-wrap items-center gap-3">
                        <router-link to="/events" :class="[ghostBtn, 'inline-flex items-center gap-2']">
                            <ExternalLink class="w-4 h-4" /> {{ enabled ? 'View events' : 'Preview events' }}
                        </router-link>
                        <button type="button" role="switch" :aria-checked="enabled" :disabled="switching"
                            class="inline-flex items-center gap-3 pl-2 pr-4 py-2 rounded-2xl font-bold text-sm border transition disabled:opacity-60"
                            :class="enabled ? 'bg-green-600 border-green-600 text-white hover:bg-green-700' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'"
                            @click="toggleEnabled">
                            <span class="relative w-11 h-6 rounded-full transition" :class="enabled ? 'bg-white/30' : 'bg-slate-200'">
                                <span class="absolute top-0.5 w-5 h-5 rounded-full shadow transition-all bg-white" :class="enabled ? 'left-[1.375rem]' : 'left-0.5'"></span>
                            </span>
                            {{ switching ? 'Saving...' : enabled ? 'On' : 'Off' }}
                        </button>
                    </div>
                </section>

                <!-- ============ Summary ============ -->
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div v-for="s in stats" :key="s.label" class="bg-white rounded-[1.5rem] border border-slate-100 p-5 flex items-center gap-4">
                        <span class="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0" :class="s.tone"><component :is="s.icon" class="w-5 h-5" /></span>
                        <div class="min-w-0">
                            <p class="text-2xl font-black text-slate-900 leading-tight">{{ s.value }}</p>
                            <p class="text-xs font-bold text-slate-500 truncate">{{ s.label }}</p>
                        </div>
                    </div>
                </div>

                <!-- ============ Events ============ -->
                <section class="space-y-4">
                    <header class="bg-white rounded-[1.5rem] border border-slate-100 p-4 flex flex-wrap items-center gap-3">
                        <div class="inline-flex flex-wrap bg-slate-50 border border-slate-200 rounded-2xl p-1 gap-1" role="tablist" aria-label="Show">
                            <button v-for="f in FILTERS" :key="f.id" type="button" role="tab" :aria-selected="filter === f.id"
                                class="px-3.5 py-2 rounded-xl text-sm font-bold transition inline-flex items-center gap-2"
                                :class="filter === f.id ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-white'" @click="filter = f.id">
                                {{ f.label }}
                                <span class="text-[11px] font-medium" :class="filter === f.id ? 'text-white/80' : 'text-slate-400'">{{ counts[f.id] }}</span>
                            </button>
                        </div>
                        <div class="relative flex-1 min-w-[180px]">
                            <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input v-model="search" type="search" placeholder="Search events..." aria-label="Search events" :class="[inputClass, '!pl-10']" />
                        </div>
                        <button type="button" :class="[secondaryBtn, 'inline-flex items-center gap-2']" @click="startEdit()"><Plus class="w-4 h-4" /> New event</button>
                    </header>

                    <div v-if="loading" class="bg-white rounded-[1.5rem] border border-slate-100 p-12 text-center text-slate-400 text-sm">Loading...</div>

                    <div v-else-if="!visible.length" class="bg-white rounded-[1.5rem] border border-slate-100 p-12 text-center">
                        <span class="mx-auto w-14 h-14 rounded-2xl bg-orange-50 text-[#F6A240] flex items-center justify-center mb-4"><CalendarDays class="w-6 h-6" /></span>
                        <p class="font-bold text-slate-900">{{ events.length ? 'No events here.' : 'No events yet' }}</p>
                        <p v-if="!events.length" class="text-sm text-slate-500 mt-1">Create a workshop or training: add its agenda, and let people register online. Drafts stay hidden.</p>
                        <button v-if="!events.length" type="button" :class="[secondaryBtn, 'mt-5 inline-flex items-center gap-2']" @click="startEdit()"><Plus class="w-4 h-4" /> New event</button>
                    </div>

                    <article v-for="ev in visible" :key="ev.id"
                        class="bg-white rounded-[1.5rem] border border-slate-100 shadow-sm hover:shadow-md transition p-4 flex flex-col md:flex-row md:items-center gap-4">
                        <button type="button" class="flex items-center gap-4 text-left min-w-0 flex-1" :aria-label="`Edit ${ev.title.en}`" @click="startEdit(ev)">
                            <span class="w-16 flex-shrink-0 rounded-2xl text-center py-2" :class="ev.past ? 'bg-slate-100' : 'bg-orange-50'">
                                <span class="block text-[10px] font-black uppercase tracking-widest" :class="ev.past ? 'text-slate-400' : 'text-[#F6A240]'">{{ tile(ev).month }}</span>
                                <span class="block text-2xl font-black leading-none my-0.5" :class="ev.past ? 'text-slate-400' : 'text-slate-900'">{{ tile(ev).day }}</span>
                                <span class="block text-[10px] font-bold text-slate-400">{{ ev.startDate.slice(0, 4) }}</span>
                            </span>
                            <span class="min-w-0 flex-1">
                                <span class="flex flex-wrap items-center gap-2 mb-1">
                                    <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold" :class="STATUS[stateOf(ev)].cls">{{ STATUS[stateOf(ev)].label }}</span>
                                    <span v-if="categoryOf(ev)" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold" :class="colorOf(categoryOf(ev)).chip">{{ categoryOf(ev).name.en }}</span>
                                    <span v-if="ev.status === 'published' && !ev.past && ev.registrationOn" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border" :class="REG_BADGE[ev.registration.state]?.cls">{{ REG_BADGE[ev.registration.state]?.label }}</span>
                                </span>
                                <span class="block text-lg font-black text-slate-900 hover:text-primary-dark transition line-clamp-2">{{ ev.title.en }}</span>
                                <span class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                                    <span v-if="ev.endDate" class="inline-flex items-center gap-1.5"><CalendarDays class="w-3.5 h-3.5" />until {{ shortDay(ev.endDate) }}</span>
                                    <span v-if="ev.startTime" class="inline-flex items-center gap-1.5"><Clock class="w-3.5 h-3.5" />{{ [ev.startTime, ev.endTime].filter(Boolean).join(' – ') }}</span>
                                    <span v-if="ev.location" class="inline-flex items-center gap-1.5"><MapPin class="w-3.5 h-3.5" />{{ ev.location }}</span>
                                    <span v-if="ev.agendaCount" class="inline-flex items-center gap-1.5"><ListChecks class="w-3.5 h-3.5" />{{ ev.agendaCount }} agenda item{{ ev.agendaCount === 1 ? '' : 's' }}</span>
                                </span>
                            </span>
                        </button>

                        <!-- Registrations -->
                        <button v-if="ev.registrationOn || ev.counts.registered" type="button"
                            class="md:w-56 flex-shrink-0 rounded-2xl border border-slate-100 bg-slate-50/70 hover:bg-sky-50 hover:border-sky-100 transition px-4 py-3 text-left"
                            :aria-label="`Registrations for ${ev.title.en}`" @click="openRegs(ev)">
                            <span class="flex items-center justify-between text-xs font-bold text-slate-500">
                                <span class="inline-flex items-center gap-1.5"><Users class="w-3.5 h-3.5" /> Registrations</span>
                                <ChevronRight class="w-4 h-4" />
                            </span>
                            <span class="block mt-1 text-slate-900">
                                <span class="text-xl font-black">{{ ev.counts.registered }}</span>
                                <span class="text-sm font-bold text-slate-400">{{ ev.capacity ? ` / ${ev.capacity}` : '' }}</span>
                                <span v-if="ev.counts.waitlist" class="ml-2 text-xs font-bold text-orange-600">+{{ ev.counts.waitlist }} waiting</span>
                            </span>
                            <span v-if="ev.capacity" class="mt-2 block h-1.5 rounded-full bg-slate-200 overflow-hidden">
                                <span class="block h-full rounded-full" :class="ev.counts.registered >= ev.capacity ? 'bg-red-500' : 'bg-primary'"
                                    :style="{ width: `${Math.min(100, (ev.counts.registered / ev.capacity) * 100)}%` }"></span>
                            </span>
                        </button>
                        <span v-else class="md:w-56 flex-shrink-0 text-xs text-slate-400 px-1">No online registration</span>

                        <div class="flex items-center gap-1 md:pl-1">
                            <router-link :to="`/events/${ev.slug}`" target="_blank" :class="iconBtn" :title="ev.status === 'published' && enabled ? 'View on website' : 'Preview page'"><ExternalLink class="w-4 h-4" /></router-link>
                            <div class="relative" data-event-menu>
                                <button type="button" :class="[iconBtn, menuFor === ev.id && '!bg-slate-100 !text-slate-900']" title="More actions"
                                    aria-haspopup="menu" :aria-expanded="menuFor === ev.id" @click="toggleMenu(ev.id, $event)"><MoreVertical class="w-4 h-4" /></button>
                                <Transition enter-from-class="opacity-0 scale-95" leave-to-class="opacity-0 scale-95" enter-active-class="transition duration-100" leave-active-class="transition duration-75">
                                    <div v-if="menuFor === ev.id" :id="`event-menu-${ev.id}`" role="menu" :aria-label="`Actions for ${ev.title.en}`"
                                        class="absolute right-0 z-30 w-48 origin-top-right rounded-2xl bg-white border border-slate-100 shadow-xl shadow-slate-200/70 p-1.5"
                                        :class="menuUp ? 'bottom-full mb-2' : 'top-full mt-2'" @keydown="onMenuKey">
                                        <button type="button" role="menuitem" :class="menuItem" @click="closeMenu(); startEdit(ev)"><Pencil class="w-4 h-4 text-slate-400" /> Edit</button>
                                        <button type="button" role="menuitem" :class="menuItem" @click="closeMenu(); openRegs(ev)"><Users class="w-4 h-4 text-slate-400" /> Registrations</button>
                                        <router-link :to="{ name: 'checkin', params: { slug: ev.slug } }" role="menuitem" :class="menuItem" @click="closeMenu()"><ScanLine class="w-4 h-4 text-slate-400" /> Check-in</router-link>
                                        <button type="button" role="menuitem" :class="menuItem" @click="closeMenu(); duplicate(ev)"><Copy class="w-4 h-4 text-slate-400" /> Duplicate</button>
                                        <div class="my-1 h-px bg-slate-100"></div>
                                        <button type="button" role="menuitem" :class="[menuItem, '!text-red-600 hover:!bg-red-50 focus:!bg-red-50']" @click="closeMenu(); removeEvent(ev)"><Trash2 class="w-4 h-4" /> Delete</button>
                                    </div>
                                </Transition>
                            </div>
                        </div>
                    </article>
                </section>
            </template>
        </div>

        <!-- ============ Event editor (large window) ============ -->
        <Transition enter-from-class="opacity-0 scale-[0.98]" leave-to-class="opacity-0 scale-[0.98]" enter-active-class="transition duration-200" leave-active-class="transition duration-150">
            <div v-if="editing" class="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex sm:p-4 lg:p-6" @mousedown.self="cancelEdit()">
                <form class="w-full max-w-[1400px] mx-auto bg-white sm:rounded-[1.75rem] shadow-2xl flex flex-col overflow-hidden" role="dialog" aria-modal="true"
                    :aria-label="editing.id ? 'Edit event' : 'New event'" novalidate @submit.prevent="saveEvent">
                    <!-- Top bar -->
                    <div class="flex flex-wrap items-center gap-3 px-4 sm:px-6 py-3 border-b border-slate-100">
                        <div class="min-w-0 flex-1">
                            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                {{ editing.id ? 'Edit event' : 'New event' }}
                                <span class="px-2 py-0.5 rounded-full normal-case tracking-normal text-[10px]" :class="STATUS[editing.status].cls">{{ STATUS[editing.status].label }}</span>
                                <span v-if="isDirty()" class="normal-case tracking-normal font-bold text-amber-600">· Unsaved changes</span>
                            </p>
                            <h2 class="text-lg md:text-xl font-black text-slate-900 truncate">{{ editing.title.en || 'Untitled event' }}</h2>
                        </div>
                        <div class="inline-flex bg-slate-100 rounded-xl p-1 gap-1" role="tablist" aria-label="Part">
                            <button v-for="s in SECTIONS" :key="s.id" type="button" role="tab" :aria-selected="section === s.id"
                                class="px-3 py-1.5 rounded-lg text-sm font-bold transition inline-flex items-center gap-1.5"
                                :class="section === s.id ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-800'" @click="section = s.id">
                                <component :is="s.icon" class="w-3.5 h-3.5" /> {{ s.label }}
                                <span v-if="sectionHasError(s.id)" class="w-2 h-2 rounded-full bg-red-500" aria-label="has errors"></span>
                            </button>
                        </div>
                        <button type="button" :class="iconBtn" title="Close" @click="cancelEdit()"><X class="w-5 h-5" /></button>
                    </div>

                    <!-- Language tabs -->
                    <div class="px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/60" role="tablist" aria-label="Language">
                        <button v-for="l in LANGS" :key="l.id" type="button" role="tab" :aria-selected="lang === l.id"
                            class="px-3.5 py-1.5 rounded-xl text-sm font-bold border transition inline-flex items-center gap-2"
                            :class="lang === l.id ? 'bg-primary border-primary text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'" @click="lang = l.id">
                            <span class="w-2 h-2 rounded-full" :class="langDot(l.id)"></span>{{ l.label }}
                        </button>
                        <span class="text-xs text-slate-400 ml-1">{{ lang === 'en' ? 'English is required.' : 'Optional: when empty, visitors see the English version.' }}</span>
                    </div>

                    <div class="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden lg:flex">
                        <!-- ===== Details ===== -->
                        <template v-if="section === 'details'">
                            <div class="lg:flex-1 min-w-0 lg:overflow-y-auto">
                                <div class="max-w-4xl mx-auto px-4 sm:px-8 py-6 md:py-8 space-y-4">
                                    <div>
                                        <label :for="`ev-title-${lang}`" :class="labelClass">Title{{ lang === 'en' ? ' *' : '' }}</label>
                                        <input :id="`ev-title-${lang}`" ref="titleInput" v-model="editing.title[lang]" maxlength="200"
                                            :placeholder="lang === 'en' ? 'e.g. Digital Fresk workshop' : editing.title.en"
                                            :class="[inputClass, '!text-2xl md:!text-3xl font-black !px-4 !py-3', errors[`title_${lang}`] && errClass]" @input="errors[`title_${lang}`] = null" />
                                        <span v-if="errors[`title_${lang}`]" class="text-xs text-red-600 mt-1 block">{{ errors[`title_${lang}`] }}</span>
                                    </div>
                                    <div>
                                        <label :for="`ev-summary-${lang}`" :class="labelClass">Summary</label>
                                        <textarea :id="`ev-summary-${lang}`" v-model="editing.summary[lang]" rows="2" maxlength="400"
                                            placeholder="One or two sentences for the events list. Leave empty to use the start of the description."
                                            :class="[inputClass, errors[`summary_${lang}`] && errClass]"></textarea>
                                        <span class="text-xs text-slate-400 mt-1 block text-right">{{ editing.summary[lang].length }}/400</span>
                                    </div>
                                    <div>
                                        <span :class="labelClass">Description</span>
                                        <RichTextEditor :key="`ev-body-${lang}-${editorKey}`" v-model="editing.body[lang]" :label="`Description (${langLabel(lang)})`"
                                            placeholder="What will people do and learn? Who is it for? What should they bring?" :invalid="!!errors[`body_${lang}`]"
                                            :upload-image="uploadInline" :heading-levels="[2, 3]" sticky-toolbar tall />
                                        <span v-if="errors[`body_${lang}`]" class="text-xs text-red-600 mt-1 block">{{ errors[`body_${lang}`] }}</span>
                                    </div>
                                </div>
                            </div>

                            <aside class="lg:w-[23rem] xl:w-[25rem] flex-shrink-0 lg:overflow-y-auto border-t lg:border-t-0 lg:border-l border-slate-100 bg-slate-50/50">
                                <div class="px-4 sm:px-6 py-6 space-y-8">
                                    <fieldset>
                                        <legend class="text-sm font-black text-slate-900 mb-3">Publishing</legend>
                                        <div class="grid grid-cols-2 gap-2">
                                            <label v-for="s in ['draft', 'published']" :key="s" class="cursor-pointer rounded-2xl border p-3 transition"
                                                :class="editing.status === s ? 'border-primary bg-sky-50/60 ring-2 ring-primary/20' : 'border-slate-200 hover:bg-slate-50'">
                                                <input v-model="editing.status" type="radio" :value="s" class="sr-only" />
                                                <span class="flex items-center gap-2 text-sm font-bold text-slate-900"><span class="w-2 h-2 rounded-full" :class="STATUS[s].dot"></span>{{ STATUS[s].label }}</span>
                                                <span class="block text-xs text-slate-500 mt-1">{{ STATUS[s].hint }}</span>
                                            </label>
                                        </div>
                                        <label for="ev-topic" :class="[labelClass, 'mt-4']">Topic</label>
                                        <select id="ev-topic" v-model="editing.categoryId" :class="inputClass">
                                            <option :value="null">None</option>
                                            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name.en }}</option>
                                        </select>
                                        <span class="text-xs text-slate-400 mt-1 block">The same topics as the blog (edit them in Blog → Categories).</span>
                                    </fieldset>

                                    <fieldset class="space-y-4">
                                        <legend class="text-sm font-black text-slate-900 mb-3">Date and place</legend>
                                        <div class="grid grid-cols-2 gap-3">
                                            <div class="col-span-2 sm:col-span-1 lg:col-span-2 xl:col-span-1">
                                                <label for="ev-start" :class="labelClass">Date *</label>
                                                <input id="ev-start" v-model="editing.startDate" type="date" :class="[inputClass, errors.startDate && errClass]" @input="errors.startDate = null" />
                                                <span v-if="errors.startDate" class="text-xs text-red-600 mt-1 block">{{ errors.startDate }}</span>
                                            </div>
                                            <div class="col-span-2 sm:col-span-1 lg:col-span-2 xl:col-span-1">
                                                <label for="ev-end" :class="labelClass">Last day</label>
                                                <input id="ev-end" v-model="editing.endDate" type="date" :min="editing.startDate" :class="[inputClass, errors.endDate && errClass]" @input="errors.endDate = null" />
                                                <span v-if="errors.endDate" class="text-xs text-red-600 mt-1 block">{{ errors.endDate }}</span>
                                                <span v-else class="text-xs text-slate-400 mt-1 block">Only for events over several days.</span>
                                            </div>
                                            <div>
                                                <label for="ev-from" :class="labelClass">Starts</label>
                                                <input id="ev-from" v-model="editing.startTime" type="time" :class="[inputClass, errors.startTime && errClass]" />
                                            </div>
                                            <div>
                                                <label for="ev-to" :class="labelClass">Ends</label>
                                                <input id="ev-to" v-model="editing.endTime" type="time" :class="[inputClass, errors.endTime && errClass]" @input="errors.endTime = null" />
                                            </div>
                                            <span v-if="errors.endTime || errors.startTime" class="col-span-2 text-xs text-red-600 -mt-2">{{ errors.endTime || errors.startTime }}</span>
                                            <span v-else class="col-span-2 text-xs text-slate-400 -mt-2">Cambodia time.</span>
                                        </div>
                                        <div>
                                            <label for="ev-place" :class="labelClass">Place</label>
                                            <input id="ev-place" v-model="editing.location" maxlength="200" placeholder="e.g. PSS Center, Phnom Penh" :class="inputClass" />
                                        </div>
                                        <div>
                                            <label for="ev-map" :class="labelClass">Map link</label>
                                            <input id="ev-map" v-model="editing.mapUrl" maxlength="500" placeholder="https://maps.app.goo.gl/..." :class="[inputClass, errors.mapUrl && errClass]" @input="errors.mapUrl = null" />
                                            <span v-if="errors.mapUrl" class="text-xs text-red-600 mt-1 block">{{ errors.mapUrl }}</span>
                                            <span v-else class="text-xs text-slate-400 mt-1 block">Optional. In Google Maps: Share → Copy link.</span>
                                        </div>
                                    </fieldset>

                                    <fieldset>
                                        <legend class="text-sm font-black text-slate-900 mb-3">Cover image</legend>
                                        <div class="w-full aspect-[16/9] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center mb-3">
                                            <img v-if="editing.cover" :src="imageUrl(editing.cover)" alt="Cover" class="w-full h-full object-cover" />
                                            <ImageIcon v-else class="w-8 h-8 text-slate-300" />
                                        </div>
                                        <div class="flex flex-wrap gap-2">
                                            <label :class="[ghostBtn, 'inline-flex items-center gap-2 cursor-pointer', coverBusy && 'opacity-60 pointer-events-none']">
                                                <Upload class="w-4 h-4" /> {{ coverBusy ? 'Uploading...' : editing.cover ? 'Replace' : 'Upload image' }}
                                                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="sr-only" @change="onCover" />
                                            </label>
                                            <button v-if="editing.cover" type="button" class="px-3 py-2 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition" @click="editing.cover = null">Remove</button>
                                        </div>
                                        <p class="text-xs text-slate-400 mt-2">JPG, PNG, WebP or GIF, up to 8 MB. A wide photo looks best.</p>
                                        <p v-if="coverError" class="text-xs text-red-600 mt-1" role="alert">{{ coverError }}</p>
                                    </fieldset>

                                    <fieldset>
                                        <legend class="text-sm font-black text-slate-900 mb-3">Web address</legend>
                                        <div class="flex items-stretch rounded-xl border border-slate-200 overflow-hidden bg-white focus-within:ring-2 focus-within:ring-primary/40 focus-within:border-primary" :class="errors.slug && errClass">
                                            <span class="px-3 flex items-center bg-slate-50 text-slate-400 text-sm border-r border-slate-200">/events/</span>
                                            <input v-model="editing.slug" aria-label="Web address" maxlength="80" :placeholder="slugFromTitle || 'made-from-the-title'"
                                                class="flex-1 min-w-0 px-3 py-2 focus:outline-none" @input="errors.slug = null" />
                                        </div>
                                        <span v-if="errors.slug" class="text-xs text-red-600 mt-1 block">{{ errors.slug }}</span>
                                        <span v-else class="text-xs text-slate-400 mt-1 block">Leave empty to make it from the English title. Changing it breaks links already shared.</span>
                                    </fieldset>
                                </div>
                            </aside>
                        </template>

                        <!-- ===== Agenda ===== -->
                        <div v-else-if="section === 'agenda'" class="flex-1 min-w-0 lg:overflow-y-auto">
                            <div class="max-w-4xl mx-auto px-4 sm:px-8 py-6 md:py-8">
                                <div class="flex flex-wrap items-end justify-between gap-3 mb-5">
                                    <div class="min-w-0">
                                        <h3 class="text-xl font-black text-slate-900">Agenda</h3>
                                        <p class="text-sm text-slate-500">Items are grouped by <strong>morning</strong>, <strong>afternoon</strong> and <strong>evening</strong> from their start time.
                                            <template v-if="agendaDays.length > 1">Each day has its own tab.</template>
                                            <template v-else>For an event over several days, set its <strong>Last day</strong> in Details: you then get a tab per day.</template>
                                            Texts are in {{ langLabel(lang) }}: switch language above to translate them.</p>
                                    </div>
                                    <button v-if="editing.agenda.length > 1" type="button" :class="[ghostBtn, 'inline-flex items-center gap-2']" @click="sortAgenda"><ArrowDownUp class="w-4 h-4" /> Sort by time</button>
                                </div>

                                <!-- Days -->
                                <div v-if="agendaDays.length > 1" class="flex gap-2 overflow-x-auto pb-1 mb-5" role="tablist" aria-label="Day">
                                    <button v-for="d in agendaDays" :key="d.n" type="button" role="tab" :aria-selected="agendaDay === d.n"
                                        class="flex-shrink-0 text-left rounded-2xl border px-4 py-2.5 transition"
                                        :class="[agendaDay === d.n ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 hover:border-slate-400', d.outside && 'ring-2 ring-red-300']"
                                        @click="agendaDay = d.n">
                                        <span class="block text-[11px] font-black uppercase tracking-widest" :class="agendaDay === d.n ? 'text-[#F6A240]' : 'text-primary'">Day {{ d.n }}</span>
                                        <span class="block text-sm font-bold">{{ d.outside ? 'Not in the dates' : d.label }} <span class="font-medium opacity-60">· {{ d.count }}</span></span>
                                    </button>
                                </div>

                                <p v-if="!dayItems.length" class="rounded-2xl bg-slate-50 border border-slate-100 px-5 py-8 text-center text-sm text-slate-500">
                                    Nothing on {{ agendaDays.length > 1 ? `day ${agendaDay}` : 'the agenda' }} yet. Add the first item below.
                                </p>

                                <div v-for="(g, gi) in dayPeriods" :key="gi" class="mb-5">
                                    <p v-if="g.period" class="flex items-center gap-2 mb-2 text-[11px] font-black uppercase tracking-widest text-slate-500">
                                        <component :is="PERIOD_ICON[g.period]" class="w-4 h-4" :class="PERIOD_TONE[g.period]" /> {{ g.period }}
                                        <span class="flex-1 h-px bg-slate-200"></span>
                                    </p>
                                    <ol class="space-y-3">
                                        <li v-for="a in g.items" :key="a.key" class="rounded-2xl border p-4 transition"
                                            :class="[errors[`agenda_${editing.agenda.indexOf(a)}`] ? 'border-red-300' : 'border-slate-200', a.kind === 'break' ? 'bg-slate-50 border-dashed' : 'bg-white']" :data-agenda="a.key">
                                            <div class="grid grid-cols-2 sm:grid-cols-[9rem_9rem_1fr_auto] gap-3 items-end">
                                                <div>
                                                    <label :for="`ag-time-${a.key}`" :class="labelClass">From</label>
                                                    <input :id="`ag-time-${a.key}`" v-model="a.time" type="time" :class="inputClass" />
                                                </div>
                                                <div>
                                                    <label :for="`ag-end-${a.key}`" :class="labelClass">To</label>
                                                    <input :id="`ag-end-${a.key}`" v-model="a.end" type="time" :class="inputClass" />
                                                </div>
                                                <div class="col-span-2 sm:col-span-1">
                                                    <label :for="`ag-title-${a.key}`" :class="labelClass">{{ a.kind === 'break' ? 'Break' : 'What' }}{{ lang === 'en' ? ' *' : ` (${langLabel(lang)})` }}</label>
                                                    <input :id="`ag-title-${a.key}`" v-model="a.title[lang]" maxlength="200"
                                                        :placeholder="lang === 'en' ? (a.kind === 'break' ? 'e.g. Coffee break, Lunch' : 'e.g. Digital Fresk game in teams') : a.title.en"
                                                        :class="[inputClass, lang === 'en' && errors[`agenda_${editing.agenda.indexOf(a)}`] && errClass]" @input="errors[`agenda_${editing.agenda.indexOf(a)}`] = null" />
                                                </div>
                                                <div class="col-span-2 sm:col-span-1 flex gap-1 justify-end">
                                                    <button type="button" :class="iconBtn" title="Move up" :disabled="dayItems.indexOf(a) === 0" @click="moveAgenda(a, -1)"><ArrowUp class="w-4 h-4" /></button>
                                                    <button type="button" :class="iconBtn" title="Move down" :disabled="dayItems.indexOf(a) === dayItems.length - 1" @click="moveAgenda(a, 1)"><ArrowDown class="w-4 h-4" /></button>
                                                    <button type="button" :class="[iconBtn, 'hover:!text-red-600 hover:!bg-red-50']" title="Remove" @click="editing.agenda.splice(editing.agenda.indexOf(a), 1)"><Trash2 class="w-4 h-4" /></button>
                                                </div>
                                            </div>
                                            <div class="mt-3 flex flex-wrap items-center gap-2">
                                                <label class="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-bold cursor-pointer transition"
                                                    :class="a.kind === 'break' ? 'border-slate-400 bg-white text-slate-800' : 'border-slate-200 text-slate-500 hover:bg-slate-50'">
                                                    <input type="checkbox" class="w-4 h-4 accent-slate-700" :checked="a.kind === 'break'" @change="a.kind = $event.target.checked ? 'break' : 'session'" />
                                                    <Coffee class="w-4 h-4" /> Break
                                                </label>
                                                <label v-if="agendaDays.length > 1 || a.day > 1" class="inline-flex items-center gap-2 text-sm font-bold text-slate-500">
                                                    Day
                                                    <select :value="a.day" class="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/40"
                                                        :aria-label="`Day of ${a.title.en || 'this item'}`" @change="a.day = Number($event.target.value)">
                                                        <option v-for="n in Math.max(editingDays, a.day)" :key="n" :value="n">{{ n }}{{ n > editingDays ? ' (not in the dates)' : '' }}</option>
                                                    </select>
                                                </label>
                                                <span class="text-xs text-slate-400">{{ a.kind === 'break' ? 'Shown as a quiet, slim row.' : '' }}</span>
                                            </div>
                                            <div v-if="a.kind !== 'break'" class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                                                <div class="sm:col-span-2">
                                                    <label :for="`ag-details-${a.key}`" :class="labelClass">Short description{{ lang === 'en' ? '' : ` (${langLabel(lang)})` }}</label>
                                                    <textarea :id="`ag-details-${a.key}`" v-model="a.details[lang]" rows="2" maxlength="500"
                                                        :placeholder="lang === 'en' ? 'Optional: what happens in this part, in one or two sentences' : a.details.en || 'Optional'" :class="inputClass"></textarea>
                                                </div>
                                                <div class="sm:col-span-2">
                                                    <label :for="`ag-obj-${a.key}`" :class="labelClass">Objectives{{ lang === 'en' ? '' : ` (${langLabel(lang)})` }}
                                                        <span class="font-medium normal-case tracking-normal text-slate-400">· one per line, up to 10</span></label>
                                                    <textarea :id="`ag-obj-${a.key}`" v-model="a.objectives[lang]" :rows="Math.min(6, Math.max(3, (a.objectives[lang] || '').split('\n').length + 1))"
                                                        :placeholder="lang === 'en' ? 'Optional, e.g.\nUnderstand how digital tools affect the climate\nName three ways to reduce your digital footprint' : a.objectives.en || 'Optional'"
                                                        :class="inputClass"></textarea>
                                                </div>
                                                <div>
                                                    <label :for="`ag-speaker-${a.key}`" :class="labelClass">Speaker / facilitator</label>
                                                    <input :id="`ag-speaker-${a.key}`" v-model="a.speaker" maxlength="200" placeholder="Optional" :class="inputClass" />
                                                </div>
                                                <div>
                                                    <label :for="`ag-place-${a.key}`" :class="labelClass">Room / place</label>
                                                    <input :id="`ag-place-${a.key}`" v-model="a.place" maxlength="200" placeholder="Optional" :class="inputClass" />
                                                </div>
                                            </div>
                                            <p v-if="errors[`agenda_${editing.agenda.indexOf(a)}`]" class="text-xs text-red-600 mt-2">{{ errors[`agenda_${editing.agenda.indexOf(a)}`] }}</p>
                                        </li>
                                    </ol>
                                </div>

                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <button type="button" class="flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-dashed border-slate-200 text-sm font-bold text-slate-500 hover:border-primary hover:text-primary hover:bg-sky-50/50 transition"
                                        @click="addAgenda('session')"><Plus class="w-4 h-4" /> Add a session{{ agendaDays.length > 1 ? ` to day ${agendaDay}` : '' }}</button>
                                    <button type="button" class="flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-dashed border-slate-200 text-sm font-bold text-slate-500 hover:border-slate-400 hover:text-slate-700 hover:bg-slate-50 transition"
                                        @click="addAgenda('break')"><Coffee class="w-4 h-4" /> Add a break</button>
                                </div>
                                <p v-if="errors.agenda" class="text-xs text-red-600 mt-2">{{ errors.agenda }}</p>
                            </div>
                        </div>

                        <!-- ===== Photo frames ===== -->
                        <div v-else-if="section === 'frames'" class="flex-1 min-w-0 lg:overflow-y-auto">
                            <div class="max-w-5xl mx-auto px-4 sm:px-8 py-6 md:py-8">
                                <PhotoFramesEditor v-model="editing.frames" :event="editing" :lang="lang" :upload="uploadInline" />
                                <p v-if="errors.frames" class="text-xs text-red-600 mt-2">{{ errors.frames }}</p>
                            </div>
                        </div>

                        <!-- ===== Registration ===== -->
                        <div v-else class="flex-1 min-w-0 lg:overflow-y-auto">
                            <div class="max-w-3xl mx-auto px-4 sm:px-8 py-6 md:py-8 space-y-8">
                                <label class="flex items-start gap-4 rounded-2xl border p-4 cursor-pointer transition"
                                    :class="editing.registration ? 'border-primary bg-sky-50/60' : 'border-slate-200 hover:bg-slate-50'">
                                    <span class="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" :class="editing.registration ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500'"><Ticket class="w-5 h-5" /></span>
                                    <span class="flex-1 min-w-0">
                                        <span class="block font-black text-slate-900">Online registration</span>
                                        <span class="block text-sm text-slate-500 mt-0.5">People sign up on the event page. Off: the page says no registration is needed.</span>
                                    </span>
                                    <input v-model="editing.registration" type="checkbox" role="switch" class="sr-only peer" />
                                    <span aria-hidden="true" class="mt-2 relative w-10 h-6 rounded-full transition flex-shrink-0 peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40" :class="editing.registration ? 'bg-primary' : 'bg-slate-300'">
                                        <span class="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition" :class="editing.registration && 'translate-x-4'"></span>
                                    </span>
                                </label>

                                <template v-if="editing.registration">
                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                        <div>
                                            <label for="ev-cap" :class="labelClass">Seats</label>
                                            <input id="ev-cap" v-model="editing.capacity" type="number" min="1" step="1" inputmode="numeric" placeholder="No limit" :class="[inputClass, errors.capacity && errClass]" @input="errors.capacity = null" />
                                            <span v-if="errors.capacity" class="text-xs text-red-600 mt-1 block">{{ errors.capacity }}</span>
                                            <span v-else class="text-xs text-slate-400 mt-1 block">{{ editing.id && regCount ? `Empty: no limit. ${regCount} registered now.` : 'Empty: no limit.' }}</span>
                                        </div>
                                        <div>
                                            <label for="ev-deadline" :class="labelClass">Last day to register</label>
                                            <input id="ev-deadline" v-model="editing.regDeadline" type="date" :max="editing.endDate || editing.startDate" :class="[inputClass, errors.regDeadline && errClass]" />
                                            <span class="text-xs text-slate-400 mt-1 block">Empty: open until the event.</span>
                                        </div>
                                    </div>

                                    <fieldset v-if="editing.capacity">
                                        <legend class="text-sm font-black text-slate-900 mb-3">When all seats are taken</legend>
                                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            <label v-for="w in [true, false]" :key="String(w)" class="cursor-pointer rounded-2xl border p-3 transition"
                                                :class="editing.waitlist === w ? 'border-primary bg-sky-50/60 ring-2 ring-primary/20' : 'border-slate-200 hover:bg-slate-50'">
                                                <input v-model="editing.waitlist" type="radio" :value="w" class="sr-only" />
                                                <span class="block text-sm font-bold text-slate-900">{{ w ? 'Open a waiting list' : 'Close registration' }}</span>
                                                <span class="block text-xs text-slate-500 mt-1">{{ w ? 'People can still sign up. They move up automatically when a seat is freed.' : 'The form closes and the event shows "Full".' }}</span>
                                            </label>
                                        </div>
                                    </fieldset>

                                    <TicketStylePicker v-model="editing.ticketStyle" :event="editing" :lang="lang" />

                                    <fieldset>
                                        <legend class="text-sm font-black text-slate-900 mb-1">Form</legend>
                                        <p class="text-sm text-slate-500 mb-4">Always asked: <strong>full name</strong>, <strong>gender</strong>, <strong>email</strong>, <strong>phone</strong> and <strong>organisation / institution</strong> (required), <strong>position / role</strong> (optional). Add your own questions below; the eye button hides a question from the form without deleting it. Labels are in {{ langLabel(lang) }}.</p>
                                        <ol class="space-y-3">
                                            <li v-for="(q, i) in editing.questions" :key="q.key" class="rounded-2xl border p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3 transition"
                                                :class="[errors[`question_${i}`] ? 'border-red-300' : q.hidden ? 'border-dashed border-slate-300' : 'border-slate-200', q.hidden ? 'bg-slate-50' : 'bg-white']">
                                                <div class="flex-1 min-w-0" :class="q.hidden && 'opacity-60'">
                                                    <label :for="`q-${q.key}`" :class="labelClass">Question {{ i + 1 }}{{ lang === 'en' ? ' *' : ` (${langLabel(lang)})` }}
                                                        <span v-if="q.hidden" class="ml-1.5 inline-flex items-center gap-1 px-1.5 py-px rounded-full bg-slate-200 text-slate-600 text-[10px] font-black uppercase tracking-wider align-middle whitespace-nowrap"><EyeOff class="w-3 h-3" /> Hidden</span>
                                                    </label>
                                                    <input :id="`q-${q.key}`" v-model="q.label[lang]" maxlength="200" :placeholder="lang === 'en' ? (q.type === 'yesno' ? 'e.g. Are you a PSS or PNC student or alumni?' : q.type === 'choice' ? 'e.g. Gender' : q.type === 'number' ? 'e.g. Age' : 'e.g. Position or role') : q.label.en"
                                                        :class="[inputClass, lang === 'en' && errors[`question_${i}`] && errClass]" @input="errors[`question_${i}`] = null" />
                                                </div>
                                                <div class="sm:w-44">
                                                    <label :for="`q-type-${q.key}`" :class="labelClass">Answer</label>
                                                    <select :id="`q-type-${q.key}`" v-model="q.type" :class="inputClass" @change="onQuestionType(q)">
                                                        <option value="text">Short text</option>
                                                        <option value="yesno">Yes / No</option>
                                                        <option value="choice">One choice</option>
                                                        <option value="number">Number</option>
                                                    </select>
                                                </div>
                                                <label class="inline-flex items-center gap-2 text-sm font-bold text-slate-600 px-2 py-2 cursor-pointer">
                                                    <input v-model="q.required" type="checkbox" class="w-4 h-4 accent-[#00AEEF]" /> Required
                                                </label>
                                                <div class="flex gap-1">
                                                    <button type="button" :class="[iconBtn, q.hidden && '!text-slate-400']" :aria-pressed="!q.hidden"
                                                        :title="q.hidden ? 'Hidden from the form: click to show it' : 'Shown on the form: click to hide it (answers are kept)'"
                                                        @click="q.hidden = !q.hidden"><component :is="q.hidden ? EyeOff : Eye" class="w-4 h-4" /></button>
                                                    <button type="button" :class="iconBtn" title="Move up" :disabled="i === 0" @click="move(editing.questions, i, -1)"><ArrowUp class="w-4 h-4" /></button>
                                                    <button type="button" :class="iconBtn" title="Move down" :disabled="i === editing.questions.length - 1" @click="move(editing.questions, i, 1)"><ArrowDown class="w-4 h-4" /></button>
                                                    <button type="button" :class="[iconBtn, 'hover:!text-red-600 hover:!bg-red-50']" title="Remove" @click="editing.questions.splice(i, 1)"><Trash2 class="w-4 h-4" /></button>
                                                </div>
                                                <div v-if="q.type === 'number'" class="basis-full pl-4 border-l-4 border-sky-100">
                                                    <p :class="labelClass">Allowed numbers</p>
                                                    <div class="flex flex-wrap items-center gap-2">
                                                        <label :for="`q-min-${q.key}`" class="text-sm font-bold text-slate-600">From</label>
                                                        <div class="w-24"><input :id="`q-min-${q.key}`" v-model.number="q.min" type="number" min="0" step="1" :class="inputClass" @input="errors[`question_${i}`] = null" /></div>
                                                        <label :for="`q-max-${q.key}`" class="text-sm font-bold text-slate-600">to</label>
                                                        <div class="w-24"><input :id="`q-max-${q.key}`" v-model.number="q.max" type="number" min="0" step="1" :class="inputClass" @input="errors[`question_${i}`] = null" /></div>
                                                    </div>
                                                    <p class="text-xs text-slate-400 mt-1">Only whole numbers in this range are accepted: no text, no minus sign. For an age: 1 to 100.</p>
                                                    <p v-if="errors[`question_${i}`]" class="text-xs font-semibold text-red-600 mt-1">{{ errors[`question_${i}`] }}</p>
                                                </div>
                                                <div v-if="q.type === 'choice'" class="basis-full pl-4 border-l-4 border-sky-100">
                                                    <p :class="labelClass">Answers to choose from{{ lang === 'en' ? '' : ` (${langLabel(lang)})` }}</p>
                                                    <ul class="space-y-2">
                                                        <li v-for="(o, oi) in q.options" :key="o.key" class="flex items-center gap-2">
                                                            <span class="w-4 h-4 rounded-full border-2 border-slate-300 flex-shrink-0" aria-hidden="true"></span>
                                                            <input :id="`q-o-${o.key}`" v-model="o.label[lang]" maxlength="200" :aria-label="`Answer ${oi + 1}`"
                                                                :placeholder="lang === 'en' ? (['e.g. Male', 'e.g. Female'][oi] || `Answer ${oi + 1}`) : o.label.en || 'English first'"
                                                                class="flex-1 min-w-0" :class="inputClass" />
                                                            <button type="button" :class="iconBtn" title="Move up" :disabled="oi === 0" @click="move(q.options, oi, -1)"><ArrowUp class="w-4 h-4" /></button>
                                                            <button type="button" :class="[iconBtn, 'hover:!text-red-600 hover:!bg-red-50']" title="Remove this answer" @click="q.options.splice(oi, 1)"><Trash2 class="w-4 h-4" /></button>
                                                        </li>
                                                    </ul>
                                                    <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                                                        <button v-if="q.options.length < 10" type="button"
                                                            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold text-primary hover:bg-sky-50 transition"
                                                            @click="addOption(q)"><Plus class="w-4 h-4" /> Add an answer</button>
                                                        <label class="inline-flex items-center gap-2 text-sm font-bold text-slate-600 py-2 cursor-pointer">
                                                            <input v-model="q.other" type="checkbox" class="w-4 h-4 accent-[#00AEEF]" /> Add "Other" with a box to write in
                                                        </label>
                                                    </div>
                                                </div>
                                                <div v-if="q.type === 'yesno'" class="basis-full pl-4 border-l-4 border-sky-100">
                                                    <p :class="labelClass">When they choose "Yes", also ask{{ lang === 'en' ? '' : ` (${langLabel(lang)})` }}</p>
                                                    <ul v-if="q.follow.length" class="space-y-2">
                                                        <li v-for="(x, fi) in q.follow" :key="x.key" class="flex flex-wrap sm:flex-nowrap items-center gap-2">
                                                            <input :id="`q-f-${x.key}`" v-model="x.label[lang]" maxlength="200" :aria-label="`Extra box ${fi + 1}`"
                                                                :placeholder="lang === 'en' ? (fi === 0 ? 'e.g. Generation' : 'e.g. Class') : x.label.en || 'English first'"
                                                                class="flex-1 min-w-0" :class="inputClass" />
                                                            <label class="inline-flex items-center gap-2 text-sm font-bold text-slate-600 px-2 py-2 cursor-pointer">
                                                                <input v-model="x.required" type="checkbox" class="w-4 h-4 accent-[#00AEEF]" /> Required
                                                            </label>
                                                            <button type="button" :class="[iconBtn, 'hover:!text-red-600 hover:!bg-red-50']" title="Remove this box" @click="q.follow.splice(fi, 1)"><Trash2 class="w-4 h-4" /></button>
                                                        </li>
                                                    </ul>
                                                    <button v-if="q.follow.length < 3" type="button"
                                                        class="mt-2 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold text-primary hover:bg-sky-50 transition"
                                                        @click="addFollow(q)"><Plus class="w-4 h-4" /> Add a box</button>
                                                    <p class="text-xs text-slate-400 mt-1">Shown only after "Yes", e.g. Generation (required) and Class. No boxes: a plain Yes / No.</p>
                                                </div>
                                            </li>
                                        </ol>
                                        <div v-if="editing.questions.length < 10" class="mt-3 flex flex-col sm:flex-row gap-2">
                                            <button type="button"
                                                class="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl border-2 border-dashed border-slate-200 text-sm font-bold text-slate-500 hover:border-primary hover:text-primary hover:bg-sky-50/50 transition"
                                                @click="addQuestion"><Plus class="w-4 h-4" /> Add a question</button>
                                            <button v-if="!hasAgeQuestion" type="button"
                                                class="flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl border-2 border-dashed border-slate-200 text-sm font-bold text-slate-500 hover:border-primary hover:text-primary hover:bg-sky-50/50 transition"
                                                @click="addAgeQuestion"><Plus class="w-4 h-4" /> Add "Age" (1 – 100)</button>
                                        </div>
                                    </fieldset>
                                </template>
                            </div>
                        </div>
                    </div>

                    <!-- Footer -->
                    <div class="flex flex-wrap items-center justify-end gap-2 px-4 sm:px-6 py-3 border-t border-slate-100 bg-white">
                        <p v-if="Object.values(errors).some(Boolean)" class="mr-auto text-sm text-red-600" role="alert">Please check the fields marked in red.</p>
                        <router-link v-else-if="editing.id" :to="`/events/${editing.slug}`" target="_blank" class="mr-auto text-sm font-bold text-primary-dark hover:underline inline-flex items-center gap-1.5">
                            <ExternalLink class="w-4 h-4" /> Open the saved page
                        </router-link>
                        <span v-else class="mr-auto"></span>
                        <button type="button" :class="ghostBtn" @click="cancelEdit()">Cancel</button>
                        <button type="submit" :disabled="busy" :class="secondaryBtn">{{ busy ? 'Saving...' : saveLabel }}</button>
                    </div>
                </form>
            </div>
        </Transition>

        <!-- ============ Registrations ============ -->
        <Transition enter-from-class="opacity-0 scale-[0.98]" leave-to-class="opacity-0 scale-[0.98]" enter-active-class="transition duration-200" leave-active-class="transition duration-150">
            <div v-if="regs" class="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex sm:p-4 lg:p-6" @mousedown.self="regs = null">
                <div class="w-full max-w-[1400px] mx-auto bg-white sm:rounded-[1.75rem] shadow-2xl flex flex-col overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="regs-title">
                    <div class="flex flex-wrap items-center gap-3 px-4 sm:px-6 py-4 border-b border-slate-100">
                        <div class="min-w-0 flex-1">
                            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Registrations</p>
                            <h2 id="regs-title" class="text-lg md:text-xl font-black text-slate-900 truncate">{{ regs.event.title.en }}</h2>
                            <p class="text-xs text-slate-500">{{ shortDay(regs.event.startDate) }}<template v-if="regs.event.startTime"> · {{ regs.event.startTime }}</template><template v-if="regs.event.location"> · {{ regs.event.location }}</template></p>
                        </div>
                        <router-link :to="{ name: 'checkin', params: { slug: regs.event.slug } }" :class="[secondaryBtn, 'inline-flex items-center gap-2']"><ScanLine class="w-4 h-4" /> Check-in</router-link>
                        <router-link :to="{ name: 'checkin-sheet', params: { slug: regs.event.slug } }" :class="[ghostBtn, 'inline-flex items-center gap-2']"><Printer class="w-4 h-4" /> Attendance sheet</router-link>
                        <button type="button" :class="[ghostBtn, 'inline-flex items-center gap-2']" :disabled="!regs.list.length" @click="exportCsv"><FileSpreadsheet class="w-4 h-4" /> Export to Excel</button>
                        <button type="button" :class="iconBtn" title="Refresh" @click="reloadRegs"><RotateCw class="w-4 h-4" :class="regsBusy && 'animate-spin'" /></button>
                        <button type="button" :class="iconBtn" title="Close" @click="regs = null"><X class="w-5 h-5" /></button>
                    </div>

                    <!-- Volunteers at the door -->
                    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 sm:px-6 py-3 bg-sky-50/60 border-b border-sky-100 text-sm">
                        <span class="inline-flex items-center gap-2 font-bold text-slate-700"><KeyRound class="w-4 h-4 text-primary" /> Door volunteers</span>
                        <span class="text-slate-500">open the check-in link and enter PIN</span>
                        <span class="font-mono text-lg font-black tracking-[0.2em] text-slate-900 bg-white rounded-lg px-2.5 py-0.5 border border-sky-100">{{ checkinPin || '······' }}</span>
                        <span class="flex flex-wrap gap-2 ml-auto">
                            <button type="button" :class="[ghostBtn, '!py-1.5 inline-flex items-center gap-1.5']" :disabled="!checkinPin" @click="copyCheckin">
                                <component :is="pinCopied ? Check : Copy" class="w-4 h-4" /> {{ pinCopied ? 'Copied' : 'Copy link and PIN' }}</button>
                            <button type="button" :class="[ghostBtn, '!py-1.5']" title="Make a new PIN: volunteers using the old one are signed out" @click="renewPin">New PIN</button>
                        </span>
                    </div>

                    <!-- Counts -->
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 px-4 sm:px-6 py-4 bg-slate-50/70 border-b border-slate-100">
                        <div v-for="c in regCounts" :key="c.label" class="rounded-2xl bg-white border border-slate-100 px-4 py-3">
                            <p class="text-xl font-black" :class="c.tone">{{ c.value }}</p>
                            <p class="text-xs font-bold text-slate-500">{{ c.label }}</p>
                        </div>
                    </div>

                    <div class="flex flex-wrap items-center gap-3 px-4 sm:px-6 py-3 border-b border-slate-100">
                        <div class="inline-flex flex-wrap bg-slate-50 border border-slate-200 rounded-2xl p-1 gap-1" role="tablist" aria-label="Status">
                            <button v-for="f in REG_FILTERS" :key="f.id" type="button" role="tab" :aria-selected="regFilter === f.id"
                                class="px-3 py-1.5 rounded-xl text-sm font-bold transition inline-flex items-center gap-1.5"
                                :class="regFilter === f.id ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-white'" @click="regFilter = f.id">
                                {{ f.label }} <span class="text-[11px] font-medium opacity-70">{{ regs.list.filter((r) => f.id === 'all' || r.status === f.id).length }}</span>
                            </button>
                        </div>
                        <div class="relative flex-1 min-w-[180px]">
                            <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input v-model="regSearch" type="search" placeholder="Search name, phone, email or code..." aria-label="Search registrations" :class="[inputClass, '!pl-10']" />
                        </div>
                    </div>

                    <div class="flex-1 min-h-0 overflow-auto">
                        <p v-if="!regs.list.length" class="p-12 text-center text-slate-400">Nobody has registered yet.</p>
                        <p v-else-if="!visibleRegs.length" class="p-12 text-center text-slate-400">Nobody matches.</p>
                        <table v-else class="w-full text-sm min-w-[900px]">
                            <thead class="sticky top-0 bg-white shadow-[0_1px_0_#f1f5f9] z-10">
                                <tr class="text-left text-[11px] font-black uppercase tracking-wider text-slate-400">
                                    <th class="px-4 sm:px-6 py-3 w-12">#</th>
                                    <th class="px-3 py-3">Name</th>
                                    <th class="px-3 py-3">Contact</th>
                                    <th v-for="q in regs.event.questions" :key="q.id" class="px-3 py-3 max-w-[12rem]">{{ q.label.en }}</th>
                                    <th class="px-3 py-3">Signed up</th>
                                    <th class="px-3 py-3">Status</th>
                                    <th class="px-3 py-3 text-center">Came</th>
                                    <th class="px-3 py-3"><span class="sr-only">Actions</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="(r, i) in visibleRegs" :key="r.id" class="border-t border-slate-100 align-top" :class="r.status === 'cancelled' && 'opacity-55'">
                                    <td class="px-4 sm:px-6 py-3 text-slate-400 tabular-nums">{{ i + 1 }}</td>
                                    <td class="px-3 py-3">
                                        <p class="font-bold text-slate-900">{{ r.name }}</p>
                                        <p v-if="r.organisation || r.position" class="text-xs text-slate-500">{{ [r.position, r.organisation].filter(Boolean).join(' · ') }}</p>
                                        <p v-if="r.gender" class="text-[11px] font-bold text-slate-400">{{ GENDER_LABEL[r.gender] }}</p>
                                        <p class="text-[11px] font-mono font-bold text-slate-400 mt-0.5">{{ r.code }}</p>
                                        <p v-if="r.promoted" class="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 text-amber-800 text-[11px] font-bold px-2 py-1">
                                            <ArrowUpCircle class="w-3.5 h-3.5" /> Moved up from the waiting list: let them know
                                            <button type="button" class="underline ml-1" @click="updateReg(r, { promoted: false })">Done</button>
                                        </p>
                                    </td>
                                    <td class="px-3 py-3">
                                        <a :href="`tel:${r.phone.replace(/[^+\d]/g, '')}`" class="block font-semibold text-slate-700 hover:text-primary whitespace-nowrap">{{ r.phone }}</a>
                                        <a v-if="r.email" :href="`mailto:${r.email}`" class="block text-xs text-slate-500 hover:text-primary break-all">{{ r.email }}</a>
                                    </td>
                                    <td v-for="q in regs.event.questions" :key="q.id" class="px-3 py-3 text-slate-600 max-w-[12rem] break-words">{{ answerText(q, r.answers) || '–' }}</td>
                                    <td class="px-3 py-3 text-xs text-slate-500 whitespace-nowrap">{{ stamp(r.createdAt) }}<span class="block uppercase font-bold text-slate-400">{{ r.lang }}</span></td>
                                    <td class="px-3 py-3">
                                        <select :value="r.status" :aria-label="`Status of ${r.name}`" class="rounded-lg border px-2 py-1.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/40"
                                            :class="REG_STATUS[r.status].cls" @change="updateReg(r, { status: $event.target.value })">
                                            <option v-for="(s, id) in REG_STATUS" :key="id" :value="id">{{ s.label }}</option>
                                        </select>
                                    </td>
                                    <td class="px-3 py-3 text-center">
                                        <input type="checkbox" :checked="r.attended" :disabled="r.status !== 'registered'" :aria-label="`${r.name} came`"
                                            class="w-5 h-5 accent-green-600 cursor-pointer disabled:cursor-not-allowed" @change="updateReg(r, { attended: $event.target.checked })" />
                                        <span v-if="r.attended && r.attendedAt" class="block text-[10px] font-bold text-slate-400 tabular-nums">{{ new Date(r.attendedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }}</span>
                                    </td>
                                    <td class="px-3 py-3 text-right">
                                        <button type="button" :class="[iconBtn, 'hover:!text-red-600 hover:!bg-red-50']" :title="`Delete ${r.name}`" @click="removeReg(r)"><Trash2 class="w-4 h-4" /></button>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <p class="px-4 sm:px-6 py-3 border-t border-slate-100 text-xs text-slate-400">
                        Cancelling a registered person frees their seat: the first person on the waiting list moves up automatically. These are personal details: share the export only with the team.
                    </p>
                </div>
            </div>
        </Transition>
    </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
    ArrowDown, ArrowDownUp, ArrowUp, ArrowUpCircle, CalendarClock, Camera, CalendarDays, ChevronRight, Clock, Coffee, Copy, Moon, Sun, Sunrise, ExternalLink, Eye, EyeOff, FileEdit,
    FileSpreadsheet, Image as ImageIcon, KeyRound, Printer, ScanLine, Check, ListChecks, MapPin, MoreVertical, Pencil, Plus, RotateCw, Search, Settings2, Ticket, Trash2, Upload, Users, X,
} from 'lucide-vue-next'
import { ApiError, eventsAdmin, imageUrl } from '@/services/eventsApi'
import { adminToken as token, signOut, checkSession } from '@/services/adminAuth'
import { siteSettings } from '@/content'
import AdminLogin from '@/components/admin/AdminLogin.vue'
import SecurityDialog from '@/components/admin/SecurityDialog.vue'
import RichTextEditor from '@/components/admin/RichTextEditor.vue'
import PhotoFramesEditor from '@/components/admin/PhotoFramesEditor.vue'
import TicketStylePicker from '@/components/admin/TicketStylePicker.vue'
import { colorOf } from '@/components/blog/blog'
import { agendaPeriods, dayCount, dayDate, dayLabel } from '@/components/events/events'
import { DEFAULT_TICKET } from '@/components/events/ticket'

// Inside the News & Events page, which has the header and the on/off switch.
const props = defineProps({
    embedded: { type: Boolean, default: false },
    active: { type: Boolean, default: true }, // the tab is shown (both tabs stay loaded)
})
// Coming back to this tab: refresh quietly, without replacing the list by "Loading...".
watch(() => props.active, (on) => { if (on && token.value) load().catch(() => {}) })

const LANGS = [
    { id: 'en', label: 'English' },
    { id: 'kh', label: 'Khmer' },
    { id: 'fr', label: 'French' },
]
const langLabel = (id) => LANGS.find((l) => l.id === id).label
const STATUS = {
    draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', hint: 'Hidden while you prepare it.' },
    published: { label: 'Published', cls: 'bg-green-50 text-green-700', dot: 'bg-green-500', hint: 'Shown on the Events page.' },
    past: { label: 'Past', cls: 'bg-slate-100 text-slate-500' },
}
const REG_BADGE = {
    open: { label: 'Registration open', cls: 'bg-sky-50 text-sky-700 border-sky-100' },
    waitlist: { label: 'Full: waiting list', cls: 'bg-orange-50 text-orange-700 border-orange-100' },
    full: { label: 'Full', cls: 'bg-red-50 text-red-700 border-red-100' },
    closed: { label: 'Registration closed', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
}
const REG_STATUS = {
    registered: { label: 'Registered', cls: 'border-green-200 bg-green-50 text-green-700' },
    waitlist: { label: 'Waiting list', cls: 'border-orange-200 bg-orange-50 text-orange-700' },
    cancelled: { label: 'Cancelled', cls: 'border-slate-200 bg-slate-50 text-slate-500' },
}
const FILTERS = [
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'past', label: 'Past' },
    { id: 'draft', label: 'Drafts' },
    { id: 'all', label: 'All' },
]
const REG_FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'registered', label: 'Registered' },
    { id: 'waitlist', label: 'Waiting list' },
    { id: 'cancelled', label: 'Cancelled' },
]
const SECTIONS = [
    { id: 'details', label: 'Details', icon: FileEdit },
    { id: 'agenda', label: 'Agenda', icon: ListChecks },
    { id: 'registration', label: 'Registration', icon: Settings2 },
    { id: 'frames', label: 'Photo frames', icon: Camera },
]
const MAX_IMAGE = 8 * 1024 * 1024
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

const labelClass = 'block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5'
const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary'
const errClass = 'border-red-400 ring-2 ring-red-100'
const secondaryBtn = 'px-4 py-2 rounded-xl bg-secondary text-white text-sm font-bold hover:bg-secondary-light transition disabled:opacity-60'
const ghostBtn = 'px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold hover:bg-slate-100 transition disabled:opacity-50'
const iconBtn = 'w-9 h-9 inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition disabled:opacity-30 disabled:pointer-events-none'
const menuItem = 'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none'

const loginNotice = ref('')
const notice = ref(null)
const busy = ref(false)
const loading = ref(false)
const enabled = ref(false)
const switching = ref(false)
watch(() => siteSettings.events, (on) => { enabled.value = on })
const events = ref([])
const categories = ref([])
const filter = ref('upcoming')
const search = ref('')

function flash(text, type = 'success') {
    notice.value = { text, type }
    setTimeout(() => { if (notice.value?.text === text) notice.value = null }, 4000)
}

async function run(fn, { quiet = false } = {}) {
    try {
        return await fn()
    } catch (err) {
        if (err instanceof ApiError && err.status === 401) sessionEnded()
        else if (!quiet && !Object.keys(err.errors || {}).length) flash(err.message, 'error')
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
    events.value = []
    editing.value = null
    regs.value = null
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
    loading.value = !events.value.length // only the first time: later loads keep the list on screen
    try {
        const data = await run(() => eventsAdmin.list())
        enabled.value = data.enabled
        categories.value = data.categories
        events.value = data.events
        siteSettings.events = data.enabled
    } finally {
        loading.value = false
    }
}

async function toggleEnabled() {
    const next = !enabled.value
    switching.value = true
    try {
        await run(() => eventsAdmin.setEnabled(next))
        enabled.value = next
        siteSettings.events = next
        flash(next ? 'Events are on: visitors can see them now.' : 'Events are off: they are hidden from visitors.')
    } catch { /* shown by run */ } finally {
        switching.value = false
    }
}

// ---------- list ----------

const categoryOf = (ev) => categories.value.find((c) => c.id === ev.categoryId) || null
const stateOf = (ev) => (ev.status === 'draft' ? 'draft' : ev.past ? 'past' : 'published')
const tile = (ev) => {
    const d = new Date(`${ev.startDate}T00:00:00`)
    return { day: d.getDate(), month: d.toLocaleDateString('en-GB', { month: 'short' }) }
}
const shortDay = (ymd) => new Date(`${ymd}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const stamp = (ts) => new Date(`${ts.replace(' ', 'T')}Z`).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const matchesFilter = (ev, f) =>
    f === 'all' || (f === 'draft' ? ev.status === 'draft' : f === 'past' ? ev.status === 'published' && ev.past : ev.status === 'published' && !ev.past)
const counts = computed(() => Object.fromEntries(FILTERS.map((f) => [f.id, events.value.filter((e) => matchesFilter(e, f.id)).length])))
const visible = computed(() => {
    const q = search.value.trim().toLowerCase()
    return events.value
        .filter((e) => matchesFilter(e, filter.value))
        .filter((e) => !q || LANGS.some((l) => (e.title[l.id] || '').toLowerCase().includes(q)) || (e.location || '').toLowerCase().includes(q))
})
const stats = computed(() => {
    const up = events.value.filter((e) => e.status === 'published' && !e.past)
    return [
        { label: 'Upcoming events', value: up.length, icon: CalendarClock, tone: 'bg-orange-50 text-[#F6A240]' },
        { label: 'Registered (upcoming)', value: up.reduce((n, e) => n + e.counts.registered, 0), icon: Users, tone: 'bg-green-50 text-green-600' },
        { label: 'On waiting lists', value: up.reduce((n, e) => n + e.counts.waitlist, 0), icon: Clock, tone: 'bg-amber-50 text-amber-600' },
        { label: 'Drafts', value: events.value.filter((e) => e.status === 'draft').length, icon: FileEdit, tone: 'bg-slate-100 text-slate-600' },
    ]
})

async function removeEvent(ev) {
    const n = ev.counts.registered + ev.counts.waitlist + ev.counts.cancelled
    const extra = n ? `\n\nIts ${n} registration${n === 1 ? '' : 's'} will be deleted too.` : ''
    if (!confirm(`Delete "${ev.title.en}"? This cannot be undone.${extra}`)) return
    try {
        await run(() => eventsAdmin.remove(ev.id))
        events.value = events.value.filter((x) => x.id !== ev.id)
        flash('Event deleted.')
    } catch { /* shown by run */ }
}

// Row menu: one open at a time; opens upwards near the bottom of the screen.
const menuFor = ref(null)
const menuUp = ref(false)
let menuButton = null
function toggleMenu(id, event) {
    if (menuFor.value === id) return closeMenu(true)
    menuButton = event.currentTarget
    menuUp.value = menuButton.getBoundingClientRect().bottom > window.innerHeight - 200
    menuFor.value = id
    nextTick(() => document.querySelector(`#event-menu-${id} [role=menuitem]`)?.focus())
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
const onOutsideClick = (e) => { if (menuFor.value && !e.target.closest('[data-event-menu]')) closeMenu() }

// ---------- editor ----------

const editing = ref(null)
const editingStart = ref('')
const errors = ref({})
const lang = ref('en')
const section = ref('details')
const editorKey = ref(0)
const titleInput = ref(null)
const coverBusy = ref(false)
const coverError = ref('')
const regCount = ref(0)
let key = 0

const emptyText = () => ({ en: '', kh: '', fr: '' })
const noNull = (obj) => Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [k, v ?? '']))

function fromEvent(full, { copy = false } = {}) {
    return {
        id: copy ? null : full.id,
        slug: copy ? '' : full.slug,
        status: copy ? 'draft' : full.status,
        categoryId: full.categoryId ?? null,
        startDate: full.startDate || '', endDate: full.endDate || '', startTime: full.startTime || '', endTime: full.endTime || '',
        location: full.location || '', mapUrl: full.mapUrl || '', cover: full.cover,
        title: { ...emptyText(), ...noNull(full.title) },
        summary: { ...emptyText(), ...noNull(full.summaryOwn) },
        body: { ...emptyText(), ...noNull(full.body) },
        agenda: (full.agenda || []).map((a) => ({
            key: ++key, day: a.day || 1, kind: a.kind === 'break' ? 'break' : 'session', time: a.time || '', end: a.end || '',
            title: { ...emptyText(), ...noNull(a.title) }, details: { ...emptyText(), ...noNull(a.details) },
            objectives: Object.fromEntries(Object.keys(emptyText()).map((l) => [l, (a.objectives?.[l] || []).join('\n')])), speaker: a.speaker || '', place: a.place || '',
        })),
        registration: full.registrationOn,
        capacity: full.capacity ?? '',
        regDeadline: copy ? '' : full.regDeadline || '',
        waitlist: full.waitlist,
        ticketStyle: full.ticketStyle || DEFAULT_TICKET,
        frames: full.frames || [],
        questions: (full.questions || []).map((q) => ({
            key: ++key, id: copy ? '' : q.id, type: ['yesno', 'choice', 'number'].includes(q.type) ? q.type : 'text',
            min: q.min ?? 1, max: q.max ?? 100,
            label: { ...emptyText(), ...noNull(q.label) }, required: !!q.required,
            follow: (q.follow || []).map((x) => ({ key: ++key, label: { ...emptyText(), ...noNull(x.label) }, required: !!x.required })),
            options: (q.options || []).map((o) => ({ key: ++key, id: copy ? '' : o.id, label: { ...emptyText(), ...noNull(o.label) } })),
            other: !!q.other,
            hidden: !!q.hidden,
        })),
    }
}

async function startEdit(ev, { copy = false } = {}) {
    errors.value = {}
    coverError.value = ''
    lang.value = 'en'
    section.value = 'details'
    agendaDay.value = 1
    let full = null
    if (ev) {
        try { full = await run(() => eventsAdmin.get(ev.id)) } catch { return }
    }
    regCount.value = full && !copy ? full.counts.registered : 0
    editing.value = full
        ? fromEvent(full, { copy })
        : {
            id: null, slug: '', status: 'draft', categoryId: null, startDate: '', endDate: '', startTime: '', endTime: '',
            location: '', mapUrl: '', cover: null, title: emptyText(), summary: emptyText(), body: emptyText(),
            agenda: [], registration: true, capacity: '', regDeadline: '', waitlist: true, ticketStyle: DEFAULT_TICKET, frames: [], questions: [],
        }
    if (copy) {
        editing.value.title.en = `${editing.value.title.en} (copy)`
        editing.value.startDate = ''
        editing.value.endDate = ''
    }
    editorKey.value++
    editingStart.value = copy ? '' : JSON.stringify(editing.value)
    if (!ev || copy) nextTick(() => titleInput.value?.focus())
}
const duplicate = (ev) => startEdit(ev, { copy: true })

const isDirty = () => editing.value && JSON.stringify(editing.value) !== editingStart.value
function cancelEdit(force = false) {
    if (!force && isDirty() && !confirm('Discard your changes to this event?')) return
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
    if (id === 'en') return e.title.en ? 'bg-green-500' : 'bg-slate-300'
    const parts = [e.title[id], ...e.agenda.map((a) => a.title[id]), ...e.agenda.filter((a) => a.details.en).map((a) => a.details[id]), ...e.agenda.filter((a) => a.kind !== 'break' && a.objectives.en.trim()).map((a) => a.objectives[id]), ...e.questions.map((q) => q.label[id]), ...e.questions.filter((q) => q.type === 'yesno').flatMap((q) => q.follow.filter((x) => x.label.en).map((x) => x.label[id])), ...e.questions.filter((q) => q.type === 'choice').flatMap((q) => q.options.filter((o) => o.label.en).map((o) => o.label[id]))]
    if (plain(e.body.en)) parts.push(plain(e.body[id]))
    const filled = parts.filter(Boolean).length
    return filled === parts.length ? 'bg-green-500' : filled ? 'bg-amber-400' : 'bg-slate-300'
}

const SECTION_OF = (k) => (k.startsWith('agenda') ? 'agenda' : k === 'frames' ? 'frames' : /^(question_|capacity|regDeadline|questions|ticketStyle)/.test(k) ? 'registration' : 'details')
const sectionHasError = (id) => Object.entries(errors.value).some(([k, v]) => v && SECTION_OF(k) === id)

const saveLabel = computed(() => {
    const e = editing.value
    if (e.status === 'draft') return e.id ? 'Save draft' : 'Create draft'
    return e.id && editingStart.value.includes('"status":"published"') ? 'Save changes' : 'Publish event'
})

// ----- agenda: days and parts of the day -----
const PERIOD_ICON = { morning: Sunrise, afternoon: Sun, evening: Moon }
const PERIOD_TONE = { morning: 'text-amber-500', afternoon: 'text-[#F6A240]', evening: 'text-indigo-500' }
const agendaDay = ref(1)
const editingDays = computed(() => (editing.value ? Math.min(31, dayCount(editing.value)) : 1))
const agendaDays = computed(() => {
    const e = editing.value
    if (!e) return []
    const used = e.agenda.map((a) => a.day)
    const last = Math.max(editingDays.value, ...used, 1)
    const list = []
    for (let n = 1; n <= last; n++) {
        const outside = n > editingDays.value
        if (outside && !used.includes(n)) continue
        list.push({ n, outside, count: used.filter((d) => d === n).length, label: e.startDate ? dayLabel(dayDate(e.startDate, n), 'en') : '' })
    }
    return list
})
watch(agendaDays, (list) => { if (!list.some((d) => d.n === agendaDay.value)) agendaDay.value = list[0]?.n || 1 })
const dayItems = computed(() => (editing.value?.agenda || []).filter((a) => (agendaDays.value.length > 1 ? a.day === agendaDay.value : true)))
const dayPeriods = computed(() => agendaPeriods(dayItems.value))

function addAgenda(kind = 'session') {
    const day = agendaDays.value.length > 1 ? agendaDay.value : 1
    const last = dayItems.value.at(-1)
    const k = ++key
    editing.value.agenda.push({ key: k, day, kind, time: last?.end || '', end: '', title: emptyText(), details: emptyText(), objectives: emptyText(), speaker: '', place: '' })
    nextTick(() => {
        const el = document.querySelector(`[data-agenda="${k}"]`)
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el?.querySelector('input[type=time]')?.focus({ preventScroll: true })
    })
}
function sortAgenda() {
    editing.value.agenda.sort((a, b) => a.day - b.day || (a.time || '99').localeCompare(b.time || '99'))
}
/** Moves an item up or down among the items of the same day. */
function moveAgenda(a, step) {
    const list = editing.value.agenda
    const same = dayItems.value
    const other = same[same.indexOf(a) + step]
    if (!other) return
    const i = list.indexOf(a)
    const j = list.indexOf(other)
    ;[list[i], list[j]] = [list[j], list[i]]
}
function addOption(q, focus = true) {
    const k = ++key
    q.options.push({ key: k, id: '', label: emptyText() })
    if (focus) nextTick(() => document.getElementById(`q-o-${k}`)?.focus())
}
/** A new "One choice" question starts with two empty answers to fill in. */
function onQuestionType(q) {
    if (q.type === 'number') {
        if (!Number.isInteger(q.min)) q.min = 1
        if (!Number.isInteger(q.max)) q.max = 100
    }
    if (q.type === 'choice' && !q.options.length) {
        addOption(q, false)
        addOption(q, false)
    }
}
function addFollow(q) {
    const k = ++key
    q.follow.push({ key: k, label: emptyText(), required: false })
    nextTick(() => document.getElementById(`q-f-${k}`)?.focus())
}
function addQuestion() {
    const k = ++key
    editing.value.questions.push({ key: k, id: '', type: 'text', label: emptyText(), follow: [], options: [], other: false, hidden: false, required: false, min: 1, max: 100 })
    nextTick(() => document.getElementById(`q-${k}`)?.focus())
}
/** A ready-made "Age" question: a whole number from 1 to 100, required. */
const hasAgeQuestion = computed(() => editing.value?.questions.some((q) => q.type === 'number' && /^age$/i.test(q.label.en.trim())))
function addAgeQuestion() {
    const k = ++key
    editing.value.questions.push({
        key: k, id: '', type: 'number', label: { ...emptyText(), en: 'Age', kh: 'អាយុ', fr: 'Âge' },
        follow: [], options: [], other: false, hidden: false, required: true, min: 1, max: 100,
    })
}
function move(list, i, step) {
    ;[list[i], list[i + step]] = [list[i + step], list[i]]
}

async function saveEvent() {
    const e = editing.value
    busy.value = true
    try {
        const payload = {
            ...e,
            endDate: e.endDate || null, startTime: e.startTime || null, endTime: e.endTime || null, regDeadline: e.regDeadline || null,
            capacity: e.capacity === '' || e.capacity == null ? null : Number(e.capacity),
            agenda: e.agenda.map(({ key: _k, ...a }) => a),
            questions: e.questions.map(({ key: _k, ...q }) => q),
        }
        const saved = await run(() => eventsAdmin.save(payload))
        flash(saved.status === 'draft' ? 'Draft saved.' : enabled.value ? 'Event saved and online.' : 'Event saved. Switch News & Events on to show it to visitors.')
        cancelEdit(true)
        await load()
    } catch (err) {
        errors.value = err.errors || {}
        const keys = Object.keys(errors.value)
        if (keys.length) {
            const bad = LANGS.find((l) => keys.some((k) => k.endsWith(`_${l.id}`)))
            if (bad) lang.value = bad.id
            else if (keys.some((k) => k.startsWith('agenda') || k.startsWith('question'))) lang.value = 'en'
            if (!sectionHasError(section.value)) section.value = SECTIONS.find((s) => sectionHasError(s.id))?.id || section.value
            // Show the day of the first agenda item with a problem.
            const badItem = keys.filter((k) => /^agenda_\d+$/.test(k)).map((k) => editing.value.agenda[Number(k.slice(7))])[0]
            if (badItem) agendaDay.value = badItem.day
        }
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
        const { url } = await run(() => eventsAdmin.uploadImage(file), { quiet: true })
        editing.value.cover = url
    } catch (err) {
        if (err.status !== 401) coverError.value = err.message
    } finally {
        coverBusy.value = false
    }
}
async function uploadInline(file) {
    const problem = checkImage(file)
    if (problem) throw new Error(problem)
    const { url } = await run(() => eventsAdmin.uploadImage(file), { quiet: true })
    return url
}

// ---------- registrations ----------

const regs = ref(null) // { event, list }
const regsBusy = ref(false)
const regFilter = ref('all')
const regSearch = ref('')

const router = useRouter()
const checkinPin = ref('')
const pinCopied = ref(false)
async function loadPin(renew = false) {
    checkinPin.value = ''
    try {
        checkinPin.value = (await eventsAdmin.checkinPin(regs.value.event.id, renew)).pin
    } catch { /* the strip stays empty */ }
}
function renewPin() {
    if (window.confirm('Make a new check-in PIN? Volunteers using the old PIN will need the new one.')) loadPin(true)
}
async function copyCheckin() {
    const url = new URL(router.resolve({ name: 'checkin', params: { slug: regs.value.event.slug } }).href, window.location.origin).href
    const text = `Check-in for ${regs.value.event.title.en}\n${url}\nPIN: ${checkinPin.value}`
    try {
        await navigator.clipboard.writeText(text)
        pinCopied.value = true
        setTimeout(() => (pinCopied.value = false), 2000)
    } catch {
        window.prompt('Copy this:', text)
    }
}

async function openRegs(ev) {
    regFilter.value = 'all'
    regSearch.value = ''
    try {
        const data = await run(() => eventsAdmin.registrations(ev.id))
        regs.value = { event: data.event, list: data.registrations }
        loadPin()
    } catch { /* shown by run */ }
}
async function reloadRegs() {
    if (!regs.value) return
    regsBusy.value = true
    try {
        const data = await run(() => eventsAdmin.registrations(regs.value.event.id))
        regs.value = { event: data.event, list: data.registrations }
    } catch { /* shown by run */ } finally {
        regsBusy.value = false
    }
}
const visibleRegs = computed(() => {
    if (!regs.value) return []
    const q = regSearch.value.trim().toLowerCase()
    const qDigits = q.replace(/\D/g, '')
    return regs.value.list
        .filter((r) => regFilter.value === 'all' || r.status === regFilter.value)
        .filter((r) => !q || [r.name, r.email, r.code, r.organisation, r.position].some((v) => (v || '').toLowerCase().includes(q))
            || (qDigits.length >= 3 && r.phone.replace(/\D/g, '').includes(qDigits)))
})
const regCounts = computed(() => {
    const list = regs.value?.list || []
    const n = (s) => list.filter((r) => r.status === s).length
    const cap = regs.value?.event.capacity
    return [
        { label: cap ? `Registered (of ${cap} seats)` : 'Registered', value: n('registered'), tone: 'text-green-600' },
        { label: 'Waiting list', value: n('waitlist'), tone: 'text-orange-600' },
        { label: 'Came', value: list.filter((r) => r.attended && r.status === 'registered').length, tone: 'text-primary' },
        { label: 'Cancelled', value: n('cancelled'), tone: 'text-slate-500' },
    ]
})

async function updateReg(r, changes) {
    if (changes.status === 'cancelled' && !confirm(`Cancel the registration of ${r.name}?`)) {
        regs.value.list = [...regs.value.list] // put the select back
        return
    }
    try {
        await run(() => eventsAdmin.updateRegistration(r.id, changes))
        // Others may have moved up from the waiting list: reload the whole list.
        if (changes.status) await reloadRegs()
        else Object.assign(r, changes)
        if (changes.status) load().catch(() => {})
    } catch {
        regs.value.list = [...regs.value.list]
    }
}
async function removeReg(r) {
    if (!confirm(`Delete the registration of ${r.name}? This cannot be undone.`)) return
    try {
        await run(() => eventsAdmin.removeRegistration(r.id))
        await reloadRegs()
        load().catch(() => {})
        flash('Registration deleted.')
    } catch { /* shown by run */ }
}

const GENDER_LABEL = { male: 'Male', female: 'Female', other: 'Other' }

/** A registration's answer as people read it: "Yes (Generation: 9, Class: B)", "No" or the text written. */
function answerText(q, answers, withFollow = true) {
    const a = answers?.[q.id] || ''
    if (q.type === 'choice') {
        if (a === 'other') return answers[`${q.id}_other`] ? `Other: ${answers[`${q.id}_other`]}` : 'Other'
        return (q.options || []).find((o) => o.id === a)?.label.en || ''
    }
    if (q.type !== 'yesno') return a
    if (a === 'no') return 'No'
    if (a !== 'yes') return ''
    const more = withFollow ? (q.follow || []).map((x, i) => [x.label.en, answers[`${q.id}_f${i}`]]).filter(([, v]) => v) : []
    return more.length ? `Yes (${more.map(([l, v]) => `${l}: ${v}`).join(', ')})` : 'Yes'
}

/** Downloads the list as a CSV file that Excel opens (UTF-8 with BOM, so Khmer shows correctly). */
function exportCsv() {
    const ev = regs.value.event
    const qs = ev.questions || []
    const cell = (v) => {
        let s = String(v ?? '')
        if (/^[=+\-@\t\r]/.test(s)) s = `'${s}` // never run as a formula
        return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
    }
    const head = ['#', 'Code', 'Name', 'Gender', 'Email', 'Phone', 'Organisation / institution', 'Position / role', ...qs.flatMap((q) => [q.label.en, ...(q.type === 'yesno' ? (q.follow || []).map((x) => x.label.en) : [])]), 'Status', 'Came', 'Signed up', 'Language']
    const rows = regs.value.list.map((r, i) => [
        i + 1, r.code, r.name, GENDER_LABEL[r.gender] || '', r.email, r.phone, r.organisation, r.position,
        ...qs.flatMap((q) => [answerText(q, r.answers, false), ...(q.type === 'yesno' ? (q.follow || []).map((x, fi) => r.answers[`${q.id}_f${fi}`] || '') : [])]),
        REG_STATUS[r.status].label, r.attended ? 'Yes' : '', stamp(r.createdAt), r.lang.toUpperCase(),
    ])
    const csv = '\uFEFF' + [head, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `registrations-${ev.slug}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// ---------- page ----------

const onKey = (e) => {
    if (e.key !== 'Escape') return
    if (menuFor.value) return closeMenu(true)
    if (editing.value) cancelEdit()
    else if (regs.value) regs.value = null
}
watch(() => !!(editing.value || regs.value), (open) => { document.body.style.overflow = open ? 'hidden' : '' })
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
