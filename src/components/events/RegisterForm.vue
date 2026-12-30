<template>
    <div id="register" class="scroll-mt-28 rounded-[2rem] bg-white border border-slate-200/70 overflow-hidden shadow-panel">
        <!-- ===== Done: a ticket with the code ===== -->
        <div v-if="done" class="relative bg-gradient-to-b from-emerald-50/80 via-white to-white px-5 py-10 sm:p-12 text-center" role="status" aria-live="polite">
            <span class="mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-5 ring-8"
                :class="done.status === 'waitlist' ? 'bg-orange-100 text-orange-600 ring-orange-50' : 'bg-emerald-500 text-white ring-emerald-100'">
                <component :is="done.status === 'waitlist' ? Hourglass : Check" class="w-8 h-8" stroke-width="3" />
            </span>
            <h3 class="text-2xl sm:text-3xl font-black text-slate-900">{{ t(done.status === 'waitlist' ? 'events.register.done_waitlist_title' : 'events.register.done_title') }}</h3>
            <p class="mt-2 text-slate-600 max-w-md mx-auto leading-relaxed">{{ t(done.status === 'waitlist' ? 'events.register.done_waitlist_text' : 'events.register.done_text') }}</p>

            <div class="mt-8 mx-auto max-w-2xl text-left rounded-3xl bg-white border border-slate-200 shadow-panel overflow-hidden flex flex-col sm:flex-row">
                <div class="flex-1 min-w-0 p-6">
                    <p class="font-black text-slate-900 leading-snug line-clamp-2">{{ eventTitle }}</p>
                    <ul class="mt-4 space-y-2 text-sm text-slate-600">
                        <li class="flex items-center gap-2"><CalendarDays class="w-4 h-4 text-slate-400 flex-shrink-0" /><span class="first-letter:uppercase">{{ dateRange(event, locale) }}</span></li>
                        <li v-if="event.location" class="flex items-center gap-2"><MapPin class="w-4 h-4 text-slate-400 flex-shrink-0" /><span class="truncate">{{ event.location }}</span></li>
                        <li v-if="done.name" class="flex items-center gap-2"><User class="w-4 h-4 text-slate-400 flex-shrink-0" /><span class="truncate font-semibold text-slate-800">{{ done.name }}</span></li>
                    </ul>
                </div>
                <div class="relative sm:w-72 flex flex-col items-center justify-center gap-2 p-6 bg-slate-900 text-white border-t-2 sm:border-t-0 sm:border-l-2 border-dashed border-slate-300">
                    <div class="w-60 h-60 rounded-2xl bg-white p-2 shadow-card">
                        <img v-if="qr" :src="qr" :alt="`QR ${done.code}`" class="w-full h-full" />
                    </div>
                    <span class="text-[10px] font-black uppercase tracking-widest text-white/60 mt-1">{{ t('events.register.code') }}</span>
                    <span class="font-mono text-2xl font-black tracking-[0.25em] pl-[0.25em] leading-none">{{ done.code }}</span>
                </div>
            </div>
            <p class="mt-4 text-sm text-slate-500 flex items-center justify-center gap-1.5"><ScanLine class="w-4 h-4 text-[#00AEEF]" /> {{ t('events.register.ticket_hint') }}</p>

            <button type="button" :disabled="saving"
                class="mt-6 inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-slate-900 text-white font-black shadow-btn hover:shadow-btn-hover hover:-translate-y-0.5 transition disabled:opacity-60"
                @click="downloadTicket">
                <Loader2 v-if="saving" class="w-5 h-5 animate-spin" /><ImageDown v-else class="w-5 h-5" /> {{ t('events.register.save_ticket') }}
            </button>

            <div v-if="done.status !== 'waitlist'" class="mt-4 flex flex-wrap justify-center gap-2">
                <a :href="calendar.google" target="_blank" rel="noopener noreferrer" :class="calBtn"><CalendarPlus class="w-4 h-4" /> {{ t('events.detail.google') }}</a>
                <button type="button" :class="calBtn" @click="calendar.ics()"><Download class="w-4 h-4" /> {{ t('events.detail.ics') }}</button>
                <router-link v-if="event.frames?.length" :to="`/events/${event.slug}/frame`" :class="calBtn"><Camera class="w-4 h-4" /> {{ t('events.frame.open') }}</router-link>
            </div>
            <button type="button" class="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#00AEEF] hover:underline" @click="reset">
                <UserPlus class="w-4 h-4" /> {{ t('events.register.another') }}
            </button>
        </div>

        <!-- ===== Form ===== -->
        <form v-else-if="canRegister" novalidate @submit.prevent="submit">
            <!-- Header -->
            <div class="relative isolate overflow-hidden bg-slate-900 text-white px-6 sm:px-10 pt-8 pb-7">
                <div class="absolute -top-24 -right-16 w-72 h-72 rounded-full blur-3xl -z-10" :class="waitlist ? 'bg-orange-500/30' : 'bg-[#00AEEF]/30'"></div>
                <div class="absolute -bottom-28 -left-10 w-64 h-64 rounded-full bg-[#F6A240]/20 blur-3xl -z-10"></div>
                <div class="flex flex-col lg:flex-row lg:items-end gap-5 lg:gap-10">
                    <div class="flex-1 min-w-0">
                        <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 ring-1 ring-white/15 text-xs font-bold text-white/90">
                            <component :is="waitlist ? Hourglass : Ticket" class="w-3.5 h-3.5" :class="waitlist ? 'text-orange-300' : 'text-[#F6A240]'" />
                            {{ t(waitlist ? 'events.register.waitlist_title' : 'events.register.title') }}
                        </span>
                        <h2 class="mt-3 text-2xl md:text-3xl font-black leading-tight">{{ eventTitle }}</h2>
                        <p class="mt-2 text-white/70 leading-relaxed">{{ t(waitlist ? 'events.register.waitlist_text' : 'events.register.subtitle') }}</p>
                    </div>
                    <ul class="flex flex-wrap lg:flex-col gap-x-5 gap-y-2 text-sm text-white/80 lg:max-w-[16rem]">
                        <li class="flex items-center gap-2"><CalendarDays class="w-4 h-4 text-[#00AEEF] flex-shrink-0" /><span class="first-letter:uppercase">{{ dateRange(event, locale) }}</span></li>
                        <li v-if="event.location" class="flex items-center gap-2 min-w-0"><MapPin class="w-4 h-4 text-[#00AEEF] flex-shrink-0" /><span class="truncate">{{ event.location }}</span></li>
                    </ul>
                </div>
                <!-- Progress of the required fields -->
                <div class="mt-6">
                    <div class="flex items-center justify-between text-xs font-bold text-white/70 mb-2">
                        <span>{{ t('events.register.progress') }}</span>
                        <span class="tabular-nums" :class="progress.done === progress.total && 'text-emerald-300'">{{ progress.done }} / {{ progress.total }}</span>
                    </div>
                    <div class="h-1.5 rounded-full bg-white/10 overflow-hidden" role="progressbar" :aria-valuenow="progress.done" aria-valuemin="0" :aria-valuemax="progress.total"
                        :aria-label="t('events.register.progress')">
                        <div class="h-full rounded-full transition-all duration-500"
                            :class="progress.done === progress.total ? 'bg-emerald-400' : 'bg-gradient-to-r from-[#00AEEF] to-[#F6A240]'"
                            :style="{ width: `${(progress.done / progress.total) * 100}%` }"></div>
                    </div>
                </div>
            </div>

            <div class="px-5 sm:px-10 pt-8 pb-2">
                <!-- Something to fix after a send -->
                <div v-if="tried && errorCount" class="mb-8 rounded-2xl bg-red-50 border border-red-100 px-4 py-3.5 text-sm text-red-700 flex items-start gap-3" role="alert">
                    <AlertCircle class="w-5 h-5 flex-shrink-0" />
                    <span>{{ t('events.register.error_summary') }}</span>
                </div>

                <!-- 1. About you -->
                <section class="relative sm:pl-14 pb-10" aria-labelledby="reg-sec-1">
                    <span v-if="event.questions?.length" class="hidden sm:block absolute left-[1.1875rem] top-12 bottom-2 w-px bg-gradient-to-b from-slate-200 to-slate-100" aria-hidden="true"></span>
                    <h3 id="reg-sec-1" :class="sectionCls"><span :class="stepCls(sectionDone.you)">
                        <Check v-if="sectionDone.you" class="w-4 h-4" stroke-width="3" /><template v-else>1</template></span>{{ t('events.register.section_you') }}</h3>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
                        <div class="sm:col-span-2">
                            <label for="reg-name" :class="labelCls">{{ t('events.register.name') }} <span :class="starCls">*</span></label>
                            <div class="relative">
                                <User :class="iconCls" />
                                <input id="reg-name" v-model="form.name" autocomplete="name" maxlength="120" :aria-invalid="!!errors.name" :aria-describedby="errors.name ? 'reg-name-err' : undefined"
                                    :class="[inputCls, 'pl-11 pr-11', errors.name && errCls]" @input="errors.name = ''" />
                                <CheckCircle2 v-if="valid.name" :class="okCls" />
                            </div>
                            <p v-if="errors.name" id="reg-name-err" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors.name }}</p>
                        </div>
                        <fieldset class="sm:col-span-2" :aria-invalid="!!errors.gender">
                            <legend :class="labelCls">{{ t('events.register.gender') }} <span :class="starCls">*</span></legend>
                            <div class="grid grid-cols-3 gap-2 sm:gap-3">
                                <label v-for="g in GENDERS" :key="g" :class="[genderCls(g), 'gap-2 sm:gap-3 px-3 sm:px-4']">
                                    <input v-model="form.gender" type="radio" name="reg-gender" :value="g" class="sr-only" @change="errors.gender = ''" />
                                    <span class="w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition"
                                        :class="form.gender === g ? 'border-[#00AEEF] bg-[#00AEEF]' : 'border-slate-300 bg-white group-hover:border-slate-400'">
                                        <span class="w-2 h-2 rounded-full bg-white transition" :class="form.gender === g ? 'scale-100' : 'scale-0'"></span>
                                    </span>
                                    <span class="font-semibold leading-tight">{{ t(`events.register.${g}`) }}</span>
                                </label>
                            </div>
                            <p v-if="errors.gender" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors.gender }}</p>
                        </fieldset>
                        <div>
                            <label for="reg-email" :class="labelCls">{{ t('events.register.email') }} <span :class="starCls">*</span></label>
                            <div class="relative">
                                <Mail :class="iconCls" />
                                <input id="reg-email" v-model="form.email" type="email" autocomplete="email" maxlength="200" placeholder="name@example.com" aria-required="true"
                                    :aria-invalid="!!errors.email" :aria-describedby="errors.email ? 'reg-email-err' : undefined"
                                    :class="[inputCls, 'pl-11 pr-11', errors.email && errCls]" @input="errors.email = ''" />
                                <CheckCircle2 v-if="valid.email" :class="okCls" />
                            </div>
                            <p v-if="errors.email" id="reg-email-err" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors.email }}</p>
                        </div>
                        <div>
                            <label for="reg-phone" :class="labelCls">{{ t('events.register.phone') }} <span :class="starCls">*</span></label>
                            <div class="relative">
                                <Phone :class="iconCls" />
                                <input id="reg-phone" v-model="form.phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="40" placeholder="012 345 678" aria-required="true"
                                    :aria-invalid="!!errors.phone" :aria-describedby="errors.phone ? 'reg-phone-err' : undefined"
                                    :class="[inputCls, 'pl-11 pr-11', errors.phone && errCls]" @input="errors.phone = ''" @blur="tidyPhone" />
                                <CheckCircle2 v-if="valid.phone" :class="okCls" />
                            </div>
                            <p v-if="errors.phone" id="reg-phone-err" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors.phone }}</p>
                            <p v-else-if="phoneInfo.ok" class="mt-2 text-xs font-semibold text-emerald-600">{{ phoneInfo.operator }} · {{ phoneInfo.phone }}</p>
                            <p v-else class="mt-2 text-xs text-slate-400">{{ t('events.register.phone_hint') }}</p>
                        </div>
                        <div>
                            <label for="reg-org" :class="labelCls">{{ t('events.register.organisation') }} <span :class="starCls">*</span></label>
                            <div class="relative">
                                <Building2 :class="iconCls" />
                                <input id="reg-org" v-model="form.organisation" autocomplete="organization" maxlength="150" :placeholder="t('events.register.organisation_hint')" aria-required="true"
                                    :aria-invalid="!!errors.organisation" :aria-describedby="errors.organisation ? 'reg-org-err' : undefined"
                                    :class="[inputCls, 'pl-11 pr-11', errors.organisation && errCls]" @input="errors.organisation = ''" />
                                <CheckCircle2 v-if="valid.organisation" :class="okCls" />
                            </div>
                            <p v-if="errors.organisation" id="reg-org-err" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors.organisation }}</p>
                        </div>
                        <div>
                            <label for="reg-position" :class="labelCls">{{ t('events.register.position') }} <span :class="optionalCls">{{ t('events.register.optional') }}</span></label>
                            <div class="relative">
                                <Briefcase :class="iconCls" />
                                <input id="reg-position" v-model="form.position" autocomplete="organization-title" maxlength="150" :placeholder="t('events.register.position_hint')"
                                    :aria-invalid="!!errors.position" :aria-describedby="errors.position ? 'reg-position-err' : undefined"
                                    :class="[inputCls, 'pl-11 pr-11', errors.position && errCls]" @input="errors.position = ''" />
                                <CheckCircle2 v-if="valid.position" :class="okCls" />
                            </div>
                            <p v-if="errors.position" id="reg-position-err" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors.position }}</p>
                        </div>
                    </div>
                </section>

                <!-- 2. The event's own questions -->
                <section v-if="event.questions?.length" class="relative sm:pl-14 pb-10" aria-labelledby="reg-sec-2">
                    <h3 id="reg-sec-2" :class="sectionCls"><span :class="stepCls(sectionDone.more)">
                        <Check v-if="sectionDone.more" class="w-4 h-4" stroke-width="3" /><template v-else>2</template></span>{{ t('events.register.section_more') }}</h3>
                    <div class="space-y-7">
                        <div v-for="q in event.questions" :key="q.id">
                            <!-- One answer from a list (with an optional "Other"), or Yes / No -->
                            <fieldset v-if="q.type === 'choice' || q.type === 'yesno'" :aria-invalid="!!errors[`q_${q.id}`]">
                                <legend :class="[labelCls, 'w-full']">
                                    {{ pick(q.label, locale) }}
                                    <span v-if="q.required" :class="starCls">*</span>
                                    <span v-else :class="optionalCls">{{ t('events.register.optional') }}</span>
                                </legend>
                                <div class="grid gap-3" :class="choiceCols(q)">
                                    <label v-for="o in optionsOf(q)" :key="o.id" :class="optionCls(q, o.id)">
                                        <input v-model="form.answers[q.id]" type="radio" :name="`reg-q-${q.id}`" :value="o.id" class="sr-only"
                                            @change="errors[`q_${q.id}`] = ''" />
                                        <span class="w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition"
                                            :class="form.answers[q.id] === o.id ? 'border-[#00AEEF] bg-[#00AEEF]' : 'border-slate-300 bg-white group-hover:border-slate-400'">
                                            <span class="w-2 h-2 rounded-full bg-white transition" :class="form.answers[q.id] === o.id ? 'scale-100' : 'scale-0'"></span>
                                        </span>
                                        <span class="font-semibold leading-snug">{{ o.text }}</span>
                                    </label>
                                </div>

                                <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0 -translate-y-1">
                                    <!-- "Other": write the answer -->
                                    <div v-if="q.type === 'choice' && form.answers[q.id] === 'other'" :class="revealCls">
                                        <label :for="`reg-q-${q.id}-other`" :class="labelCls">{{ t('events.register.other_write') }} <span :class="starCls">*</span></label>
                                        <input :id="`reg-q-${q.id}-other`" v-model="form.answers[`${q.id}_other`]" maxlength="500"
                                            :aria-invalid="!!errors[`q_${q.id}_other`]"
                                            :class="[inputCls, '!bg-white', errors[`q_${q.id}_other`] && errCls]" @input="errors[`q_${q.id}_other`] = ''" />
                                        <p v-if="errors[`q_${q.id}_other`]" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors[`q_${q.id}_other`] }}</p>
                                    </div>
                                    <!-- Yes: the extra boxes -->
                                    <div v-else-if="q.type === 'yesno' && q.follow?.length && form.answers[q.id] === 'yes'"
                                        :class="[revealCls, 'grid grid-cols-1 gap-4', q.follow.length > 1 && 'sm:grid-cols-2']">
                                        <div v-for="(x, fi) in q.follow" :key="fi">
                                            <label :for="`reg-q-${q.id}-f${fi}`" :class="labelCls">
                                                {{ pick(x.label, locale) }}
                                                <span v-if="x.required" :class="starCls">*</span>
                                                <span v-else :class="optionalCls">{{ t('events.register.optional') }}</span>
                                            </label>
                                            <input :id="`reg-q-${q.id}-f${fi}`" v-model="form.answers[`${q.id}_f${fi}`]" maxlength="500"
                                                :aria-invalid="!!errors[`q_${q.id}_f${fi}`]"
                                                :class="[inputCls, '!bg-white', errors[`q_${q.id}_f${fi}`] && errCls]" @input="errors[`q_${q.id}_f${fi}`] = ''" />
                                            <p v-if="errors[`q_${q.id}_f${fi}`]" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors[`q_${q.id}_f${fi}`] }}</p>
                                        </div>
                                    </div>
                                </Transition>
                                <p v-if="errors[`q_${q.id}`]" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors[`q_${q.id}`] }}</p>
                            </fieldset>

                            <!-- Whole number, e.g. Age: digits only, between min and max -->
                            <template v-else-if="q.type === 'number'">
                                <label :for="`reg-q-${q.id}`" :class="labelCls">
                                    {{ pick(q.label, locale) }}
                                    <span v-if="q.required" :class="starCls">*</span>
                                    <span v-else :class="optionalCls">{{ t('events.register.optional') }}</span>
                                </label>
                                <input :id="`reg-q-${q.id}`" v-model="form.answers[q.id]" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off"
                                    :maxlength="String(q.max ?? 100).length" :placeholder="`${q.min ?? 0} – ${q.max ?? 100}`" :aria-invalid="!!errors[`q_${q.id}`]"
                                    :class="[inputCls, 'sm:max-w-[12rem]', errors[`q_${q.id}`] && errCls]"
                                    @input="onNumber(q, $event)" @blur="checkNumber(q)" />
                                <p v-if="errors[`q_${q.id}`]" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors[`q_${q.id}`] }}</p>
                            </template>

                            <!-- Short text -->
                            <template v-else>
                                <label :for="`reg-q-${q.id}`" :class="labelCls">
                                    {{ pick(q.label, locale) }}
                                    <span v-if="q.required" :class="starCls">*</span>
                                    <span v-else :class="optionalCls">{{ t('events.register.optional') }}</span>
                                </label>
                                <input :id="`reg-q-${q.id}`" v-model="form.answers[q.id]" maxlength="500" :aria-invalid="!!errors[`q_${q.id}`]"
                                    :class="[inputCls, errors[`q_${q.id}`] && errCls]" @input="errors[`q_${q.id}`] = ''" />
                                <p v-if="errors[`q_${q.id}`]" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors[`q_${q.id}`] }}</p>
                            </template>
                        </div>
                    </div>
                </section>

                <!-- Bots fill in every field; people never see this one. -->
                <div class="absolute -left-[9999px] w-px h-px overflow-hidden" aria-hidden="true">
                    <label for="reg-website">Website</label>
                    <input id="reg-website" v-model="form.website" tabindex="-1" autocomplete="off" />
                </div>

                <!-- Consent -->
                <label class="group flex items-start gap-3.5 rounded-2xl border p-4 sm:p-5 cursor-pointer transition has-[input:focus-visible]:ring-4 has-[input:focus-visible]:ring-[#00AEEF]/20"
                    :class="errors.consent ? 'border-red-300 bg-red-50/50' : form.consent ? 'border-[#00AEEF]/40 bg-sky-50/60' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'">
                    <input v-model="form.consent" type="checkbox" class="sr-only" @change="errors.consent = ''" />
                    <span class="mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition"
                        :class="form.consent ? 'bg-[#00AEEF] border-[#00AEEF] text-white' : 'bg-white border-slate-300 group-hover:border-slate-400'">
                        <Check v-if="form.consent" class="w-3.5 h-3.5" stroke-width="3.5" />
                    </span>
                    <span class="text-sm text-slate-600 leading-relaxed">{{ t('events.register.consent') }}</span>
                </label>
                <p v-if="errors.consent" :class="errTextCls"><AlertCircle class="w-4 h-4 flex-shrink-0" />{{ errors.consent }}</p>

                <p v-if="message" class="mt-5 rounded-2xl bg-red-50 border border-red-100 px-4 py-3.5 text-sm text-red-700 flex items-start gap-3" role="alert">
                    <AlertCircle class="w-5 h-5 flex-shrink-0" /> {{ message }}
                </p>
                <p v-if="disabled" class="mt-5 rounded-2xl bg-amber-50 border border-amber-100 px-4 py-3.5 text-sm text-amber-800">{{ t('events.detail.draft') }}</p>
            </div>

            <!-- Footer -->
            <div class="mt-6 px-5 sm:px-10 py-5 bg-slate-50/80 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center gap-4 sm:justify-between">
                <p class="flex items-start sm:items-center gap-2 text-xs text-slate-500 leading-relaxed sm:max-w-xs">
                    <ShieldCheck class="w-4 h-4 text-emerald-500 flex-shrink-0" /> {{ t('events.register.privacy') }}
                </p>
                <button type="submit" :disabled="sending || disabled"
                    class="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl text-white font-black text-base shadow-btn transition hover:-translate-y-0.5 hover:shadow-btn-hover disabled:opacity-60 disabled:hover:translate-y-0 focus:outline-none focus-visible:ring-4"
                    :class="waitlist ? 'bg-orange-500 focus-visible:ring-orange-200' : 'bg-[#F6A240] hover:bg-[#f39a2f] focus-visible:ring-orange-200'">
                    <Loader2 v-if="sending" class="w-5 h-5 animate-spin" />
                    {{ sending ? t('events.register.sending') : t(waitlist ? 'events.register.submit_waitlist' : 'events.register.submit') }}
                    <ArrowRight v-if="!sending" class="w-5 h-5 group-hover:translate-x-0.5 transition" />
                </button>
            </div>
        </form>

        <!-- ===== No registration ===== -->
        <div v-else class="bg-slate-50 p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center gap-5">
            <span class="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center flex-shrink-0 text-slate-400">
                <component :is="closedInfo.icon" class="w-6 h-6" />
            </span>
            <div class="flex-1">
                <h2 class="text-xl font-black text-slate-900">{{ closedInfo.title }}</h2>
                <p class="mt-1 text-slate-600">{{ closedInfo.text }}</p>
            </div>
            <router-link v-if="state === 'none'" to="/contact" class="px-5 py-3 rounded-2xl bg-white border border-slate-200 font-bold text-slate-700 hover:border-[#00AEEF] hover:text-[#00AEEF] transition text-center">
                {{ t('events.register.contact') }}
            </router-link>
            <a v-else-if="state === 'full'" :href="facebook.url.value" target="_blank" rel="noopener noreferrer"
                class="px-5 py-3 rounded-2xl bg-[#1877F2] text-white font-bold hover:brightness-110 transition inline-flex items-center justify-center gap-2">
                <FacebookIcon class="w-4 h-4" /> {{ t('events.list.follow') }}
            </a>
        </div>
    </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
    AlertCircle, ArrowRight, Briefcase, Building2, CalendarCheck, CalendarDays, CalendarPlus, CalendarX, Camera, Check, CheckCircle2, Download, Hourglass, Info, Loader2,
    ImageDown, Mail, MapPin, Phone, ScanLine, ShieldCheck, Ticket, User, UserPlus, Users,
} from 'lucide-vue-next'
import FacebookIcon from '@/components/common/FacebookIcon.vue'
import { useFacebook } from '@/composables/useFacebook'
import { register } from '@/services/eventsApi'
import { khMobile } from '@/services/phone'
import { dateRange, pick } from './events'
import { qrImage, saveTicket } from './ticket'

