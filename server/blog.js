// Blog: news, events and workshops, in categories, in English (required), Khmer and French.
//
// The whole blog can be switched off in the admin (setting blog_enabled): then the public API
// answers 404 and the website hides the Blog link. The admin can still preview it.
// Images (covers and images inside posts) are stored in DATA_DIR/blog.
import express from 'express'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { getSetting, setSetting } from './db.js'
import { IMAGE_EXTS, hasSignature } from './content.js'
import { cleanRichText } from './richtext.js'

export const BLOG_LANGS = ['en', 'kh', 'fr']
const COLORS = ['sky', 'orange', 'green', 'violet', 'rose', 'amber', 'teal', 'slate']
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const IMAGE_FILE = /^[a-f0-9-]+\.(png|jpe?g|webp|gif)$/i
const MAX_GALLERY = 60
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const MAX = { title: 200, excerpt: 400, body: 200_000, location: 200, category: 60 }

const DEFAULT_CATEGORIES = [
  { slug: 'news', color: 'sky', name_en: 'News', name_kh: 'ព័ត៌មាន', name_fr: 'Actualités' },
  { slug: 'events', color: 'orange', name_en: 'Events', name_kh: 'ព្រឹត្តិការណ៍', name_fr: 'Événements' },
  { slug: 'workshops', color: 'green', name_en: 'Workshops', name_kh: 'សិក្ខាសាលា', name_fr: 'Ateliers' },
  { slug: 'digital-fresk', color: 'violet', name_en: 'Digital Fresk', name_kh: 'Digital Fresk', name_fr: 'Fresque du Numérique' },
  { slug: 'climate-fresk', color: 'teal', name_en: 'Climate Fresk', name_kh: 'Climate Fresk', name_fr: 'Fresque du Climat' },
  { slug: 'gender-awareness', color: 'rose', name_en: 'Gender Awareness', name_kh: 'ការយល់ដឹងអំពីយេនឌ័រ', name_fr: 'Sensibilisation au genre' },
]

