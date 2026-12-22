import './assets/main.css'
import './assets/rich-text.css'

import { createApp } from 'vue'
import i18n from './i18n'

import App from './App.vue'
import router from './router'
import { initContent, asset } from './content'

const app = createApp(App)

app.use(i18n);
app.use(router)

// $asset(url) in templates: shows an image/document replaced in the admin, if any.
app.config.globalProperties.$asset = asset

// Apply page text and images edited in the admin, then show the site.
initContent().finally(() => app.mount('#app'))
