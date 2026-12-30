import { createI18n } from 'vue-i18n'

import en from './en.json'
import kh from './kh.json'
import fr from './fr.json'

// The language the visitor chose before; otherwise the one of a shared link (?lang=kh).
const shared = new URLSearchParams(window.location.search).get('lang') || ''
const firstLocale = localStorage.getItem('lang') || (['en', 'kh', 'fr'].includes(shared) ? shared : 'en')

const i18n = createI18n({
  legacy: false, // important for Vue 3 Composition API
  locale: firstLocale,
  fallbackLocale: 'en',
  messages: {
    en,
    kh,
    fr,
  },
})

export default i18n