export function ensureBlogTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS blog_categories (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      slug       TEXT NOT NULL UNIQUE,
      name_en    TEXT NOT NULL,
      name_kh    TEXT NOT NULL DEFAULT '',
      name_fr    TEXT NOT NULL DEFAULT '',
      color      TEXT NOT NULL DEFAULT 'sky',
      sort_order INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS blog_posts (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      slug           TEXT NOT NULL UNIQUE,
      category_id    INTEGER NOT NULL REFERENCES blog_categories(id),
      status         TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
      published_at   TEXT,              -- YYYY-MM-DD; shown from that day (later = scheduled)
      event_date     TEXT,              -- events and workshops: when it takes place
      event_location TEXT NOT NULL DEFAULT '',
      cover          TEXT,              -- file name in DATA_DIR/blog
      title_en TEXT NOT NULL, title_kh TEXT NOT NULL DEFAULT '', title_fr TEXT NOT NULL DEFAULT '',
      excerpt_en TEXT NOT NULL DEFAULT '', excerpt_kh TEXT NOT NULL DEFAULT '', excerpt_fr TEXT NOT NULL DEFAULT '',
      body_en TEXT NOT NULL, body_kh TEXT NOT NULL DEFAULT '', body_fr TEXT NOT NULL DEFAULT '',
      created_at     TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_blog_posts_list ON blog_posts(status, published_at);
  `)
  // Added later: the photo album of a post (JSON list of file names in DATA_DIR/blog).
  const cols = db.prepare('PRAGMA table_info(blog_posts)').all().map((c) => c.name)
  if (!cols.includes('gallery')) db.exec("ALTER TABLE blog_posts ADD COLUMN gallery TEXT NOT NULL DEFAULT '[]'")
  // Added later: "pin to top". Pinned posts come first, the most recently pinned first.
  if (!cols.includes('pinned')) db.exec('ALTER TABLE blog_posts ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0')
  if (!cols.includes('pinned_at')) db.exec('ALTER TABLE blog_posts ADD COLUMN pinned_at TEXT')
  if (!db.prepare('SELECT 1 FROM blog_categories LIMIT 1').get()) {
    const insert = db.prepare(
      'INSERT INTO blog_categories (slug, name_en, name_kh, name_fr, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
    )
    DEFAULT_CATEGORIES.forEach((c, i) => insert.run(c.slug, c.name_en, c.name_kh, c.name_fr, c.color, i))
  }
}

export const blogEnabled = (db) => getSetting(db, 'blog_enabled', '0') === '1'

// ---------- helpers ----------

export function slugify(text) {
  return String(text)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '')
}

const today = () => new Date().toISOString().slice(0, 10)
// Plain text of a post: block ends become spaces, inline tags (bold, links) disappear.
const textOf = (html) =>
  String(html || '')
    .replace(/<\/(p|li|h[1-6]|blockquote|td|th|tr)>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()

/** First ~180 characters of the text, cut at a word. */
function snippet(html, length = 180) {
  const text = textOf(html)
  if (text.length <= length) return text
  const cut = text.slice(0, length)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), length - 30)).trim()}…`
}

const minutesToRead = (html) => Math.max(1, Math.round(textOf(html).split(' ').filter(Boolean).length / 200))

function categoryJson(row) {
  return { id: row.id, slug: row.slug, color: row.color, name: { en: row.name_en, kh: row.name_kh, fr: row.name_fr } }
}

/** A post as the website shows it. `full` adds the body (post page and admin). */
function postJson(row, { full = false } = {}) {
  const post = {
    id: row.id,
    slug: row.slug,
    categoryId: row.category_id,
    status: row.status,
    publishedAt: row.published_at,
    eventDate: row.event_date,
    eventLocation: row.event_location,
    cover: row.cover ? `/api/blog/images/${row.cover}` : null,
    photoCount: galleryOf(row).length,
    pinned: !!row.pinned,
    title: {}, excerpt: {}, minutes: {},
    updatedAt: row.updated_at,
  }
  for (const l of BLOG_LANGS) {
    post.title[l] = row[`title_${l}`]
    post.excerpt[l] = row[`excerpt_${l}`] || (row[`body_${l}`] ? snippet(row[`body_${l}`]) : '')
    post.minutes[l] = row[`body_${l}`] ? minutesToRead(row[`body_${l}`]) : 0
  }
  if (full) {
    post.gallery = galleryOf(row).map((f) => `/api/blog/images/${f}`)
    post.body = {}
    for (const l of BLOG_LANGS) post.body[l] = row[`body_${l}`]
    post.excerptOwn = {}
    for (const l of BLOG_LANGS) post.excerptOwn[l] = row[`excerpt_${l}`]
  }
  return post
}

function galleryOf(row) {
  try {
    const list = JSON.parse(row.gallery || '[]')
    return Array.isArray(list) ? list.filter((f) => typeof f === 'string' && IMAGE_FILE.test(f)) : []
  } catch {
    return []
  }
}

const PINNED_FIRST = 'pinned DESC, pinned_at DESC,'

const categories = (db) => db.prepare('SELECT * FROM blog_categories ORDER BY sort_order, id').all().map(categoryJson)

// Published and due (scheduled posts appear on their day), newest first.
export const PUBLIC_WHERE = `status = 'published' AND published_at IS NOT NULL AND published_at <= date('now')`

function publicList(db) {
  return {
    categories: categories(db),
    posts: db.prepare(`SELECT * FROM blog_posts WHERE ${PUBLIC_WHERE} ORDER BY ${PINNED_FIRST} published_at DESC, id DESC`).all().map((r) => postJson(r)),
  }
}

function postWithRelated(db, row, where) {
  const post = postJson(row, { full: true })
  const related = db
    .prepare(
      `SELECT * FROM blog_posts WHERE ${where} AND id != ?
       ORDER BY (category_id = ?) DESC, published_at DESC, id DESC LIMIT 6`,
    )
    .all(row.id, row.category_id)
    .map((r) => postJson(r))
  return { post, related, categories: categories(db) }
}

// ---------- validation ----------

function readPost(body, db) {
  const errors = {}
  const str = (v) => (typeof v === 'string' ? v.trim() : '')
  const out = { title: {}, excerpt: {}, body: {} }

  for (const l of BLOG_LANGS) {
    out.title[l] = str(body?.title?.[l])
    out.excerpt[l] = str(body?.excerpt?.[l]).replace(/\s+/g, ' ')
    const rawBody = typeof body?.body?.[l] === 'string' ? body.body[l] : ''
    if (rawBody.length > MAX.body) errors[`body_${l}`] = 'This text is too long.'
    out.body[l] = cleanRichText(rawBody, { allowImages: true })
    if (out.title[l].length > MAX.title) errors[`title_${l}`] = `At most ${MAX.title} characters.`
    if (out.excerpt[l].length > MAX.excerpt) errors[`excerpt_${l}`] = `At most ${MAX.excerpt} characters.`
  }
  if (!out.title.en) errors.title_en = 'The English title is required.'
  if (!out.body.en) errors.body_en = 'The English text is required.'

  out.categoryId = Number(body?.categoryId)
  if (!db.prepare('SELECT 1 FROM blog_categories WHERE id = ?').get(out.categoryId)) errors.categoryId = 'Choose a category.'

  out.status = body?.status === 'published' ? 'published' : 'draft'
  out.publishedAt = str(body?.publishedAt) || null
  if (out.publishedAt && !DATE_RE.test(out.publishedAt)) errors.publishedAt = 'Use a valid date.'
  if (out.status === 'published' && !out.publishedAt) out.publishedAt = today()

  out.eventDate = str(body?.eventDate) || null
  if (out.eventDate && !DATE_RE.test(out.eventDate)) errors.eventDate = 'Use a valid date.'
  out.eventLocation = str(body?.eventLocation).slice(0, MAX.location)

  out.slug = slugify(str(body?.slug) || out.title.en)
  if (body?.slug && !SLUG_RE.test(str(body.slug))) errors.slug = 'Use lowercase letters, numbers and - only.'

  const cover = body?.cover ? path.basename(String(body.cover)) : null
  out.cover = cover && IMAGE_FILE.test(cover) ? cover : null
  out.pinned = body?.pinned === true

  const gallery = Array.isArray(body?.gallery) ? body.gallery : []
  if (gallery.length > MAX_GALLERY) errors.gallery = `At most ${MAX_GALLERY} photos.`
  out.gallery = [...new Set(gallery.map((g) => path.basename(String(g))).filter((g) => IMAGE_FILE.test(g)))].slice(0, MAX_GALLERY)
  return { post: out, errors }
}

/** A slug not used by another post: adds -2, -3... when needed. */
function uniqueSlug(db, wanted, exceptId = 0) {
  const base = wanted || 'post'
  let slug = base
  for (let n = 2; db.prepare('SELECT 1 FROM blog_posts WHERE slug = ? AND id != ?').get(slug, exceptId); n++) slug = `${base}-${n}`
  return slug
}

// ---------- routes ----------

export function blogRoutes({ db, requireAdmin, blogDir }) {
  ensureBlogTables(db)
  fs.mkdirSync(blogDir, { recursive: true })
  const router = express.Router()

  // ----- public -----

  const off = (res) => res.status(404).json({ error: 'Not found', enabled: false })

  router.get('/blog', (_req, res) => {
    if (!blogEnabled(db)) return off(res)
    res.set('Cache-Control', 'no-cache')
    res.json({ enabled: true, ...publicList(db) })
  })

  router.get('/blog/posts/:slug', (req, res) => {
    if (!blogEnabled(db)) return off(res)
    const row = db.prepare(`SELECT * FROM blog_posts WHERE slug = ? AND ${PUBLIC_WHERE}`).get(req.params.slug)
    if (!row) return res.status(404).json({ error: 'Post not found' })
    res.set('Cache-Control', 'no-cache')
    res.json(postWithRelated(db, row, PUBLIC_WHERE))
  })

  // Uploaded images have random, never-reused names, so they can be cached forever.
  router.use('/blog/images', express.static(blogDir, {
    immutable: true, maxAge: '365d', index: false,
    setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
  }))

  // ----- admin -----

  const admin = express.Router()
  admin.use(requireAdmin)

  admin.get('/blog', (_req, res) => {
    const posts = db.prepare(`SELECT * FROM blog_posts ORDER BY ${PINNED_FIRST} COALESCE(published_at, created_at) DESC, id DESC`).all()
    res.json({ enabled: blogEnabled(db), categories: categories(db), posts: posts.map((r) => postJson(r)), today: today() })
  })

  admin.get('/blog/posts/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(Number(req.params.id))
    if (!row) return res.status(404).json({ error: 'Post not found' })
    res.json({ post: postJson(row, { full: true }) })
  })

  // Preview for the signed-in admin: the blog as visitors will see it, even while it is off,
  // and any post by its address (drafts too).
  admin.get('/blog/preview', (_req, res) => res.json({ enabled: blogEnabled(db), preview: true, ...publicList(db) }))
  admin.get('/blog/preview/:slug', (req, res) => {
    const row = db.prepare('SELECT * FROM blog_posts WHERE slug = ?').get(req.params.slug)
    if (!row) return res.status(404).json({ error: 'Post not found' })
    res.json({ preview: true, enabled: blogEnabled(db), ...postWithRelated(db, row, PUBLIC_WHERE) })
  })

  admin.put('/blog/settings', (req, res) => {
    if (typeof req.body?.enabled !== 'boolean') return res.status(400).json({ error: 'enabled must be true or false' })
    setSetting(db, 'blog_enabled', req.body.enabled ? '1' : '0')
    res.json({ enabled: req.body.enabled })
  })

  function savePost(req, res, id) {
    const existing = id ? db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id) : null
    if (id && !existing) return res.status(404).json({ error: 'Post not found' })
    const { post, errors } = readPost(req.body, db)
    if (Object.keys(errors).length) return res.status(400).json({ error: 'Please check the highlighted fields.', errors })
    if (post.cover && !fs.existsSync(path.join(blogDir, post.cover))) post.cover = existing?.cover || null
    post.gallery = post.gallery.filter((g) => fs.existsSync(path.join(blogDir, g)))
    const slug = uniqueSlug(db, post.slug, id || 0)

    const values = {
      pinned: post.pinned ? 1 : 0,
      pinned_at: post.pinned ? (existing?.pinned ? existing.pinned_at : new Date().toISOString()) : null,
      slug, category_id: post.categoryId, status: post.status, published_at: post.publishedAt,
      event_date: post.eventDate, event_location: post.eventLocation, cover: post.cover, gallery: JSON.stringify(post.gallery),
    }
    for (const l of BLOG_LANGS) {
      values[`title_${l}`] = post.title[l]
      values[`excerpt_${l}`] = post.excerpt[l]
      values[`body_${l}`] = post.body[l]
    }
    const cols = Object.keys(values)
    let newId = id
    if (existing) {
      db.prepare(`UPDATE blog_posts SET ${cols.map((c) => `${c} = @${c}`).join(', ')}, updated_at = datetime('now') WHERE id = @id`)
        .run({ ...values, id })
    } else {
      newId = db.prepare(`INSERT INTO blog_posts (${cols.join(', ')}) VALUES (${cols.map((c) => `@${c}`).join(', ')})`)
        .run(values).lastInsertRowid
    }
    removeUnusedImages()
    const row = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(newId)
    res.status(existing ? 200 : 201).json({ post: postJson(row, { full: true }) })
  }

  admin.post('/blog/posts', (req, res) => savePost(req, res, 0))
  admin.put('/blog/posts/:id', (req, res) => savePost(req, res, Number(req.params.id) || -1))

  // Pin or unpin from the post list, without opening the post.
  admin.put('/blog/posts/:id/pin', (req, res) => {
    if (typeof req.body?.pinned !== 'boolean') return res.status(400).json({ error: 'pinned must be true or false' })
    const row = db.prepare('SELECT id, pinned FROM blog_posts WHERE id = ?').get(Number(req.params.id))
    if (!row) return res.status(404).json({ error: 'Post not found' })
    if (!!row.pinned !== req.body.pinned) {
      db.prepare('UPDATE blog_posts SET pinned = ?, pinned_at = ? WHERE id = ?')
        .run(req.body.pinned ? 1 : 0, req.body.pinned ? new Date().toISOString() : null, row.id)
    }
    res.json({ pinned: req.body.pinned })
  })

  admin.delete('/blog/posts/:id', (req, res) => {
    const { changes } = db.prepare('DELETE FROM blog_posts WHERE id = ?').run(Number(req.params.id))
    if (!changes) return res.status(404).json({ error: 'Post not found' })
    removeUnusedImages({ now: true })
    res.status(204).end()
  })

  // Categories: the whole list is saved at once (order = list order). A category that still
  // has posts can't be removed.
  admin.put('/blog/categories', (req, res) => {
    const list = req.body?.categories
    if (!Array.isArray(list) || !list.length || list.length > 50) {
      return res.status(400).json({ error: 'Keep at least one category.' })
    }
    const errors = {}
    const clean = list.map((c, i) => {
      const item = {
        id: Number(c?.id) || null,
        name_en: String(c?.name?.en ?? '').trim().slice(0, MAX.category),
        name_kh: String(c?.name?.kh ?? '').trim().slice(0, MAX.category),
        name_fr: String(c?.name?.fr ?? '').trim().slice(0, MAX.category),
        color: COLORS.includes(c?.color) ? c.color : 'sky',
        sort_order: i,
      }
      if (!item.name_en) errors[`${i}`] = 'The English name is required.'
      return item
    })
    if (Object.keys(errors).length) return res.status(400).json({ error: 'Every category needs an English name.', errors })

    const keep = new Set(clean.filter((c) => c.id).map((c) => c.id))
    const removed = db.prepare('SELECT id, name_en FROM blog_categories').all().filter((c) => !keep.has(c.id))
    for (const c of removed) {
      const used = db.prepare('SELECT COUNT(*) AS n FROM blog_posts WHERE category_id = ?').get(c.id).n
      if (used) return res.status(400).json({ error: `"${c.name_en}" still has ${used} post${used > 1 ? 's' : ''}. Move or delete them first.` })
    }
    db.transaction(() => {
      for (const c of removed) db.prepare('DELETE FROM blog_categories WHERE id = ?').run(c.id)
      for (const c of clean) {
        if (c.id && db.prepare('SELECT 1 FROM blog_categories WHERE id = ?').get(c.id)) {
          db.prepare('UPDATE blog_categories SET name_en = ?, name_kh = ?, name_fr = ?, color = ?, sort_order = ? WHERE id = ?')
            .run(c.name_en, c.name_kh, c.name_fr, c.color, c.sort_order, c.id)
        } else {
          let slug = slugify(c.name_en) || 'category'
          for (let n = 2; db.prepare('SELECT 1 FROM blog_categories WHERE slug = ?').get(slug); n++) slug = `${slugify(c.name_en) || 'category'}-${n}`
          db.prepare('INSERT INTO blog_categories (slug, name_en, name_kh, name_fr, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
            .run(slug, c.name_en, c.name_kh, c.name_fr, c.color, c.sort_order)
        }
      }
    })()
    res.json({ categories: categories(db) })
  })

  // Image upload (cover or inside a post). Returns its address.
  const upload = multer({
    storage: multer.diskStorage({
      destination: blogDir,
      filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 2 },
  })
  admin.post('/blog/images', (req, res) => {
    upload.single('file')(req, res, (err) => {
      const uploaded = req.file?.path
      const fail = (status, error) => {
        if (uploaded) fs.rm(uploaded, { force: true }, () => {})
        res.status(status).json({ error })
      }
      if (err) return fail(400, err.code === 'LIMIT_FILE_SIZE' ? 'The image must be 8 MB or smaller.' : err.message)
      if (!req.file) return fail(400, 'Choose an image.')
      const ext = path.extname(req.file.originalname).toLowerCase()
      if (!IMAGE_EXTS.includes(ext)) return fail(400, `The image must be: ${IMAGE_EXTS.join(', ')}`)
      if (!hasSignature(uploaded, ext)) return fail(400, `The file is not a valid ${ext} image.`)
      res.status(201).json({ file: req.file.filename, url: `/api/blog/images/${req.file.filename}` })
    })
  })

  // Deletes images no post uses. Recent ones are kept, as they may belong to a post that is being
  // written: younger than a day after a save, younger than an hour after a post is deleted (`now`).
  function removeUnusedImages({ now = false } = {}) {
    const used = new Set()
    for (const row of db.prepare(`SELECT cover, gallery, ${BLOG_LANGS.map((l) => `body_${l}`).join(', ')} FROM blog_posts`).all()) {
      if (row.cover) used.add(row.cover)
      for (const g of galleryOf(row)) used.add(g)
      for (const l of BLOG_LANGS) {
        for (const m of String(row[`body_${l}`]).matchAll(/\/api\/blog\/images\/([a-f0-9-]+\.[a-z]+)/gi)) used.add(m[1])
      }
    }
    const cutoff = Date.now() - 24 * 60 * 60 * 1000
    for (const name of fs.readdirSync(blogDir)) {
      if (used.has(name)) continue
      const file = path.join(blogDir, name)
      if (now ? fs.statSync(file).mtimeMs < Date.now() - 60 * 60 * 1000 : fs.statSync(file).mtimeMs < cutoff) fs.rm(file, { force: true }, () => {})
    }
  }

  router.use('/admin', admin)
  return router
}