const props = defineProps({
    event: { type: Object, required: true },
    calendar: { type: Object, required: true }, // { google: url, ics: () => void }
    disabled: { type: Boolean, default: false }, // preview of a draft: the form can't be sent
})
const emit = defineEmits(['registered', 'refresh'])
const { t, locale } = useI18n()
const facebook = useFacebook()

const labelCls = 'flex items-center gap-1 text-sm font-bold text-slate-800 mb-2'
const starCls = 'text-red-500'
const optionalCls = 'ml-auto pl-2 text-xs font-medium text-slate-400'
const inputCls = 'w-full h-12 rounded-xl border border-slate-200 bg-slate-50/60 px-4 text-base text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:outline-none focus:border-[#00AEEF] focus:ring-4 focus:ring-[#00AEEF]/15 transition'
const iconCls = 'absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-slate-400 pointer-events-none'
const okCls = 'absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-500 pointer-events-none'
const errCls = '!border-red-400 !bg-red-50/40 ring-4 ring-red-100'
const errTextCls = 'mt-2 flex items-center gap-1.5 text-sm font-medium text-red-600'
const revealCls = 'mt-3 rounded-2xl bg-sky-50/70 border border-sky-100 p-4'
const sectionCls = 'flex items-center gap-3 text-lg font-black text-slate-900 mb-5 sm:-ml-14'
const calBtn = 'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-bold text-slate-700 hover:border-[#00AEEF] hover:text-[#00AEEF] transition'
const stepCls = (ok) => [
    'w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-black flex-shrink-0 transition',
    ok ? 'bg-emerald-500 text-white shadow-sm' : 'bg-sky-50 text-[#00AEEF] ring-1 ring-sky-100',
]
const optionCls = (q, value) => [
    'group flex items-center gap-3 rounded-xl border px-4 min-h-12 py-3 cursor-pointer select-none transition has-[input:focus-visible]:ring-4 has-[input:focus-visible]:ring-[#00AEEF]/20',
    form.answers[q.id] === value ? 'border-[#00AEEF] bg-sky-50 text-slate-900 shadow-xs'
        : errors[`q_${q.id}`] ? 'border-red-300 bg-red-50/40 text-slate-700' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
]

