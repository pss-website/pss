// Link previews for Facebook, Telegram, WhatsApp, etc.
//
// Those services read the page's HTML without running JavaScript, so they cannot see what the
// website shows. The web server (deploy/Caddyfile) sends them here instead:
//   GET /api/share/page/<website path>        a small page with the title, text and image tags
//   GET /api/share/image/<kind>/<id>.jpg      the picture (1200 x 630), drawn from the job,
//                                             post or event: title, date, place and cover photo
// Only what is public on the website is used. ?lang=kh or ?lang=fr picks the language.
import express from 'express'
import sharp from 'sharp'
import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { blogEnabled, PUBLIC_WHERE as PUBLIC_POST } from './blog.js'
import { eventsEnabled, PUBLIC_WHERE as PUBLIC_EVENT } from './events.js'

const ASSETS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'assets')
const asset = (...p) => path.join(ASSETS, ...p)
const SITE = 'Promoting Skills for Success'
const WIDTH = 1200
const HEIGHT = 630
const DESIGN = 2 // raise it after changing the design, so services fetch the new pictures

const LANGS = ['en', 'kh', 'fr']
const DATE_LOCALES = { en: 'en-GB', kh: 'km-KH', fr: 'fr-FR' }
const TEXT = {
  en: {
    hiring: "We're hiring", news: 'News', event: 'Event', before: 'Apply before',
    types: { full_time: 'Full-time', part_time: 'Part-time', contract: 'Contract', internship: 'Internship', volunteer: 'Volunteer' },
    site: ['PSS Cambodia', SITE, 'Empowering Cambodian youth through skills and digital education.'],
    careers: ['Careers', 'Join our team', 'Explore open positions at PSS and help us empower Cambodian youth.'],
    blog: ['News', 'News from PSS Cambodia', 'Stories, activities and workshops from PSS Cambodia.'],
    events: ['Events', 'Events at PSS Cambodia', 'See our upcoming events and register online.'],
  },
  kh: {
    hiring: 'ជ្រើសរើសបុគ្គលិក', news: 'ព័ត៌មាន', event: 'ព្រឹត្តិការណ៍', before: 'ដាក់ពាក្យមុន',
    types: { full_time: 'ពេញម៉ោង', part_time: 'ក្រៅម៉ោង', contract: 'កិច្ចសន្យា', internship: 'កម្មសិក្សា', volunteer: 'ស្ម័គ្រចិត្ត' },
    site: ['PSS Cambodia', SITE, 'ផ្តល់អំណាចដល់យុវជនកម្ពុជាតាមរយៈជំនាញ និងការអប់រំឌីជីថល។'],
    careers: ['ការងារ', 'ចូលរួមជាមួយក្រុមរបស់យើង', 'ស្វែងរកឱកាសការងារនៅ PSS ហើយជួយផ្តល់អំណាចដល់យុវជនកម្ពុជា។'],
    blog: ['ព័ត៌មាន', 'ព័ត៌មានពី PSS Cambodia', 'រឿងរ៉ាវ សកម្មភាព និងសិក្ខាសាលារបស់ PSS Cambodia។'],
    events: ['ព្រឹត្តិការណ៍', 'ព្រឹត្តិការណ៍នៅ PSS Cambodia', 'មើលព្រឹត្តិការណ៍ខាងមុខ ហើយចុះឈ្មោះតាមអនឡាញ។'],
  },
  fr: {
    hiring: 'Nous recrutons', news: 'Actualités', event: 'Événement', before: 'Postuler avant le',
    types: { full_time: 'Temps plein', part_time: 'Temps partiel', contract: 'Contrat', internship: 'Stage', volunteer: 'Bénévolat' },
    site: ['PSS Cambodia', SITE, "Donner aux jeunes Cambodgiens les moyens de réussir grâce aux compétences et au numérique."],
    careers: ['Carrières', 'Rejoignez notre équipe', 'Découvrez les postes ouverts chez PSS Cambodia.'],
    blog: ['Actualités', 'Actualités de PSS Cambodia', 'Histoires, activités et ateliers de PSS Cambodia.'],
    events: ['Événements', 'Événements de PSS Cambodia', 'Découvrez nos prochains événements et inscrivez-vous en ligne.'],
  },
}

