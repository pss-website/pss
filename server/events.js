// Events: workshops, trainings and other events people can register for, with an agenda.
// Texts in English (required), Khmer and French, like the blog.
//
// News (the blog) and events share one switch in the admin, "News & Events" (setting
// blog_enabled). While it is off, the public API answers 404 and the website hides the links.
// The admin can still preview them.
// Registrations: free, accepted straight away while seats are left. When an event is full, new
// people join the waiting list (if the event has one) and move up when a seat is freed.
// Images (covers and images inside the text) are stored in DATA_DIR/events.
import express from 'express'
import { khMobile } from './phone.js'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { getSetting, setSetting } from './db.js'
import { IMAGE_EXTS, hasSignature } from './content.js'
import { cleanRichText } from './richtext.js'
import { BLOG_LANGS as LANGS, ensureBlogTables, slugify } from './blog.js'

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const IMAGE_FILE = /^[a-f0-9-]+\.(png|jpe?g|webp|gif)$/i
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX = { follow: 3, options: 10, title: 200, summary: 400, body: 200_000, location: 200, url: 500, agenda: 120, agendaText: 200, agendaDetails: 500, objectives: 10, objective: 200, days: 31, questions: 10, question: 200 }
const MAX_FIELD = { name: 120, phone: 40, email: 200, organisation: 150, position: 150, answer: 500 }
export const GENDERS = ['male', 'female', 'other']
export const REG_STATUSES = ['registered', 'waitlist', 'cancelled']

// Provinces with a ticket and a photo frame (src/components/events/tickets/provinces.js).
const PROVINCES = ['phnompenh', 'siemreap', 'battambang', 'kampot', 'kep', 'kampongsom', 'mondulkiri', 'pursat', 'kampongcham', 'kampongchhnang', 'preyveng', 'kampongthom', 'kandal', 'pailin']

// Graduation designs, for tickets and photo frames (src/components/events/tickets/graduates.js).
const GRADUATION = ['gradsky', 'gradgold', 'gradlotus', 'gradclass']

// Ticket designs an event can use; the drawings are in src/components/events/tickets.
const TICKET_STYLES = ['khmer', 'modern', 'career', 'workshop', 'ceremony', 'code', 'ios', 'android', 'ai', 'cyber', 'sunset', 'mountain', 'sky', 'summer', 'winter', 'sea', 'rice', 'harvest', ...GRADUATION, ...PROVINCES]

// Photo frames that come with the website; the drawings are in src/components/events/frames.
const FRAME_STYLES = ['khmer', 'newyear', 'water', 'party', 'modern', 'career', 'workshop', 'ceremony', 'code', 'network', 'ai', 'cyber', 'sunset', 'mountain', 'sky', 'summer', 'winter', 'sea', 'rice', 'harvest', ...GRADUATION, ...PROVINCES]
const MAX_FRAMES = 40