const eventTitle = computed(() => pick(props.event.title, props.event.title?.[locale.value] ? locale.value : 'en'))

const state = computed(() => props.event.registration?.state)
const canRegister = computed(() => ['open', 'waitlist'].includes(state.value))
const waitlist = computed(() => state.value === 'waitlist')

const closedInfo = computed(() => {
    const s = state.value
    const k = { full: 'full', closed: 'closed', past: 'past' }[s] || 'none'
    const icon = { full: Users, closed: CalendarX, past: CalendarCheck }[s] || Info
    return { icon, title: t(`events.register.${k}_title`), text: t(`events.register.${k}_text`) }
})

// The sign-up is remembered on this device, so coming back shows the code again.
const storeKey = computed(() => `pss_event_${props.event.slug}`)
const readDone = () => {
    try {
        return JSON.parse(localStorage.getItem(storeKey.value) || 'null')
    } catch {
        return null
    }
}
const done = ref(readDone())

// The ticket: QR code on the page, and a picture to save on the phone.
const qr = ref('')
watch(() => done.value?.code, async (code) => { qr.value = code ? await qrImage(code, 480) : '' }, { immediate: true })
const saving = ref(false)
async function downloadTicket() {
    saving.value = true
    try {
        await saveTicket(props.event.ticketStyle, done.value.code, {
            label: t(done.value.status === 'waitlist' ? 'events.register.done_waitlist_title' : 'events.register.ticket'),
            title: eventTitle.value,
            date: dateRange(props.event, locale.value),
            place: props.event.location,
            name: done.value.name,
            codeLabel: t('events.register.code'),
            hint: t('events.register.ticket_hint'),
            waitlist: done.value.status === 'waitlist',
        })
    } finally {
        saving.value = false
    }
}

