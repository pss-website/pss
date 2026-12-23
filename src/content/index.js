// Editable website content.
//
// Text: every page reads its text from src/i18n/*.json. Edits made in /admin/content are
// stored by the API and applied on top of those built-in texts here, at startup.
// Images/documents: every file under src/assets/images and src/assets/doc can be replaced
// in the admin. Templates show files through $asset(url), which returns the replacement
// when there is one and the built-in file otherwise.
//
// If the API can't be reached the site simply shows the built-in content.
import { reactive } from 'vue'
import i18n from '@/i18n'
import { API_URL, request } from '@/services/api'
import en from '@/i18n/en.json'
import fr from '@/i18n/fr.json'
import kh from '@/i18n/kh.json'

export const LOCALES = ['en', 'fr', 'kh']
const CACHE_KEY = 'pss_content_cache'

// ---------- assets ----------

// Files not used by any page are excluded, so they aren't added to the build or shown in the admin.
const files = import.meta.glob(
  [
    '/src/assets/images/**/*',
    '/src/assets/doc/**/*',
    '!/src/assets/images/bg_hero 1.png',
    '!/src/assets/images/home_about_pss.png',
    '!/src/assets/images/partners/banks/BANK (6).png',
    '!/src/assets/images/partners/banks/DL_Logo_H_Color_RGB.jpg',
    '!/src/assets/images/staffs/SOURSDEY.jpg',
  ],
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
)

/** Every replaceable file: { key: 'images/staffs/BUNNA.png', url: <built-in url> } */
export const ASSETS = Object.entries(files)
  .map(([p, url]) => ({ key: p.replace('/src/assets/', ''), url }))
  .sort((a, b) => a.key.localeCompare(b.key))

const keyByUrl = new Map(ASSETS.map((a) => [a.url, a.key]))
const urlByKey = new Map(ASSETS.map((a) => [a.key, a.url]))

/** Replaced files: asset key -> uploaded file name. Reactive, so pages update when it changes. */
/** Website switches set in the admin (blog, events, getInvolved: show their links and pages). */
export const siteSettings = reactive({ blog: false, events: false, getInvolved: false })

export const media = reactive({})

export const mediaUrl = (file) => `${API_URL}/media/${encodeURIComponent(file)}`

/** Current URL for a built-in asset URL (the replacement if there is one). */
export function asset(url) {
  const key = keyByUrl.get(url)
  const file = key && media[key]
  return file ? mediaUrl(file) : url
}

/** URL for a built-in asset key ('images/staffs/BUNNA.png'), honouring replacements. */
export const assetByKey = (key) => asset(urlByKey.get(key) || '')

/** URL for a list item's image: { asset: key } (built-in file) or { file } (uploaded). */
export function imageUrl(image) {
  if (image?.file) return mediaUrl(image.file)
  if (image?.asset) return assetByKey(image.asset)
  return ''
}

/** Lists edited in the admin (team members, partners): list id -> items. Missing = built-in list. */
export const lists = reactive({})

// ---------- text ----------

// vue-i18n treats { } @ | as syntax. Admin text is plain text, so escape them as literals.
export const toMessage = (text) => text.replace(/[{}@|]/g, (c) => `{'${c}'}`)
// Built-in messages use {'...'} literals (e.g. emails); show them as plain text in the admin.
export const fromMessage = (msg) => String(msg).replace(/\{'([^']*)'\}/g, '$1')

// Snapshot of the built-in messages, taken before any edits are applied.
const clone = (obj) => JSON.parse(JSON.stringify(obj))
const builtIn = { en: clone(en), fr: clone(fr), kh: clone(kh) }

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object') flatten(v, key, out)
    else out[key] = fromMessage(v)
  }
  return out
}

/** Built-in texts as plain text: { en: { 'home.hero.title': '...' }, fr: {...}, kh: {...} } */
export const defaultTexts = Object.fromEntries(LOCALES.map((l) => [l, flatten(builtIn[l])]))