export function ensureEventTables(db) {
  ensureBlogTables(db) // events use the blog's categories as their topic
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      slug          TEXT NOT NULL UNIQUE,
      status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
      category_id   INTEGER REFERENCES blog_categories(id) ON DELETE SET NULL,
      start_date    TEXT NOT NULL,     -- YYYY-MM-DD
      start_time    TEXT,              -- HH:MM, Cambodia time
      end_date      TEXT,              -- several days: the last day
      end_time      TEXT,
      location      TEXT NOT NULL DEFAULT '',
      map_url       TEXT NOT NULL DEFAULT '',
      cover         TEXT,              -- file name in DATA_DIR/events
      title_en TEXT NOT NULL, title_kh TEXT NOT NULL DEFAULT '', title_fr TEXT NOT NULL DEFAULT '',
      summary_en TEXT NOT NULL DEFAULT '', summary_kh TEXT NOT NULL DEFAULT '', summary_fr TEXT NOT NULL DEFAULT '',
      body_en TEXT NOT NULL DEFAULT '', body_kh TEXT NOT NULL DEFAULT '', body_fr TEXT NOT NULL DEFAULT '',
      agenda        TEXT NOT NULL DEFAULT '[]',  -- JSON: [{ day, time, end, kind, title: {en,kh,fr}, details: {en,kh,fr}, objectives: {en: [..], kh, fr}, speaker, place }]
      registration  INTEGER NOT NULL DEFAULT 1,  -- people can register on the website
      capacity      INTEGER,                     -- empty: no limit
      reg_deadline  TEXT,                        -- last day to register
      waitlist      INTEGER NOT NULL DEFAULT 1,  -- when full: waiting list (1) or closed (0)
      questions     TEXT NOT NULL DEFAULT '[]',  -- JSON: [{ id, type: text|yesno|choice, label: {en,kh,fr}, required, follow?: [{ label, required }], options?: [{ id, label }], other?, hidden? }]
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_events_list ON events(status, start_date);
    CREATE TABLE IF NOT EXISTS event_registrations (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id     INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      code         TEXT NOT NULL UNIQUE,           -- shown to the person, e.g. K7Q2MX
      name         TEXT NOT NULL,
      phone        TEXT NOT NULL,
      email        TEXT NOT NULL DEFAULT '',
      organisation TEXT NOT NULL DEFAULT '',
      gender       TEXT NOT NULL DEFAULT '',       -- male | female | other ('' before this was asked)
      position     TEXT NOT NULL DEFAULT '',       -- position or role, e.g. Student, Trainer
      answers      TEXT NOT NULL DEFAULT '{}',     -- JSON: { questionId: answer, 'questionId_f0': first follow-up, ... }
      lang         TEXT NOT NULL DEFAULT 'en',
      status       TEXT NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'waitlist', 'cancelled')),
      promoted     INTEGER NOT NULL DEFAULT 0,     -- moved up from the waiting list (tell them!)
      attended     INTEGER NOT NULL DEFAULT 0,
      attended_at  TEXT,                           -- when they were checked in at the door (ISO, UTC)
      created_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_event_regs ON event_registrations(event_id, status);
  `)
  // Columns added later: databases made before them get them here.
  const cols = db.prepare('PRAGMA table_info(event_registrations)').all().map((c) => c.name)
  if (!cols.includes('gender')) db.exec("ALTER TABLE event_registrations ADD COLUMN gender TEXT NOT NULL DEFAULT ''")
  if (!cols.includes('position')) db.exec("ALTER TABLE event_registrations ADD COLUMN position TEXT NOT NULL DEFAULT ''")
  if (!cols.includes('attended_at')) db.exec('ALTER TABLE event_registrations ADD COLUMN attended_at TEXT')
  // PIN for volunteers at the door: they can check people in, nothing else.
  const eventCols = db.prepare('PRAGMA table_info(events)').all().map((c) => c.name)
  if (!eventCols.includes('checkin_pin')) db.exec("ALTER TABLE events ADD COLUMN checkin_pin TEXT NOT NULL DEFAULT ''")
  // Photo frames people can use for this event: ids of FRAME_STYLES and file names in DATA_DIR/events.
  if (!eventCols.includes('frames')) db.exec("ALTER TABLE events ADD COLUMN frames TEXT NOT NULL DEFAULT '[]'")
  if (!eventCols.includes('ticket_style')) db.exec("ALTER TABLE events ADD COLUMN ticket_style TEXT NOT NULL DEFAULT 'khmer'")
}

export const eventsEnabled = (db) => getSetting(db, 'blog_enabled', '0') === '1' // one switch with the blog

// ---------- helpers ----------

const today = () => new Date().toISOString().slice(0, 10)
const parseJson = (text, fallback) => {
  try {
    const v = JSON.parse(text || '')
    return v ?? fallback
  } catch {
    return fallback
  }
}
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
function snippet(html, length = 180) {
  const text = textOf(html)
  if (text.length <= length) return text
  const cut = text.slice(0, length)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), length - 30)).trim()}…`
}

function countsOf(db, id) {
  const c = { registered: 0, waitlist: 0, cancelled: 0, attended: 0 }
  for (const r of db.prepare('SELECT status, COUNT(*) AS n, SUM(attended) AS a FROM event_registrations WHERE event_id = ? GROUP BY status').all(id)) {
    c[r.status] = r.n
    c.attended += r.a || 0
  }
  return c
}

/** Can people register now? open | waitlist | full | closed (deadline passed) | past | none (no registration). */
function registrationOf(row, counts) {
  const seatsLeft = row.capacity ? Math.max(0, row.capacity - counts.registered) : null
  let state = 'open'
  if (!row.registration) state = 'none'
  else if ((row.end_date || row.start_date) < today()) state = 'past'
  else if (row.reg_deadline && today() > row.reg_deadline) state = 'closed'
  else if (seatsLeft === 0) state = row.waitlist ? 'waitlist' : 'full'
  return { state, capacity: row.capacity, seatsLeft, deadline: row.reg_deadline, waitlist: !!row.waitlist }
}