const blank = () => ({ name: '', gender: '', phone: '', email: '', organisation: '', position: '', answers: {}, consent: false, website: '' })
const GENDERS = ['male', 'female', 'other']
const form = reactive(blank())
const errors = reactive({})
const message = ref('')
const sending = ref(false)
const tried = ref(false)

const MESSAGES = { required: 'events.register.required', invalid: 'events.register.invalid_phone', too_long: 'events.register.required' }

const filled = (v) => !!(v || '').trim()
// Cambodian mobile numbers only (Cellcard, Smart, Metfone, Seatel): see src/services/phone.js.
const phoneOk = (v) => khMobile(v).ok
const phoneInfo = computed(() => khMobile(form.phone))
function tidyPhone() {
    if (phoneInfo.value.ok) form.phone = phoneInfo.value.phone
    else if (form.phone.trim()) errors.phone = t('events.register.invalid_phone')
}

// Number questions (e.g. Age): only digits can be typed, so no text and no minus sign.
const rangeText = (q) => t('events.register.number_range', { min: q.min ?? 0, max: q.max ?? 100 })
const numberOk = (q, v) => /^\d+$/.test(v) && Number(v) >= (q.min ?? 0) && Number(v) <= (q.max ?? 100)
function onNumber(q, e) {
    const clean = e.target.value.replace(/\D/g, '')
    if (clean !== e.target.value) e.target.value = clean
    form.answers[q.id] = clean
    errors[`q_${q.id}`] = ''
}
function checkNumber(q) {
    const v = (form.answers[q.id] || '').trim()
    if (v && !numberOk(q, v)) errors[`q_${q.id}`] = rangeText(q)
}
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
const valid = computed(() => ({
    name: filled(form.name),
    phone: phoneOk(form.phone),
    email: filled(form.email) && emailOk(form.email),
    organisation: filled(form.organisation),
    position: filled(form.position),
}))
const genderCls = (g) => [
    'group flex items-center rounded-xl border min-h-12 py-3 cursor-pointer select-none transition has-[input:focus-visible]:ring-4 has-[input:focus-visible]:ring-[#00AEEF]/20',
    form.gender === g ? 'border-[#00AEEF] bg-sky-50 text-slate-900 shadow-xs'
        : errors.gender ? 'border-red-300 bg-red-50/40 text-slate-700' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
]