// ---------- helpers ----------

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const clean = (s) => String(s || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()
const cut = (s, max) => (s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, '')}…`)

function day(ymd, lang) {
  return new Date(`${ymd}T00:00:00Z`).toLocaleDateString(DATE_LOCALES[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}
function dayRange(from, to, lang) {
  if (!to || to === from) return day(from, lang)
  return new Intl.DateTimeFormat(DATE_LOCALES[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`))
}

// ---------- drawing ----------

// Khmer has no spaces between words: mark where a line may break.
const khmerWords = new Intl.Segmenter('km', { granularity: 'word' })
const breakable = (s) =>
  s.replace(/[\u1780-\u17ff]+/g, (run) => [...khmerWords.segment(run)].map((w) => w.segment).join('\u200b'))

// The fonts come with the API (assets/fonts), as the server has none. Naming a file once makes its
// font available to every later text.
const FONT_FILES = ['Poppins-Bold.ttf', 'Poppins-Medium.ttf', 'Battambang-Bold.ttf', 'Battambang-Regular.ttf']
let fontsReady = null
function loadFonts() {
  fontsReady ||= (async () => {
    for (const f of FONT_FILES) await sharp({ text: { text: 'a', fontfile: asset('fonts', f), font: f.split('-')[0] } }).png().toBuffer()
  })().catch((err) => {
    fontsReady = null
    throw err
  })
  return fontsReady
}

async function drawText(text, { size, color, width, bold = true, spacing = 0 }) {
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="${color}">${escape(breakable(text))}</span>`,
      font: `Poppins, Battambang ${bold ? 'Bold' : 'Medium'} ${size}`,
      dpi: 72, rgba: true, spacing, ...(width ? { width, wrap: 'word-char' } : {}),
    },
  }).png().toBuffer({ resolveWithObject: true })
  return { input: data, width: info.width, height: info.height }
}

/** The title as large as fits; a very long one is shortened. */
async function drawTitle(title, width, maxHeight) {
  for (const size of [62, 56, 50, 44, 39, 35]) {
    const t = await drawText(title, { size, color: '#ffffff', width, spacing: Math.round(size * 0.12) })
    if (t.height <= maxHeight && t.width <= width) return t
  }
  for (let max = 140; ; max -= 20) {
    const t = await drawText(cut(title, max), { size: 35, color: '#ffffff', width, spacing: 4 })
    if (t.height <= maxHeight || max <= 40) return t
  }
}

const PHOTO_LEFT = 640
// Wide photos are cropped: around the most striking part, or the middle ('centre').
const photoOf = (file, position = 'attention') =>
  sharp(file).rotate().resize(WIDTH - PHOTO_LEFT, HEIGHT, { fit: 'cover', position }).flatten({ background: '#ffffff' }).png().toBuffer()

async function drawCard(card) {
  await loadFonts()
  const left = 60
  const width = 560
  const photo = await photoOf(card.photo || asset('photo.jpg'), card.photo ? card.crop : undefined).catch(() => photoOf(asset('photo.jpg')))

  // Blue panel with a slanted edge over the photo, and an orange line along it.
  const panel = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0284c7"/><stop offset="1" stop-color="#0c4a6e"/></linearGradient></defs>
    <polygon points="0,0 736,0 656,630 0,630" fill="#f6a240"/>
    <polygon points="0,0 724,0 644,630 0,630" fill="url(#g)"/>
  </svg>`)

  const logo = await sharp(asset('logo.png')).resize(76, 76).png().toBuffer()
  const name = await drawText(SITE, { size: 25, color: '#ffffff' })
  const layers = [
    { input: photo, left: PHOTO_LEFT, top: 0 },
    { input: panel, left: 0, top: 0 },
    { input: logo, left, top: 44 },
    { input: name.input, left: left + 94, top: 82 - Math.round(name.height / 2) },
  ]

  // From the bottom up: the details, one per line, each after an orange bar.
  let bottom = HEIGHT - 50
  for (const line of [...card.lines].reverse()) {
    let t = await drawText(cut(line, 60), { size: 25, color: '#e0f2fe', bold: false })
    if (t.width > width - 40) t = await drawText(cut(line, 34), { size: 25, color: '#e0f2fe', bold: false })
    const input = t.width > width - 40 ? await sharp(t.input).resize({ width: width - 40 }).png().toBuffer() : t.input
    bottom -= 40
    layers.push({ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="6" height="26"><rect width="6" height="26" rx="3" fill="#f6a240"/></svg>'), left, top: bottom + 7 })
    layers.push({ input, left: left + 20, top: bottom + 20 - Math.round(t.height / 2) })
  }

  // The label (e.g. "We're hiring") in an orange pill, then the title in the space that is left.
  const label = await drawText(cut(card.label, 30), { size: 23, color: '#0c2f45' })
  const pill = { w: label.width + 44, h: 48 }
  const pillTop = 152
  layers.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${pill.w}" height="${pill.h}"><rect width="${pill.w}" height="${pill.h}" rx="24" fill="#f6a240"/></svg>`), left, top: pillTop })
  layers.push({ input: label.input, left: left + 22, top: pillTop + Math.round((pill.h - label.height) / 2) })

  const top = pillTop + pill.h + 26
  const room = bottom - 22 - top
  const title = await drawTitle(card.title, width, room)
  layers.push({ input: title.input, left, top: top + Math.max(0, Math.round((room - title.height) / 2)) })

  return sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: '#0c4a6e' } })
    .composite(layers).jpeg({ quality: 84, mozjpeg: true }).toBuffer()
}

