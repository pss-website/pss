// Messages sent from the Contact page form, read in the admin (Messages).
// The website sends no emails: the team reads messages in the admin and replies from their own
// email. Visitors' IP addresses are not stored; they are only kept in memory for the spam limits.
import express from 'express'

export const SUBJECTS = ['general', 'volunteer', 'partnership', 'donation']
export const MESSAGE_STATUSES = ['new', 'read', 'done', 'spam']

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const MAX = { name: 120, email: 160, phone: 40, message: 3000 }
const PER_IP = { count: 5, windowMs: 10 * 60 * 1000 } // 5 messages per visitor per 10 minutes
const ALL = { count: 200, windowMs: 60 * 60 * 1000 } // and at most 200 an hour in total

export function migrateMessages(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT 'general',
      message TEXT NOT NULL,
      locale TEXT NOT NULL DEFAULT 'en',
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      read_at TEXT
    );
    CREATE INDEX IF NOT EXISTS contact_messages_created ON contact_messages (created_at);
  `)
}

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max + 1) : '')

function parseMessage(body) {
  const errors = {}
  const m = {
    name: str(body?.name, MAX.name),
    email: str(body?.email, MAX.email).toLowerCase(),
    phone: str(body?.phone, MAX.phone),
    subject: SUBJECTS.includes(body?.subject) ? body.subject : 'general',
    message: typeof body?.message === 'string' ? body.message.replace(/\r\n/g, '\n').trim() : '',
    locale: ['en', 'kh', 'fr'].includes(body?.locale) ? body.locale : 'en',
  }
  if (!m.name) errors.name = 'required'
  else if (m.name.length > MAX.name) errors.name = `max ${MAX.name} characters`
  if (!m.email) errors.email = 'required'
  else if (m.email.length > MAX.email || !EMAIL_RE.test(m.email)) errors.email = 'invalid'
  if (m.phone.length > MAX.phone) errors.phone = `max ${MAX.phone} characters`
  if (!m.message) errors.message = 'required'
  else if (m.message.length > MAX.message) errors.message = `max ${MAX.message} characters`
  return { m, errors }
}

const json = (r) => ({
  id: r.id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  subject: r.subject,
  message: r.message,
  locale: r.locale,
  status: r.status,
  createdAt: r.created_at,
  readAt: r.read_at,
})

export function messageRoutes({ db, requireAdmin }) {
  migrateMessages(db)
  const router = express.Router()

  // ---------- public ----------

  const byIp = new Map()
  let all = []
  const recent = (list, windowMs, now) => list.filter((t) => now - t < windowMs)

  router.post('/messages', express.json({ limit: '32kb' }), (req, res) => {
    const now = Date.now()
    const mine = recent(byIp.get(req.ip) || [], PER_IP.windowMs, now)
    all = recent(all, ALL.windowMs, now)
    if (mine.length >= PER_IP.count || all.length >= ALL.count) {
      console.log('Contact message refused: too many messages')
      return res.status(429).json({ error: 'Too many messages. Please try again later.', code: 'rate' })
    }
    const { m, errors } = parseMessage(req.body)
    if (Object.keys(errors).length) {
      console.log(`Contact message refused: ${Object.keys(errors).join(', ')}`)
      return res.status(400).json({ error: 'Please check the form', errors })
    }

    // Spam check: the form sends how long it was open ("t", in ms) and has a hidden field
    // ("hp_extra") people never see. Bots fill in every field and send at once; a person, even
    // with an autofill tool, takes longer than 10 seconds. Spam is not thrown away but kept
    // under "Spam" in the admin.
    const trap = req.body?.hp_extra
    const filled = typeof trap === 'string' && trap.trim() !== ''
    const openMs = Number(req.body?.t)
    const spam = !Number.isFinite(openMs) || openMs < 1500 || (filled && openMs < 10000)

    const { lastInsertRowid } = db.prepare(
      `INSERT INTO contact_messages (name, email, phone, subject, message, locale, status)
       VALUES (@name, @email, @phone, @subject, @message, @locale, @status)`,
    ).run({ ...m, status: spam ? 'spam' : 'new' })
    console.log(`Contact message #${lastInsertRowid} saved${spam ? ' as spam' : ''}`)
    byIp.set(req.ip, [...mine, now])
    all.push(now)
    res.status(201).json({ ok: true })
  })

  // ---------- admin ----------

  const admin = express.Router()
  admin.use(requireAdmin)

  const counts = () => {
    const rows = db.prepare('SELECT status, COUNT(*) AS n FROM contact_messages GROUP BY status').all()
    const c = { new: 0, read: 0, done: 0, spam: 0 }
    for (const r of rows) c[r.status] = r.n
    return c
  }

  admin.get('/messages', (_req, res) => {
    const rows = db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC, id DESC LIMIT 2000').all()
    res.json({ messages: rows.map(json), counts: counts() })
  })

  // Only the number of new messages, for the badge in the admin menu.
  admin.get('/messages/unread', (_req, res) => res.json({ unread: counts().new }))

  admin.patch('/messages/:id', express.json(), (req, res) => {
    const status = req.body?.status
    if (!MESSAGE_STATUSES.includes(status)) return res.status(400).json({ error: `status must be one of: ${MESSAGE_STATUSES.join(', ')}` })
    const id = Number(req.params.id)
    const row = Number.isInteger(id) && db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(id)
    if (!row) return res.status(404).json({ error: 'Message not found' })
    db.prepare(
      `UPDATE contact_messages SET status = ?, read_at = CASE WHEN ? = 'new' THEN NULL ELSE COALESCE(read_at, datetime('now')) END WHERE id = ?`,
    ).run(status, status, id)
    res.json({ message: json(db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(id)), counts: counts() })
  })

  admin.delete('/messages/:id', (req, res) => {
    const id = Number(req.params.id)
    const result = Number.isInteger(id) ? db.prepare('DELETE FROM contact_messages WHERE id = ?').run(id) : { changes: 0 }
    if (!result.changes) return res.status(404).json({ error: 'Message not found' })
    res.json({ ok: true, counts: counts() })
  })

  router.use('/admin', admin)
  return router
}
