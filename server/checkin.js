// Check-in at the door: scan the QR code on a ticket, type its code, or search a name or phone.
// Open to the admin, and to volunteers who know the event's check-in PIN: a PIN only opens
// check-in for that one event (no admin pages, no editing).
import express from 'express'
import { khMobile } from './phone.js'
import crypto from 'node:crypto'
import { EMAIL_RE, GENDERS, digits, newCode } from './events.js'

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex')
const SESSION_HOURS = 18 // a long event day
const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/ // the letters codes use (see newCode)

/** The code in a scan or in what was typed: "PSS-EVENT:6JMCK3", "6jm ck3" or "6JMCK3". */
function readCode(input) {
  const text = String(input ?? '').toUpperCase().slice(0, 200)
  const word = text.split(/[^A-Z0-9]+/).reverse().find((w) => CODE_RE.test(w))
  if (word) return word
  const compact = text.replace(/[^A-Z0-9]/g, '')
  return CODE_RE.test(compact) ? compact : null
}
const MAX = { name: 120, phone: 40, email: 200, organisation: 150, position: 150 }

export function checkinRoutes({ db, isAdmin }) {
  const router = express.Router()
  const sessions = new Map() // sha256(token) -> { eventId, expires }
  const failures = new Map() // ip -> times of wrong PINs

  const eventBySlug = (slug) => db.prepare('SELECT * FROM events WHERE slug = ?').get(String(slug))
  const now = () => new Date().toISOString()

  /** Signs volunteers out of an event (after a new PIN). */
  function forgetEvent(eventId) {
    for (const [k, s] of sessions) if (s.eventId === eventId) sessions.delete(k)
  }

  function eventSummary(ev) {
    const title = { en: ev.title_en, kh: ev.title_kh, fr: ev.title_fr }
    return { slug: ev.slug, title, startDate: ev.start_date, endDate: ev.end_date, startTime: ev.start_time, endTime: ev.end_time, location: ev.location }
  }

  function stats(eventId) {
    const r = db.prepare(`SELECT
        SUM(status = 'registered') AS registered,
        SUM(status = 'registered' AND attended = 1) AS arrived,
        SUM(status = 'waitlist') AS waitlist
      FROM event_registrations WHERE event_id = ?`).get(eventId)
    return { registered: r.registered || 0, arrived: r.arrived || 0, waitlist: r.waitlist || 0 }
  }

  // What a volunteer sees of a person: enough to recognise them, the phone only in part.
  const brief = (r) => ({
    id: r.id, code: r.code, name: r.name, organisation: r.organisation, position: r.position, gender: r.gender,
    phoneEnd: digits(r.phone).slice(-3), status: r.status, attended: !!r.attended, attendedAt: r.attended_at,
  })

  function recent(eventId) {
    return db.prepare(`SELECT * FROM event_registrations WHERE event_id = ? AND attended = 1 AND attended_at IS NOT NULL
      ORDER BY attended_at DESC LIMIT 8`).all(eventId).map(brief)
  }

  /** Admin, or a volunteer signed in with this event's PIN. */
  function access(req, res, next) {
    const ev = eventBySlug(req.params.slug)
    if (!ev) return res.status(404).json({ error: 'Event not found' })
    req.ev = ev
    if (isAdmin(req)) {
      req.byAdmin = true
      return next()
    }
    const header = req.get('authorization') || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    const s = token && sessions.get(sha256(token))
    if (s && s.eventId === ev.id && s.expires > Date.now()) return next()
    res.status(401).json({ error: 'Enter the check-in PIN.', code: 'pin' })
  }

  // ----- sign in with the PIN -----

  router.post('/checkin/:slug/login', (req, res) => {
    const ip = req.ip
    const times = (failures.get(ip) || []).filter((t) => Date.now() - t < 15 * 60 * 1000)
    if (times.length >= 8) return res.status(429).json({ error: 'Too many wrong PINs. Wait 15 minutes and try again.' })
    const ev = eventBySlug(req.params.slug)
    const pin = String(req.body?.pin ?? '').replace(/\D/g, '')
    const ok = ev && ev.checkin_pin && pin.length === ev.checkin_pin.length &&
      crypto.timingSafeEqual(Buffer.from(pin), Buffer.from(ev.checkin_pin))
    if (!ok) {
      times.push(Date.now())
      failures.set(ip, times)
      if (failures.size > 5000) failures.clear()
      return res.status(401).json({ error: 'Wrong PIN.' })
    }
    failures.delete(ip)
    const token = crypto.randomBytes(32).toString('hex')
    sessions.set(sha256(token), { eventId: ev.id, expires: Date.now() + SESSION_HOURS * 3600 * 1000 })
    if (sessions.size > 2000) for (const [k, s] of sessions) if (s.expires < Date.now()) sessions.delete(k)
    res.json({ token })
  })

  // ----- the check-in screen -----

  router.get('/checkin/:slug', access, (req, res) => {
    res.set('Cache-Control', 'no-store')
    res.json({ event: eventSummary(req.ev), stats: stats(req.ev.id), recent: recent(req.ev.id), admin: !!req.byAdmin })
  })

  /** Marks a person as arrived, and says how it went: ok, already, waitlist, cancelled. */
  function arrive(ev, reg) {
    if (reg.status === 'cancelled') return { result: 'cancelled', person: brief(reg) }
    if (reg.status === 'waitlist') return { result: 'waitlist', person: brief(reg) }
    if (reg.attended) return { result: 'already', person: brief(reg) }
    db.prepare('UPDATE event_registrations SET attended = 1, attended_at = ? WHERE id = ?').run(now(), reg.id)
    return { result: 'ok', person: brief(db.prepare('SELECT * FROM event_registrations WHERE id = ?').get(reg.id)) }
  }

  // A scanned QR code or a typed code.
  router.post('/checkin/:slug/code', access, (req, res) => {
    const code = readCode(req.body?.code)
    if (!code) return res.json({ result: 'not_found', stats: stats(req.ev.id) })
    const reg = db.prepare('SELECT * FROM event_registrations WHERE event_id = ? AND code = ?').get(req.ev.id, code)
    if (!reg) {
      // A ticket for another event: say which, so the volunteer can send the person the right way.
      const other = db.prepare(`SELECT e.title_en FROM event_registrations r JOIN events e ON e.id = r.event_id WHERE r.code = ?`).get(code)
      return res.json({ result: other ? 'other_event' : 'not_found', code, otherEvent: other?.title_en || null, stats: stats(req.ev.id) })
    }
    res.json({ ...arrive(req.ev, reg), stats: stats(req.ev.id) })
  })

  // Search by name, phone or code, for people without their ticket.
  router.get('/checkin/:slug/find', access, (req, res) => {
    const q = String(req.query.q ?? '').trim().slice(0, 80)
    if (q.length < 2) return res.json({ people: [] })
    const qDigits = digits(q)
    const rows = db.prepare('SELECT * FROM event_registrations WHERE event_id = ? ORDER BY name').all(req.ev.id)
    const words = q.toLowerCase().split(/\s+/)
    const people = rows.filter((r) => {
      if (qDigits.length >= 3 && digits(r.phone).includes(qDigits)) return true
      if (r.code === q.toUpperCase()) return true
      const hay = `${r.name} ${r.organisation} ${r.email}`.toLowerCase()
      return words.every((w) => hay.includes(w))
    }).slice(0, 12).map(brief)
    res.json({ people })
  })

  // Check in someone found in the search, or undo a check-in made by mistake.
  router.post('/checkin/:slug/people/:id', access, (req, res) => {
    const reg = db.prepare('SELECT * FROM event_registrations WHERE id = ? AND event_id = ?').get(Number(req.params.id), req.ev.id)
    if (!reg) return res.status(404).json({ error: 'Not found' })
    if (req.body?.arrived === false) {
      db.prepare('UPDATE event_registrations SET attended = 0, attended_at = NULL WHERE id = ?').run(reg.id)
      return res.json({ result: 'undone', person: brief(db.prepare('SELECT * FROM event_registrations WHERE id = ?').get(reg.id)), stats: stats(req.ev.id) })
    }
    res.json({ ...arrive(req.ev, reg), stats: stats(req.ev.id) })
  })

  // Someone who did not register: added and checked in at once (even when the event is full: they are here).
  router.post('/checkin/:slug/walkin', access, (req, res) => {
    const b = req.body || {}
    const str = (v, max) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '')
    const p = {
      name: str(b.name, MAX.name), phone: str(b.phone, MAX.phone), email: str(b.email, MAX.email).toLowerCase(),
      organisation: str(b.organisation, MAX.organisation), position: str(b.position, MAX.position),
      gender: GENDERS.includes(b.gender) ? b.gender : '',
    }
    const errors = {}
    if (!p.name) errors.name = 'Required'
    if (!p.gender) errors.gender = 'Required'
    if (!p.phone) errors.phone = 'Required'
    else {
      const kh = khMobile(p.phone) // Cambodian mobile only: Cellcard, Smart, Metfone, Seatel
      if (kh.ok) p.phone = kh.phone
      else errors.phone = 'Enter a Cambodian mobile number (Cellcard, Smart, Metfone or Seatel)'
    }
    if (p.email && !EMAIL_RE.test(p.email)) errors.email = 'Enter a valid email'
    if (!p.organisation) errors.organisation = 'Required'
    if (Object.keys(errors).length) return res.status(400).json({ error: 'Please check the form.', errors })

    const same = db.prepare('SELECT * FROM event_registrations WHERE event_id = ?').all(req.ev.id)
      .find((r) => digits(r.phone) === digits(p.phone) || (p.email && r.email === p.email))
    if (same) return res.json({ result: 'exists', person: brief(same), stats: stats(req.ev.id) })

    const code = newCode(db)
    const info = db.prepare(`INSERT INTO event_registrations
        (event_id, code, name, phone, email, organisation, gender, position, answers, lang, status, attended, attended_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, '{}', 'en', 'registered', 1, ?)`)
      .run(req.ev.id, code, p.name, p.phone, p.email, p.organisation, p.gender, p.position, now())
    res.status(201).json({ result: 'walkin', person: brief(db.prepare('SELECT * FROM event_registrations WHERE id = ?').get(info.lastInsertRowid)), stats: stats(req.ev.id) })
  })

  // The printable sign-in sheet: everyone registered, by name.
  router.get('/checkin/:slug/sheet', access, (req, res) => {
    res.set('Cache-Control', 'no-store')
    const people = db.prepare(`SELECT * FROM event_registrations WHERE event_id = ? AND status = 'registered' ORDER BY name COLLATE NOCASE`).all(req.ev.id)
      .map((r) => ({ code: r.code, name: r.name, gender: r.gender, phone: r.phone, organisation: r.organisation, position: r.position, attended: !!r.attended }))
    res.json({ event: eventSummary(req.ev), people })
  })

  return { router, forgetEvent }
}