/** An event as the website shows it. `full` adds the text, agenda and form questions. */
function eventJson(db, row, { full = false, admin = false } = {}) {
  const counts = countsOf(db, row.id)
  const ev = {
    id: row.id,
    slug: row.slug,
    categoryId: row.category_id,
    startDate: row.start_date,
    startTime: row.start_time,
    endDate: row.end_date,
    endTime: row.end_time,
    location: row.location,
    mapUrl: row.map_url,
    cover: row.cover ? `/api/events/images/${row.cover}` : null,
    past: (row.end_date || row.start_date) < today(),
    title: {},
    summary: {},
    registration: registrationOf(row, counts),
    ticketStyle: row.ticket_style,
    frames: parseJson(row.frames, []).map((f) => (FRAME_STYLES.includes(f) ? f : `/api/events/images/${f}`)),
    agendaCount: parseJson(row.agenda, []).length,
    updatedAt: row.updated_at,
  }
  for (const l of LANGS) {
    ev.title[l] = row[`title_${l}`]
    ev.summary[l] = row[`summary_${l}`] || (row[`body_${l}`] ? snippet(row[`body_${l}`]) : '')
  }
  if (full) {
    ev.body = {}
    for (const l of LANGS) ev.body[l] = row[`body_${l}`]
    ev.agenda = parseJson(row.agenda, [])
    // A hidden question stays in the admin (with its answers) but is not on the form.
    ev.questions = parseJson(row.questions, []).filter((q) => admin || !q.hidden)
  }
  if (admin) {
    ev.status = row.status
    ev.counts = counts
    ev.capacity = row.capacity
    ev.registrationOn = !!row.registration
    ev.regDeadline = row.reg_deadline
    ev.waitlist = !!row.waitlist
    if (full) {
      ev.summaryOwn = {}
      for (const l of LANGS) ev.summaryOwn[l] = row[`summary_${l}`]
    }
  }
  return ev
}

const categories = (db) =>
  db.prepare('SELECT * FROM blog_categories ORDER BY sort_order, id').all()
    .map((r) => ({ id: r.id, slug: r.slug, color: r.color, name: { en: r.name_en, kh: r.name_kh, fr: r.name_fr } }))

export const PUBLIC_WHERE = `status = 'published'`
// Upcoming first (soonest first), then past ones (most recent first).
const ORDER = `CASE WHEN COALESCE(end_date, start_date) >= date('now') THEN 0 ELSE 1 END,
  CASE WHEN COALESCE(end_date, start_date) >= date('now') THEN start_date END ASC,
  start_date DESC, id DESC`

function publicList(db) {
  return {
    categories: categories(db),
    events: db.prepare(`SELECT * FROM events WHERE ${PUBLIC_WHERE} ORDER BY ${ORDER}`).all().map((r) => eventJson(db, r)),
  }
}

/** Moves people from the waiting list into freed seats (oldest first). */
function promoteWaitlist(db, eventId) {
  const ev = db.prepare('SELECT capacity FROM events WHERE id = ?').get(eventId)
  if (!ev) return
  const waiting = db.prepare("SELECT id FROM event_registrations WHERE event_id = ? AND status = 'waitlist' ORDER BY id").all(eventId)
  if (!waiting.length) return
  const taken = db.prepare("SELECT COUNT(*) AS n FROM event_registrations WHERE event_id = ? AND status = 'registered'").get(eventId).n
  const free = ev.capacity ? ev.capacity - taken : waiting.length
  for (const w of waiting.slice(0, Math.max(0, free))) {
    db.prepare("UPDATE event_registrations SET status = 'registered', promoted = 1 WHERE id = ?").run(w.id)
  }
}

export function newCode(db) {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O or 1/I
  for (;;) {
    const bytes = crypto.randomBytes(6)
    const code = [...bytes].map((b) => letters[b % letters.length]).join('')
    if (!db.prepare('SELECT 1 FROM event_registrations WHERE code = ?').get(code)) return code
  }
}

export const digits = (phone) => String(phone).replace(/\D/g, '')

// ---------- validation ----------