const ALLOWED_TAGS = new Set(['A', 'B', 'STRONG', 'EM', 'I', 'U', 'BR', 'SPAN', 'P'])
const SAFE_HREF = /^(https?:|mailto:|tel:|\/|#)/i

// A few texts are shown as HTML (e.g. links in the About intro). Keep only simple, safe markup.
function sanitize(html) {
  if (!html.includes('<')) return html
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const clean = (node) => {
    for (const el of [...node.children]) {
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') {
        el.remove()
        continue
      }
      if (!ALLOWED_TAGS.has(el.tagName)) {
        el.replaceWith(doc.createTextNode(el.textContent))
        continue
      }
      for (const attr of [...el.attributes]) {
        const name = attr.name.toLowerCase()
        const ok =
          name === 'style' ||
          (el.tagName === 'A' && name === 'href' && SAFE_HREF.test(attr.value.trim())) ||
          (el.tagName === 'A' && (name === 'target' || name === 'rel'))
        if (!ok) el.removeAttribute(attr.name)
      }
      clean(el)
    }
  }
  clean(doc.body)
  return doc.body.innerHTML
}

function setPath(obj, key, value) {
  const parts = key.split('.')
  let node = obj
  for (const part of parts.slice(0, -1)) {
    if (!node[part] || typeof node[part] !== 'object') node[part] = {}
    node = node[part]
  }
  node[parts.at(-1)] = value
}

/** Current edits, as plain text: { en: { key: value } , ... } */
export const textOverrides = reactive(Object.fromEntries(LOCALES.map((l) => [l, {}])))

function apply(data) {
  for (const l of LOCALES) {
    const overrides = data?.texts?.[l] || {}
    const messages = clone(builtIn[l])
    for (const [key, value] of Object.entries(overrides)) setPath(messages, key, toMessage(sanitize(value)))
    i18n.global.setLocaleMessage(l, messages)
    textOverrides[l] = { ...overrides }
  }
  for (const k of Object.keys(media)) delete media[k]
  Object.assign(media, data?.media || {})
  for (const k of Object.keys(lists)) delete lists[k]
  Object.assign(lists, data?.lists || {})
  siteSettings.blog = !!data?.settings?.blog
  siteSettings.events = !!data?.settings?.events
  siteSettings.getInvolved = !!data?.settings?.getInvolved
}

// ---------- loading ----------

export async function refreshContent() {
  const data = await request('/content')
  apply(data)
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data))
  } catch {
    /* storage full or disabled */
  }
  return data
}

/**
 * Applies the last known content immediately (from this browser's cache), then fetches the
 * latest. On a first visit (no cache) it waits up to `waitMs` so visitors don't see the
 * built-in text flash and change.
 */
export async function initContent({ waitMs = 1500 } = {}) {
  let cached = null
  try {
    cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
  } catch {
    /* ignore a broken cache */
  }
  if (cached) apply(cached)

  const fresh = refreshContent().catch(() => {})
  if (!cached) await Promise.race([fresh, new Promise((r) => setTimeout(r, waitMs))])
}

// ---------- admin ----------

export const contentAdmin = {
  saveTexts: (token, changes) => request('/admin/content', { token, method: 'PUT', json: { changes } }),
  setGetInvolved: (token, enabled) => request('/admin/settings/get-involved', { token, method: 'PUT', json: { enabled } }),
  uploadMedia: (token, key, file) => {
    const body = new FormData()
    body.append('key', key)
    body.append('file', file)
    return request('/admin/media', { token, method: 'POST', body })
  },
  uploadImage: (token, file) => {
    const body = new FormData()
    body.append('file', file)
    return request('/admin/uploads', { token, method: 'POST', body }).then((d) => d.file)
  },
  uploadDocument: (token, file) => {
    const body = new FormData()
    body.append('file', file)
    return request('/admin/uploads?type=document', { token, method: 'POST', body }).then((d) => d.file)
  },
  saveList: (token, id, items) => request(`/admin/lists/${id}`, { token, method: 'PUT', json: { items } }),
  restoreList: (token, id) => request(`/admin/lists/${id}`, { token, method: 'DELETE' }),
  restoreMedia: (token, key) =>
    request(`/admin/media?key=${encodeURIComponent(key)}`, { token, method: 'DELETE' }),
}
