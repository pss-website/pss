// Routes for editable page content: text (all languages) and replaceable images/documents.
import express from 'express'
import { getSetting, setSetting } from './db.js'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

/** The Get Involved page is off until the admin switches it on (setting get_involved_enabled). */
const getInvolvedEnabled = (db) => getSetting(db, 'get_involved_enabled', '0') === '1'

export const LOCALES = ['en', 'fr', 'kh']
const KEY_RE = /^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)*$/
const MAX_VALUE = 20000
const MAX_CHANGES = 1000

// Allowed replacement types, by the extension of the original asset.
export const IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.webp', '.gif']
const DOC_EXTS = ['.pdf']

// Checks the file's first bytes so a renamed file can't pass as an image or PDF.
const SIGNATURES = {
  '.png': [[0x89, 0x50, 0x4e, 0x47]],
  '.jpg': [[0xff, 0xd8, 0xff]],
  '.jpeg': [[0xff, 0xd8, 0xff]],
  '.gif': [[0x47, 0x49, 0x46, 0x38]],
  '.webp': [[0x52, 0x49, 0x46, 0x46]],
  '.pdf': [[0x25, 0x50, 0x44, 0x46]],
}

export function hasSignature(file, ext) {
  const fd = fs.openSync(file, 'r')
  const buf = Buffer.alloc(8)
  fs.readSync(fd, buf, 0, 8, 0)
  fs.closeSync(fd)
  return (SIGNATURES[ext] || []).some((sig) => sig.every((b, i) => buf[i] === b))
}

// ---------- editable lists ----------

// Lists with fixed field sets ("records"). Field types:
//   text/long/lines: text in every language ({ en, fr, kh });  number: a number;  select: one of `options`.
// image / document: 'required' | 'optional' (absent = the list has none).
const T = (max = 200, required = false) => ({ type: 'text', max, required })
const L = (max = 5000) => ({ type: 'long', max })
const SCHEMAS = {
  stories: {
    image: 'required',
    fields: {
      name: T(200, true), label: T(), title: T(), intro: L(), quote1: L(), body1: L(), quote2: L(), body2: L(),
      impact: L(), closing: L(), footer: T(),
    },
  },
  majors: {
    document: 'optional',
    fields: {
      title: T(200, true), description: L(), careersTitle: T(), careers: { type: 'lines', max: 3000 },
      style: { type: 'select', options: ['light', 'blue'] },
    },
  },
  selection: { image: 'required', fields: { label: T(200, true) } },
  lifeSkills: {
    image: 'required',
    fields: {
      title: T(200, true), description: L(),
      color: { type: 'select', options: ['orange', 'blue', 'red', 'green', 'purple'] },
      icon: { type: 'select', options: ['smile', 'home', 'shield', 'heart', 'book', 'star', 'users', 'music'] },
    },
  },
  impactStats: {
    image: 'required',
    fields: {
      value: { type: 'number', required: true }, suffix: { type: 'select', options: ['', '+', '%'] },
      label: T(200, true), description: L(1000),
      icon: { type: 'select', options: ['graduation', 'briefcase', 'clock', 'users', 'heart', 'globe', 'award', 'star'] },
    },
  },
}

export const LIST_IDS = ['board', 'executive', 'advisory', 'partners', ...Object.keys(SCHEMAS)]

function parseRecord(schema, item, where) {
  const out = {}
  for (const [field, def] of Object.entries(schema.fields)) {
    const raw = item[field]
    if (def.type === 'select') {
      const value = raw ?? def.options[0]
      if (!def.options.includes(value)) return { error: `${where}: invalid ${field}` }
      out[field] = value
    } else if (def.type === 'number') {
      const value = typeof raw === 'number' ? String(raw) : String(raw ?? '').trim()
      if (!/^\d+(\.\d+)?$/.test(value)) return { error: `${where}: ${field} must be a number` }
      out[field] = value
    } else {
      const value = localized(raw, def.max)
      if (!value) return { error: `${where}: invalid ${field}` }
      if (def.required && !Object.keys(value).length) return { error: `${where}: ${field} is required` }
      out[field] = value
    }
  }
  return { record: out }
}
const MAX_ITEMS = 300
const UPLOADED_FILE_RE = /^[0-9a-f-]{36}\.(png|jpe?g|webp|gif)$/
const UPLOADED_DOC_RE = /^[0-9a-f-]{36}\.pdf$/