function readEvent(body, db) {
  const errors = {}
  const str = (v) => (typeof v === 'string' ? v.trim() : '')
  const ml = (v) => Object.fromEntries(LANGS.map((l) => [l, str(v?.[l])]))
  const out = { title: {}, summary: {}, body: {} }

  for (const l of LANGS) {
    out.title[l] = str(body?.title?.[l])
    out.summary[l] = str(body?.summary?.[l]).replace(/\s+/g, ' ')
    const rawBody = typeof body?.body?.[l] === 'string' ? body.body[l] : ''
    if (rawBody.length > MAX.body) errors[`body_${l}`] = 'This text is too long.'
    out.body[l] = cleanRichText(rawBody, { allowImages: true })
    if (out.title[l].length > MAX.title) errors[`title_${l}`] = `At most ${MAX.title} characters.`
    if (out.summary[l].length > MAX.summary) errors[`summary_${l}`] = `At most ${MAX.summary} characters.`
  }
  if (!out.title.en) errors.title_en = 'The English title is required.'

  out.status = body?.status === 'published' ? 'published' : 'draft'
  out.categoryId = body?.categoryId ? Number(body.categoryId) : null
  if (out.categoryId && !db.prepare('SELECT 1 FROM blog_categories WHERE id = ?').get(out.categoryId)) errors.categoryId = 'Choose a topic.'

  out.startDate = str(body?.startDate)
  if (!DATE_RE.test(out.startDate)) errors.startDate = out.startDate ? 'Use a valid date.' : 'The date is required.'
  out.endDate = str(body?.endDate) || null
  if (out.endDate && !DATE_RE.test(out.endDate)) errors.endDate = 'Use a valid date.'
  else if (out.endDate && out.endDate < out.startDate) errors.endDate = 'The last day must be after the first day.'
  if (out.endDate === out.startDate) out.endDate = null
  out.startTime = str(body?.startTime) || null
  out.endTime = str(body?.endTime) || null
  if (out.startTime && !TIME_RE.test(out.startTime)) errors.startTime = 'Use a valid time.'
  if (out.endTime && !TIME_RE.test(out.endTime)) errors.endTime = 'Use a valid time.'
  else if (out.endTime && out.startTime && !out.endDate && out.endTime <= out.startTime) errors.endTime = 'The end must be after the start.'

  out.location = str(body?.location).slice(0, MAX.location)
  out.mapUrl = str(body?.mapUrl).slice(0, MAX.url)
  if (out.mapUrl && !/^https:\/\//i.test(out.mapUrl)) errors.mapUrl = 'Use a link starting with https://'

  out.slug = slugify(str(body?.slug) || out.title.en)
  if (body?.slug && !SLUG_RE.test(str(body.slug))) errors.slug = 'Use lowercase letters, numbers and - only.'
  const cover = body?.cover ? path.basename(String(body.cover)) : null
  out.cover = cover && IMAGE_FILE.test(cover) ? cover : null

  // Agenda. Each item is on a day of the event (1 = first day); breaks are shown more quietly.
  const days = DATE_RE.test(out.startDate) && out.endDate && DATE_RE.test(out.endDate)
    ? Math.round((Date.parse(out.endDate) - Date.parse(out.startDate)) / 86400000) + 1
    : 1
  if (days > MAX.days && !errors.endDate) errors.endDate = `At most ${MAX.days} days.`
  const agenda = Array.isArray(body?.agenda) ? body.agenda : []
  if (agenda.length > MAX.agenda) errors.agenda = `At most ${MAX.agenda} agenda items.`
  // Objectives come as a list or as text with one objective per line ("- " or "• " in front is dropped).
  const objectiveList = (v) => (Array.isArray(v) ? v : typeof v === 'string' ? v.split('\n') : [])
    .map((x) => str(x).replace(/^[-•*·]\s*/, '').replace(/\s+/g, ' ').slice(0, MAX.objective))
    .filter(Boolean)
    .slice(0, MAX.objectives)
  out.agenda = agenda.slice(0, MAX.agenda).map((a, i) => {
    const item = {
      day: Number.isInteger(a?.day) && a.day >= 1 ? a.day : 1,
      kind: a?.kind === 'break' ? 'break' : 'session',
      time: str(a?.time) || '',
      end: str(a?.end) || '',
      title: Object.fromEntries(LANGS.map((l) => [l, str(a?.title?.[l]).slice(0, MAX.agendaText)])),
      details: Object.fromEntries(LANGS.map((l) => [l, str(a?.details?.[l]).replace(/\s+/g, ' ').slice(0, MAX.agendaDetails)])),
      objectives: Object.fromEntries(LANGS.map((l) => [l, a?.kind === 'break' ? [] : objectiveList(a?.objectives?.[l])])),
      speaker: str(a?.speaker).slice(0, MAX.agendaText),
      place: str(a?.place).slice(0, MAX.agendaText),
    }
    if (!item.title.en) errors[`agenda_${i}`] = 'Each agenda item needs an English title.'
    else if ((item.time && !TIME_RE.test(item.time)) || (item.end && !TIME_RE.test(item.end))) errors[`agenda_${i}`] = 'Use valid times.'
    else if (item.day > days) errors[`agenda_${i}`] = `This item is on day ${item.day}, but the event has ${days === 1 ? 'only 1 day' : `${days} days`}. Change its day or the event's last day.`
    return item
  })

  // Registration
  out.registration = body?.registration !== false
  const cap = body?.capacity === '' || body?.capacity == null ? null : Number(body.capacity)
  if (cap !== null && (!Number.isInteger(cap) || cap < 1 || cap > 100000)) errors.capacity = 'Use a whole number (or leave empty for no limit).'
  out.capacity = cap
  out.regDeadline = str(body?.regDeadline) || null
  if (out.regDeadline && !DATE_RE.test(out.regDeadline)) errors.regDeadline = 'Use a valid date.'
  out.waitlist = body?.waitlist !== false
  out.ticketStyle = str(body?.ticketStyle) || TICKET_STYLES[0]
  const frames = (Array.isArray(body?.frames) ? body.frames : []).map((f) => (FRAME_STYLES.includes(f) ? f : path.basename(str(f))))
  out.frames = [...new Set(frames)].filter((f) => FRAME_STYLES.includes(f) || IMAGE_FILE.test(f))
  if (out.frames.length > MAX_FRAMES) errors.frames = `At most ${MAX_FRAMES} frames.`
  if (!TICKET_STYLES.includes(out.ticketStyle)) errors.ticketStyle = 'Choose one of the ticket designs.'

  const questions = Array.isArray(body?.questions) ? body.questions : []
  if (questions.length > MAX.questions) errors.questions = `At most ${MAX.questions} questions.`
  const ids = new Set()
  out.questions = questions.slice(0, MAX.questions).map((q, i) => {
    let id = /^[a-z0-9]{4,16}$/.test(str(q?.id)) ? str(q.id) : crypto.randomBytes(4).toString('hex')
    while (ids.has(id)) id = crypto.randomBytes(4).toString('hex')
    ids.add(id)
    const label = ml(q?.label)
    for (const l of LANGS) label[l] = label[l].slice(0, MAX.question)
    if (!label.en) errors[`question_${i}`] = 'Each question needs an English label.'
    const type = ['yesno', 'choice', 'number'].includes(q?.type) ? q.type : 'text'
    const out = { id, type, label, required: q?.required === true }
    if (q?.hidden === true) out.hidden = true
    if (type === 'number') {
      // A whole number between min and max, e.g. Age: 1 to 100. Never negative.
      const whole = (v, d) => (v === '' || v == null ? d : Number(v))
      out.min = whole(q?.min, 0)
      out.max = whole(q?.max, 100)
      if (![out.min, out.max].every((n) => Number.isInteger(n) && n >= 0 && n <= 100000) || out.min > out.max) {
        errors[`question_${i}`] = 'Number: use whole numbers from 0, with the smallest first.'
      }
    }
    if (type === 'yesno') {
      // Boxes shown when the answer is "Yes", e.g. "Generation" (required) and "Class".
      const follow = (Array.isArray(q?.follow) ? q.follow : []).slice(0, MAX.follow).map((x) => {
        const label = ml(x?.label)
        for (const l of LANGS) label[l] = label[l].slice(0, MAX.question)
        return { label, required: x?.required === true }
      }).filter((x) => x.label.en)
      if (follow.length) out.follow = follow
    }
    if (type === 'choice') {
      // One answer from a list, e.g. Gender: Male / Female; "other" adds a box to write in.
      const optIds = new Set()
      out.options = (Array.isArray(q?.options) ? q.options : []).slice(0, MAX.options).map((x) => {
        let oid = /^[a-z0-9]{4,16}$/.test(str(x?.id)) ? str(x.id) : crypto.randomBytes(3).toString('hex')
        while (optIds.has(oid) || oid === 'other') oid = crypto.randomBytes(3).toString('hex')
        optIds.add(oid)
        const label = ml(x?.label)
        for (const l of LANGS) label[l] = label[l].slice(0, MAX.question)
        return { id: oid, label }
      }).filter((x) => x.label.en)
      out.other = q?.other === true
      if (out.options.length + (out.other ? 1 : 0) < 2) errors[`question_${i}`] = 'A choice question needs at least 2 answers (in English).'
    }
    return out
  })
  return { event: out, errors }
}

function readRegistration(body, ev) {
  const errors = {}
  const str = (v) => (typeof v === 'string' ? v.trim() : '')
  const out = {
    name: str(body?.name).replace(/\s+/g, ' '),
    phone: str(body?.phone),
    email: str(body?.email).toLowerCase(),
    organisation: str(body?.organisation).replace(/\s+/g, ' '),
    gender: GENDERS.includes(body?.gender) ? body.gender : '',
    position: str(body?.position).replace(/\s+/g, ' '),
    lang: LANGS.includes(body?.lang) ? body.lang : 'en',
    answers: {},
  }
  if (!out.name) errors.name = 'required'
  if (!out.organisation) errors.organisation = 'required'
  if (!out.gender) errors.gender = 'required'
  if (!out.phone) errors.phone = 'required'
  else {
    const kh = khMobile(out.phone) // Cambodian mobile only: Cellcard, Smart, Metfone, Seatel
    if (kh.ok) out.phone = kh.phone
    else errors.phone = 'invalid'
  }
  if (!out.email) errors.email = 'required'
  else if (!EMAIL_RE.test(out.email)) errors.email = 'invalid'
  for (const [k, max] of Object.entries(MAX_FIELD)) {
    if (k !== 'answer' && out[k] && out[k].length > max) errors[k] = 'too_long'
  }
  for (const q of parseJson(ev.questions, []).filter((x) => !x.hidden)) {
    let a = str(body?.answers?.[q.id]).slice(0, MAX_FIELD.answer)
    if (q.type === 'yesno' && a && a !== 'yes' && a !== 'no') a = ''
    if (q.type === 'choice' && a && !(a === 'other' ? q.other : (q.options || []).some((o) => o.id === a))) a = ''
    if (q.type === 'number' && a) {
      const n = /^\d{1,6}$/.test(a) ? Number(a) : NaN
      if (!(n >= (q.min ?? 0) && n <= (q.max ?? 100))) { errors[`q_${q.id}`] = 'range'; continue }
      a = String(n)
    }
    if (q.required && !a) errors[`q_${q.id}`] = 'required'
    if (a) out.answers[q.id] = a
    if (q.type === 'choice' && a === 'other') {
      const v = str(body?.answers?.[`${q.id}_other`]).slice(0, MAX_FIELD.answer)
      if (v) out.answers[`${q.id}_other`] = v
      else errors[`q_${q.id}_other`] = 'required'
    }
    if (q.type === 'yesno' && a === 'yes') {
      ;(q.follow || []).forEach((x, i) => {
        const key = `${q.id}_f${i}`
        const v = str(body?.answers?.[key]).slice(0, MAX_FIELD.answer)
        if (x.required && !v) errors[`q_${key}`] = 'required'
        if (v) out.answers[key] = v
      })
    }
  }
  if (body?.consent !== true) errors.consent = 'required'
  return { reg: out, errors }
}

// ---------- routes ----------

export function eventRoutes({ db, requireAdmin, eventsDir, onPinChange }) {
  ensureEventTables(db)
  fs.mkdirSync(eventsDir, { recursive: true })
  const router = express.Router()

  // ----- public -----

  const off = (res) => res.status(404).json({ error: 'Not found', enabled: false })

  router.get('/events', (_req, res) => {
    if (!eventsEnabled(db)) return off(res)
    res.set('Cache-Control', 'no-cache')
    res.json({ enabled: true, ...publicList(db) })
  })

  router.get('/events/:slug', (req, res) => {
    if (!eventsEnabled(db)) return off(res)
    const row = db.prepare(`SELECT * FROM events WHERE slug = ? AND ${PUBLIC_WHERE}`).get(req.params.slug)
    if (!row) return res.status(404).json({ error: 'Event not found' })
    res.set('Cache-Control', 'no-cache')
    res.json({ event: eventJson(db, row, { full: true }), categories: categories(db) })
  })

  // Sign-up. A few per visitor every 10 minutes, so bots can't fill the seats.
  const recent = new Map()
  router.post('/events/:slug/register', (req, res) => {
    if (!eventsEnabled(db)) return off(res)
    const now = Date.now()
    const times = (recent.get(req.ip) || []).filter((t) => now - t < 10 * 60 * 1000)
    if (times.length >= 5) return res.status(429).json({ error: 'Too many registrations. Please try again later.', code: 'rate' })
    if (recent.size > 5000) recent.clear()

    const row = db.prepare(`SELECT * FROM events WHERE slug = ? AND ${PUBLIC_WHERE}`).get(req.params.slug)
    if (!row) return res.status(404).json({ error: 'Event not found' })
    // A hidden field people never fill in: if it is filled, it's a bot. Pretend it worked.
    if (req.body?.website) return res.status(201).json({ status: 'registered', code: newCode(db).replace(/./g, 'X') })

    const { reg, errors } = readRegistration(req.body, row)
    if (Object.keys(errors).length) return res.status(400).json({ error: 'Please check the highlighted fields.', errors })

    const result = db.transaction(() => {
      const state = registrationOf(row, countsOf(db, row.id)).state
      if (!['open', 'waitlist'].includes(state)) return { status: 409, body: { error: 'Registration is closed.', code: state } }
      const same = db.prepare("SELECT status, code, phone, email FROM event_registrations WHERE event_id = ? AND status != 'cancelled'").all(row.id)
        .find((r) => digits(r.phone) === digits(reg.phone) || (reg.email && r.email === reg.email))
      if (same) return { status: 409, body: { error: 'You are already registered.', code: 'already', status: same.status } }
      const status = state === 'open' ? 'registered' : 'waitlist'
      const code = newCode(db)
      db.prepare(`INSERT INTO event_registrations (event_id, code, name, phone, email, organisation, gender, position, answers, lang, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(row.id, code, reg.name, reg.phone, reg.email, reg.organisation, reg.gender, reg.position, JSON.stringify(reg.answers), reg.lang, status)
      return { status: 201, body: { status, code } }
    })()
    if (result.status === 201) recent.set(req.ip, [...times, now])
    res.status(result.status).json(result.body)
  })

  router.use('/events/images', express.static(eventsDir, {
    immutable: true, maxAge: '365d', index: false,
    setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
  }))

  // ----- admin -----

  const admin = express.Router()
  admin.use(requireAdmin)
  const getRow = (id) => db.prepare('SELECT * FROM events WHERE id = ?').get(Number(id))

  admin.get('/events', (_req, res) => {
    const rows = db.prepare(`SELECT * FROM events ORDER BY ${ORDER}`).all()
    res.json({ enabled: eventsEnabled(db), categories: categories(db), events: rows.map((r) => eventJson(db, r, { admin: true })), today: today() })
  })

  admin.get('/events/item/:id', (req, res) => {
    const row = getRow(req.params.id)
    if (!row) return res.status(404).json({ error: 'Event not found' })
    res.json({ event: eventJson(db, row, { full: true, admin: true }) })
  })

  // Preview for the signed-in admin: works while events are off, drafts open by their address.
  admin.get('/events/preview', (_req, res) => res.json({ enabled: eventsEnabled(db), preview: true, ...publicList(db) }))
  admin.get('/events/preview/:slug', (req, res) => {
    const row = db.prepare('SELECT * FROM events WHERE slug = ?').get(req.params.slug)
    if (!row) return res.status(404).json({ error: 'Event not found' })
    res.json({ preview: true, enabled: eventsEnabled(db), draft: row.status !== 'published', event: eventJson(db, row, { full: true }), categories: categories(db) })
  })

  admin.put('/events/settings', (req, res) => {
    if (typeof req.body?.enabled !== 'boolean') return res.status(400).json({ error: 'enabled must be true or false' })
    setSetting(db, 'blog_enabled', req.body.enabled ? '1' : '0') // the News & Events switch
    res.json({ enabled: req.body.enabled })
  })

  function saveEvent(req, res, id) {
    const existing = id ? getRow(id) : null
    if (id && !existing) return res.status(404).json({ error: 'Event not found' })
    const { event: e, errors } = readEvent(req.body, db)
    if (Object.keys(errors).length) return res.status(400).json({ error: 'Please check the highlighted fields.', errors })
    if (e.cover && !fs.existsSync(path.join(eventsDir, e.cover))) e.cover = existing?.cover || null
    e.frames = e.frames.filter((f) => FRAME_STYLES.includes(f) || fs.existsSync(path.join(eventsDir, f)))
    let slug = e.slug || 'event'
    for (let n = 2; db.prepare('SELECT 1 FROM events WHERE slug = ? AND id != ?').get(slug, id || 0); n++) slug = `${e.slug || 'event'}-${n}`

    const values = {
      slug, status: e.status, category_id: e.categoryId, start_date: e.startDate, start_time: e.startTime, end_date: e.endDate,
      end_time: e.endTime, location: e.location, map_url: e.mapUrl, cover: e.cover, agenda: JSON.stringify(e.agenda),
      registration: e.registration ? 1 : 0, capacity: e.capacity, reg_deadline: e.regDeadline, waitlist: e.waitlist ? 1 : 0,
      ticket_style: e.ticketStyle, frames: JSON.stringify(e.frames), questions: JSON.stringify(e.questions),
    }
    for (const l of LANGS) {
      values[`title_${l}`] = e.title[l]
      values[`summary_${l}`] = e.summary[l]
      values[`body_${l}`] = e.body[l]
    }
    const cols = Object.keys(values)
    let newId = id
    db.transaction(() => {
      if (existing) {
        db.prepare(`UPDATE events SET ${cols.map((c) => `${c} = @${c}`).join(', ')}, updated_at = datetime('now') WHERE id = @id`).run({ ...values, id })
      } else {
        newId = db.prepare(`INSERT INTO events (${cols.join(', ')}) VALUES (${cols.map((c) => `@${c}`).join(', ')})`).run(values).lastInsertRowid
      }
      promoteWaitlist(db, newId) // more seats: people on the waiting list move up
    })()
    removeUnusedImages()
    res.status(existing ? 200 : 201).json({ event: eventJson(db, getRow(newId), { full: true, admin: true }) })
  }

  admin.post('/events/item', (req, res) => saveEvent(req, res, 0))
  admin.put('/events/item/:id', (req, res) => saveEvent(req, res, Number(req.params.id) || -1))

  admin.delete('/events/item/:id', (req, res) => {
    const { changes } = db.prepare('DELETE FROM events WHERE id = ?').run(Number(req.params.id))
    if (!changes) return res.status(404).json({ error: 'Event not found' })
    removeUnusedImages({ now: true })
    res.status(204).end()
  })

  // ----- registrations -----

  const regJson = (r) => ({
    id: r.id, code: r.code, name: r.name, phone: r.phone, email: r.email, organisation: r.organisation, gender: r.gender, position: r.position,
    answers: parseJson(r.answers, {}), lang: r.lang, status: r.status, promoted: !!r.promoted, attended: !!r.attended, attendedAt: r.attended_at, createdAt: r.created_at,
  })

  admin.get('/events/item/:id/registrations', (req, res) => {
    const row = getRow(req.params.id)
    if (!row) return res.status(404).json({ error: 'Event not found' })
    const regs = db.prepare('SELECT * FROM event_registrations WHERE event_id = ? ORDER BY id').all(row.id)
    res.json({ event: eventJson(db, row, { full: true, admin: true }), registrations: regs.map(regJson) })
  })

  // Change status (registered / waitlist / cancelled), attendance, or clear the "moved up" flag.
  // Check-in PIN: made on first use; "new" makes another one (volunteers signed in with the old one are signed out).
  admin.post('/events/item/:id/checkin-pin', (req, res) => {
    const row = getRow(req.params.id)
    if (!row) return res.status(404).json({ error: 'Event not found' })
    let pin = row.checkin_pin
    if (!pin || req.body?.new === true) {
      pin = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0')
      db.prepare('UPDATE events SET checkin_pin = ? WHERE id = ?').run(pin, row.id)
      onPinChange?.(row.id)
    }
    res.json({ pin, slug: row.slug })
  })

  admin.patch('/events/registrations/:id', (req, res) => {
    const reg = db.prepare('SELECT * FROM event_registrations WHERE id = ?').get(Number(req.params.id))
    if (!reg) return res.status(404).json({ error: 'Registration not found' })
    const b = req.body || {}
    if (b.status !== undefined && !REG_STATUSES.includes(b.status)) return res.status(400).json({ error: `status must be one of: ${REG_STATUSES.join(', ')}` })
    db.transaction(() => {
      if (b.status !== undefined && b.status !== reg.status) {
        db.prepare('UPDATE event_registrations SET status = ?, promoted = 0 WHERE id = ?').run(b.status, reg.id)
      }
      if (typeof b.attended === 'boolean' && b.attended !== !!reg.attended) {
        db.prepare('UPDATE event_registrations SET attended = ?, attended_at = ? WHERE id = ?').run(b.attended ? 1 : 0, b.attended ? new Date().toISOString() : null, reg.id)
      }
      if (b.promoted === false) db.prepare('UPDATE event_registrations SET promoted = 0 WHERE id = ?').run(reg.id)
      if (reg.status === 'registered' && b.status && b.status !== 'registered') promoteWaitlist(db, reg.event_id)
    })()
    res.json({ registration: regJson(db.prepare('SELECT * FROM event_registrations WHERE id = ?').get(reg.id)) })
  })

  admin.delete('/events/registrations/:id', (req, res) => {
    const reg = db.prepare('SELECT * FROM event_registrations WHERE id = ?').get(Number(req.params.id))
    if (!reg) return res.status(404).json({ error: 'Registration not found' })
    db.transaction(() => {
      db.prepare('DELETE FROM event_registrations WHERE id = ?').run(reg.id)
      if (reg.status === 'registered') promoteWaitlist(db, reg.event_id)
    })()
    res.status(204).end()
  })

  // ----- images -----

  const upload = multer({
    storage: multer.diskStorage({
      destination: eventsDir,
      filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 2 },
  })
  admin.post('/events/images', (req, res) => {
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
      res.status(201).json({ file: req.file.filename, url: `/api/events/images/${req.file.filename}` })
    })
  })

  // Deletes images no event uses (recent ones are kept: they may belong to an event being written).
  function removeUnusedImages({ now = false } = {}) {
    const used = new Set()
    for (const row of db.prepare(`SELECT cover, frames, ${LANGS.map((l) => `body_${l}`).join(', ')} FROM events`).all()) {
      if (row.cover) used.add(row.cover)
      for (const f of parseJson(row.frames, [])) used.add(f)
      for (const l of LANGS) {
        for (const m of String(row[`body_${l}`]).matchAll(/\/api\/events\/images\/([a-f0-9-]+\.[a-z]+)/gi)) used.add(m[1])
      }
    }
    const cutoff = Date.now() - (now ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000)
    for (const name of fs.readdirSync(eventsDir)) {
      if (used.has(name)) continue
      const file = path.join(eventsDir, name)
      if (fs.statSync(file).mtimeMs < cutoff) fs.rm(file, { force: true }, () => {})
    }
  }

  router.use('/admin', admin)
  return router
}