const optionsOf = (q) => q.type === 'yesno'
    ? [{ id: 'yes', text: t('events.register.yes') }, { id: 'no', text: t('events.register.no') }]
    : [...(q.options || []).map((o) => ({ id: o.id, text: pick(o.label, locale.value) })), ...(q.other ? [{ id: 'other', text: t('events.register.other') }] : [])]
// Two short answers (Yes / No) stay side by side, even on a phone; other lists stack on a phone
// and use two or three columns on larger screens (e.g. Male / Female / Other).
const choiceCols = (q) => {
    const opts = optionsOf(q)
    if (opts.length === 2 && opts.every((o) => o.text.length <= 14)) return 'grid-cols-2'
    return ['grid-cols-1', opts.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2']
}

/** Every required answer, as [done?], so the header can show how far along the form is. */
const requiredChecks = computed(() => {
    const you = [valid.value.name, !!form.gender, valid.value.email, valid.value.phone, valid.value.organisation]
    const more = []
    for (const q of props.event.questions || []) {
        const a = form.answers[q.id]
        if (q.required) more.push(filled(a))
        if (q.type === 'number' && filled(a)) more.push(numberOk(q, a.trim()))
        if (q.type === 'choice' && a === 'other') more.push(filled(form.answers[`${q.id}_other`]))
        if (q.type === 'yesno' && a === 'yes') (q.follow || []).forEach((x, i) => x.required && more.push(filled(form.answers[`${q.id}_f${i}`])))
    }
    return { you, more, consent: form.consent }
})
const progress = computed(() => {
    const all = [...requiredChecks.value.you, ...requiredChecks.value.more, requiredChecks.value.consent]
    return { done: all.filter(Boolean).length, total: all.length }
})
const sectionDone = computed(() => ({
    you: requiredChecks.value.you.every(Boolean),
    more: requiredChecks.value.more.every(Boolean) && (props.event.questions || []).some((q) => filled(form.answers[q.id])),
}))
const errorCount = computed(() => Object.values(errors).filter(Boolean).length)

function check() {
    for (const k of Object.keys(errors)) errors[k] = ''
    if (!form.name.trim()) errors.name = t('events.register.required')
    if (!form.gender) errors.gender = t('events.register.required')
    if (!form.organisation.trim()) errors.organisation = t('events.register.required')
    if (!form.phone.trim()) errors.phone = t('events.register.required')
    else if (!phoneOk(form.phone)) errors.phone = t('events.register.invalid_phone')
    if (!form.email.trim()) errors.email = t('events.register.required')
    else if (!emailOk(form.email)) errors.email = t('events.register.invalid_email')
    for (const q of props.event.questions || []) {
        if (q.required && !(form.answers[q.id] || '').trim()) errors[`q_${q.id}`] = t('events.register.required')
        if (q.type === 'number' && (form.answers[q.id] || '').trim() && !numberOk(q, form.answers[q.id].trim())) errors[`q_${q.id}`] = rangeText(q)
        if (q.type === 'choice' && form.answers[q.id] === 'other' && !(form.answers[`${q.id}_other`] || '').trim()) {
            errors[`q_${q.id}_other`] = t('events.register.required')
        }
        if (q.type === 'yesno' && form.answers[q.id] === 'yes') {
            ;(q.follow || []).forEach((x, i) => {
                if (x.required && !(form.answers[`${q.id}_f${i}`] || '').trim()) errors[`q_${q.id}_f${i}`] = t('events.register.required')
            })
        }
    }
    if (!form.consent) errors.consent = t('events.register.consent_required')
    return !Object.values(errors).some(Boolean)
}

async function focusFirstError() {
    await nextTick() // the error marks must be on the page first
    let first = document.querySelector('#register [aria-invalid="true"], #register input[type=checkbox]:not(:checked)')
    if (first?.tagName === 'FIELDSET') first = first.querySelector('input')
    if (first) {
        first.focus({ preventScroll: true })
        ;(first.closest('fieldset, label, div') || first).scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
}

async function submit() {
    message.value = ''
    tried.value = true
    if (!check()) return focusFirstError()
    sending.value = true
    try {
        const res = await register(props.event.slug, { ...form, lang: locale.value })
        done.value = { status: res.status, code: res.code, name: form.name.trim() }
        try { localStorage.setItem(storeKey.value, JSON.stringify(done.value)) } catch { /* private mode */ }
        Object.assign(form, blank())
        tried.value = false
        emit('registered', res)
        document.getElementById('register')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (err) {
        if (err.status === 400 && err.errors) {
            for (const [k, v] of Object.entries(err.errors)) {
                const nq = v === 'range' && (props.event.questions || []).find((q) => `q_${q.id}` === k)
                errors[k] = nq ? rangeText(nq) : k === 'email' && v === 'invalid' ? t('events.register.invalid_email') : k === 'consent' ? t('events.register.consent_required') : t(MESSAGES[v] || MESSAGES.required)
            }
            focusFirstError()
        } else if (err.status === 409) {
            message.value = err.data?.code === 'already' ? t('events.register.already') : t('events.register.closed_now')
            if (err.data?.code !== 'already') emit('refresh')
        } else if (err.status === 429) {
            message.value = t('events.register.rate')
        } else {
            message.value = t('events.register.error')
        }
    } finally {
        sending.value = false
    }
}

function reset() {
    done.value = null
    try { localStorage.removeItem(storeKey.value) } catch { /* ignore */ }
    emit('refresh')
}
</script>