function localized(value, max) {
  if (value == null) return {}
  if (typeof value !== 'object' || Array.isArray(value)) return null
  const out = {}
  for (const l of LOCALES) {
    const v = value[l]
    if (v == null || v === '') continue
    if (typeof v !== 'string' || v.length > max) return null
    out[l] = v.trim()
  }
  return out
}

function validImage(image, fileRe = UPLOADED_FILE_RE) {
  if (!image || typeof image !== 'object') return null
  if (typeof image.asset === 'string' && validMediaKey(image.asset)) return { asset: image.asset }
  if (typeof image.file === 'string' && fileRe.test(image.file)) return { file: image.file }
  return null
}

/** Validates a list's items. Returns { items } or { error }. */
function parseItems(listId, items) {
  if (!Array.isArray(items) || items.length > MAX_ITEMS) return { error: `items must be a list of at most ${MAX_ITEMS}` }
  const out = []
  const ids = new Set()
  for (const [i, item] of items.entries()) {
    const where = `item ${i + 1}`
    if (!item || typeof item !== 'object') return { error: `${where}: invalid` }
    const id = String(item.id ?? '')
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || ids.has(id)) return { error: `${where}: invalid or duplicate id` }
    ids.add(id)

    const schema = SCHEMAS[listId]
    if (schema) {
      const record = { id }
      if (schema.image) {
        const image = item.image ? validImage(item.image) : null
        if (item.image && !image) return { error: `${where}: invalid image` }
        if (!image && schema.image === 'required') return { error: `${where}: an image is required` }
        if (image) record.image = image
      }
      if (schema.document) {
        const doc = item.document ? validImage(item.document, UPLOADED_DOC_RE) : null
        if (item.document && !doc) return { error: `${where}: invalid document` }
        if (doc) record.document = doc
      }
      const { record: fields, error } = parseRecord(schema, item, where)
      if (error) return { error }
      out.push({ ...record, ...fields })
      continue
    }

    const image = validImage(item.image)
    if (!image) return { error: `${where}: an image is required` }

    if (listId === 'partners') {
      const name = typeof item.name === 'string' ? item.name.trim() : ''
      const url = typeof item.url === 'string' ? item.url.trim() : ''
      if (name.length > 200) return { error: `${where}: name too long` }
      if (url && (url.length > 500 || !/^https?:\/\//i.test(url))) {
        return { error: `${where}: website must start with http:// or https://` }
      }
      out.push({ id, name, url, image })
    } else {
      const name = localized(item.name, 200)
      const role = localized(item.role, 200)
      if (!name || !role) return { error: `${where}: invalid name or role` }
      if (!Object.keys(name).length) return { error: `${where}: a name is required` }
      out.push({ id, name, role, image })
    }
  }
  return { items: out }
}

function validMediaKey(key) {
  return (
    typeof key === 'string' &&
    key.length <= 300 &&
    /^(images|doc)\//.test(key) &&
    !key.includes('..') &&
    !key.includes('\\') &&
    !key.includes('\0')
  )
}