// ---------- routes ----------

export function shareRoutes({ db, openJobFilter, jobsDir, blogDir, eventsDir }) {
  const router = express.Router()

  /** What to show for a job, post, event or general page; null when it is not public. */
  function cardOf(kind, id, lang) {
    const t = TEXT[lang]
    const pick = (row, field) => clean(row[`${field}_${lang}`] || row[`${field}_en`])

    if (kind === 'careers' && id) {
      const job = /^\d{1,15}$/.test(id) && db.prepare(`SELECT * FROM jobs WHERE id = ? AND ${openJobFilter}`).get(Number(id))
      return job ? {
        label: t.hiring, title: clean(job.title), description: clean(job.summary) || t.careers[2], url: `/careers/${job.id}`,
        lines: [[t.types[job.employment_type], clean(job.department)].filter(Boolean).join(' · '), clean(job.location), job.deadline && `${t.before} ${day(job.deadline, lang)}`].filter(Boolean),
        photo: job.photo && path.join(jobsDir, path.basename(job.photo)),
        crop: 'centre', // as the job editor shows it
      } : null
    }
    if (kind === 'blog' && id) {
      const post = blogEnabled(db) && db.prepare(
        `SELECT p.*, c.name_en, c.name_kh, c.name_fr FROM blog_posts p JOIN blog_categories c ON c.id = p.category_id WHERE p.slug = ? AND ${PUBLIC_POST}`).get(id)
      return post ? {
        label: pick(post, 'name') || t.news, title: pick(post, 'title'), description: pick(post, 'excerpt') || t.blog[2], url: `/blog/${post.slug}`,
        lines: [day(post.event_date || post.published_at, lang), clean(post.event_location)].filter(Boolean),
        photo: post.cover && path.join(blogDir, path.basename(post.cover)),
      } : null
    }
    if (kind === 'events' && id) {
      const event = eventsEnabled(db) && db.prepare(`SELECT * FROM events WHERE slug = ? AND ${PUBLIC_EVENT}`).get(id)
      return event ? {
        label: t.event, title: pick(event, 'title'), description: pick(event, 'summary') || t.events[2], url: `/events/${event.slug}`,
        lines: [dayRange(event.start_date, event.end_date, lang), [event.start_time, event.end_time].filter(Boolean).join(' – '), clean(event.location)].filter(Boolean),
        photo: event.cover && path.join(eventsDir, path.basename(event.cover)),
      } : null
    }
    if (id || !['site', 'careers', 'blog', 'events'].includes(kind)) return null
    if ((kind === 'blog' && !blogEnabled(db)) || (kind === 'events' && !eventsEnabled(db))) return null
    const [label, title, description] = t[kind]
    return { label, title, description, lines: ['www.promotingskillsforsuccess.org'], url: kind === 'site' ? '/' : `/${kind}` }
  }

  const langOf = (req) => (LANGS.includes(req.query.lang) ? req.query.lang : 'en')
  // Changes when the picture would, so services that keep pictures fetch the new one.
  const versionOf = (card) =>
    crypto.createHash('sha256').update(JSON.stringify([DESIGN, card.label, card.title, card.lines, card.photo])).digest('hex').slice(0, 12)

  router.use('/share/page', (req, res) => {
    const lang = langOf(req)
    const [, section = '', id = '', ...rest] = req.path.split('/')
    const frame = section === 'events' && rest.join('/') === 'frame' // the photo frame page of an event
    const known = ['careers', 'blog', 'events'].includes(section) && (frame || !rest.some(Boolean))
    let [kind, key] = known ? [section, id] : ['site', '']
    let card = cardOf(kind, key, lang)
    if (!card) [kind, key, card] = ['site', '', cardOf('site', '', lang)]

    const origin = `${req.protocol}://${req.host}`
    const query = lang === 'en' ? '' : `?lang=${lang}`
    const url = `${origin}${card.url}${frame && kind === 'events' ? '/frame' : ''}${query}`
    const image = `${origin}/api/share/image/${kind}/${key || 'index'}.jpg?lang=${lang}&v=${versionOf(card)}`
    const title = cut(card.title, 200)
    const description = cut(card.description, 250)
    const tags = [
      ['og:type', known && id && kind === 'blog' ? 'article' : 'website'], ['og:site_name', 'PSS Cambodia'],
      ['og:url', url], ['og:title', title], ['og:description', description],
      ['og:locale', { en: 'en_GB', kh: 'km_KH', fr: 'fr_FR' }[lang]],
      ['og:image', image], ['og:image:type', 'image/jpeg'],
      ['og:image:width', WIDTH], ['og:image:height', HEIGHT], ['og:image:alt', title],
    ].map(([k, v]) => `<meta property="${k}" content="${escape(v)}">`)
    res.set('Cache-Control', 'no-cache').type('html').send(`<!DOCTYPE html>
<html lang="${lang === 'kh' ? 'km' : lang}"><head><meta charset="utf-8">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(url)}">
${tags.join('\n')}
<meta name="twitter:card" content="summary_large_image">
</head><body><h1>${escape(title)}</h1><p>${escape(description)}</p><p><a href="${escape(url)}">${escape(url)}</a></p></body></html>
`)
  })

  // Pictures already drawn (the promise, so two requests at once draw it only once).
  const drawn = new Map()
  router.get('/share/image/:kind/:file', async (req, res) => {
    const lang = langOf(req)
    const { kind, file } = req.params
    const id = file.endsWith('.jpg') ? file.slice(0, -4) : null
    const card = id && cardOf(kind, id === 'index' ? '' : id, lang)
    if (!card) return res.status(404).json({ error: 'Not found' })
    const key = versionOf(card)
    if (!drawn.has(key)) {
      if (drawn.size >= 60) drawn.delete(drawn.keys().next().value)
      const drawing = drawCard(card)
      drawn.set(key, drawing)
      drawing.catch(() => drawn.delete(key))
    }
    const image = await drawn.get(key)
    res.set('Cache-Control', 'public, max-age=86400').type('jpg').send(image)
  })

  return router
}