export function contentRoutes({ db, requireAdmin, mediaDir }) {
  fs.mkdirSync(mediaDir, { recursive: true })
  const router = express.Router()

  // ---------- public ----------

  router.get('/content', (_req, res) => {
    const texts = Object.fromEntries(LOCALES.map((l) => [l, {}]))
    for (const row of db.prepare('SELECT locale, key, value FROM content').all()) {
      if (texts[row.locale]) texts[row.locale][row.key] = row.value
    }
    const media = {}
    for (const row of db.prepare('SELECT key, file FROM media').all()) media[row.key] = row.file
    const lists = {}
    for (const row of db.prepare('SELECT id, items FROM lists').all()) lists[row.id] = JSON.parse(row.items)
    const version =
      db
        .prepare(
          `SELECT MAX(t) AS v FROM (SELECT MAX(updated_at) AS t FROM content
             UNION ALL SELECT MAX(updated_at) FROM media UNION ALL SELECT MAX(updated_at) FROM lists
             UNION ALL SELECT MAX(updated_at) FROM settings)`,
        )
        .get().v || ''
    // Website switches every page needs (e.g. whether the Blog link is in the menu).
    const settings = {
      blog: getSetting(db, 'blog_enabled', '0') === '1',
      events: getSetting(db, 'blog_enabled', '0') === '1', // one switch for News & Events
      getInvolved: getInvolvedEnabled(db), // the Get Involved / Donate page
    }
    res.set('Cache-Control', 'no-cache')
    res.json({ version, texts, media, lists, settings })
  })

  // Uploaded files have random, never-reused names, so they can be cached forever.
  router.use(
    '/media',
    express.static(mediaDir, {
      immutable: true,
      maxAge: '365d',
      index: false,
      setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
    }),
  )

  // ---------- admin ----------

  const admin = express.Router()
  admin.use(requireAdmin)

  // Body: { enabled: true|false }. Shows or hides the Get Involved page and its Donate buttons.
  admin.put('/settings/get-involved', express.json(), (req, res) => {
    if (typeof req.body?.enabled !== 'boolean') return res.status(400).json({ error: 'enabled must be true or false' })
    setSetting(db, 'get_involved_enabled', req.body.enabled ? '1' : '0')
    res.json({ enabled: getInvolvedEnabled(db) })
  })

  // Body: { changes: [{ locale, key, value }] }. value null (or missing) = restore the built-in text.
  admin.put('/content', express.json({ limit: '2mb' }), (req, res) => {
    const changes = req.body?.changes
    if (!Array.isArray(changes) || changes.length === 0 || changes.length > MAX_CHANGES) {
      return res.status(400).json({ error: `changes must be a list of 1-${MAX_CHANGES} items` })
    }
    for (const c of changes) {
      if (!LOCALES.includes(c?.locale)) return res.status(400).json({ error: `invalid locale: ${c?.locale}` })
      if (typeof c.key !== 'string' || c.key.length > 200 || !KEY_RE.test(c.key)) {
        return res.status(400).json({ error: `invalid key: ${c.key}` })
      }
      if (c.value != null && (typeof c.value !== 'string' || c.value.length > MAX_VALUE)) {
        return res.status(400).json({ error: `invalid value for ${c.locale}/${c.key}` })
      }
    }

    const upsert = db.prepare(
      `INSERT INTO content (locale, key, value) VALUES (?, ?, ?)
       ON CONFLICT(locale, key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
    )
    const remove = db.prepare('DELETE FROM content WHERE locale = ? AND key = ?')
    db.transaction(() => {
      for (const c of changes) {
        if (c.value == null) remove.run(c.locale, c.key)
        else upsert.run(c.locale, c.key, c.value)
      }
    })()
    res.json({ ok: true, saved: changes.length })
  })

  const upload = multer({
    storage: multer.diskStorage({
      destination: mediaDir,
      filename: (_req, file, cb) =>
        cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 5 },
  })

  // Multipart: key (asset path, e.g. images/staffs/BUNNA.png) + file.
  admin.post('/media', (req, res) => {
    upload.single('file')(req, res, (err) => {
      const uploaded = req.file?.path
      const fail = (status, error) => {
        if (uploaded) fs.rm(uploaded, { force: true }, () => {})
        res.status(status).json({ error })
      }
      if (err) return fail(400, err.code === 'LIMIT_FILE_SIZE' ? 'File must be 10 MB or smaller' : err.message)

      const key = req.body?.key
      if (!validMediaKey(key)) return fail(400, 'invalid key')
      if (!req.file) return fail(400, 'file is required')

      const originalExt = path.extname(key).toLowerCase()
      const ext = path.extname(req.file.originalname).toLowerCase()
      const allowed = DOC_EXTS.includes(originalExt) ? DOC_EXTS : IMAGE_EXTS.includes(originalExt) ? IMAGE_EXTS : []
      if (!allowed.includes(ext)) {
        return fail(400, `This file must be replaced by: ${allowed.join(', ') || 'nothing (not replaceable)'}`)
      }
      if (!hasSignature(uploaded, ext)) return fail(400, `The file is not a valid ${ext} file`)

      const previous = db.prepare('SELECT file FROM media WHERE key = ?').get(key)
      db.prepare(
        `INSERT INTO media (key, file, original_name) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET file = excluded.file, original_name = excluded.original_name,
           updated_at = datetime('now')`,
      ).run(key, req.file.filename, req.file.originalname.slice(0, 200))
      if (previous) fs.rm(path.join(mediaDir, path.basename(previous.file)), { force: true }, () => {})

      res.status(201).json({ key, file: req.file.filename })
    })
  })

  // Upload a new image (team photo, partner logo), or a PDF with ?type=document, for use in a list. Returns its file name;
  // the file is kept once a saved list uses it (unused uploads are removed after a day).
  admin.post('/uploads', (req, res) => {
    upload.single('file')(req, res, (err) => {
      const uploaded = req.file?.path
      const fail = (status, error) => {
        if (uploaded) fs.rm(uploaded, { force: true }, () => {})
        res.status(status).json({ error })
      }
      if (err) return fail(400, err.code === 'LIMIT_FILE_SIZE' ? 'File must be 10 MB or smaller' : err.message)
      if (!req.file) return fail(400, 'file is required')
      const ext = path.extname(req.file.originalname).toLowerCase()
      const allowed = req.query.type === 'document' ? DOC_EXTS : IMAGE_EXTS
      if (!allowed.includes(ext)) return fail(400, `File must be: ${allowed.join(', ')}`)
      if (!hasSignature(uploaded, ext)) return fail(400, `The file is not a valid ${ext} file`)
      res.status(201).json({ file: req.file.filename })
    })
  })

  // Replace a whole list. Body: { items: [...] }
  admin.put('/lists/:id', (req, res) => {
    if (!LIST_IDS.includes(req.params.id)) return res.status(404).json({ error: 'Unknown list' })
    const { items, error } = parseItems(req.params.id, req.body?.items)
    if (error) return res.status(400).json({ error })
    db.prepare(
      `INSERT INTO lists (id, items) VALUES (?, ?)
       ON CONFLICT(id) DO UPDATE SET items = excluded.items, updated_at = datetime('now')`,
    ).run(req.params.id, JSON.stringify(items))
    removeUnusedFiles()
    res.json({ items })
  })

  // Go back to the built-in list.
  admin.delete('/lists/:id', (req, res) => {
    if (!LIST_IDS.includes(req.params.id)) return res.status(404).json({ error: 'Unknown list' })
    db.prepare('DELETE FROM lists WHERE id = ?').run(req.params.id)
    removeUnusedFiles()
    res.status(204).end()
  })

  // Deletes uploaded files no longer used by any list or replaced asset. Files younger than a
  // day are kept: they may belong to a list that is being edited and not saved yet.
  function removeUnusedFiles() {
    const used = new Set(db.prepare('SELECT file FROM media').all().map((r) => r.file))
    for (const row of db.prepare('SELECT items FROM lists').all()) {
      for (const item of JSON.parse(row.items)) {
        if (item.image?.file) used.add(item.image.file)
        if (item.document?.file) used.add(item.document.file)
      }
    }
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000
    for (const name of fs.readdirSync(mediaDir)) {
      if (used.has(name)) continue
      const file = path.join(mediaDir, name)
      if (fs.statSync(file).mtimeMs < dayAgo) fs.rm(file, { force: true }, () => {})
    }
  }

  // Restore the original asset.
  admin.delete('/media', (req, res) => {
    const key = req.query.key
    if (!validMediaKey(key)) return res.status(400).json({ error: 'invalid key' })
    const row = db.prepare('SELECT file FROM media WHERE key = ?').get(key)
    if (!row) return res.status(404).json({ error: 'Not replaced' })
    db.prepare('DELETE FROM media WHERE key = ?').run(key)
    fs.rm(path.join(mediaDir, path.basename(row.file)), { force: true }, () => {})
    res.status(204).end()
  })

  router.use('/admin', admin)
  return router
}
