// Admin sign-in: one admin account (username + password), with server-side sessions.
//
// The account is configured in server/.env (ADMIN_USERNAME, ADMIN_PASSWORD_HASH); set or change it
// with `npm run set-admin`. Only a hash of the password and hashes of session tokens are stored.
import crypto from 'node:crypto'
import express from 'express'

const SESSION_HOURS = 8
const MAX_FAILED = 10 // failed sign-ins per IP...
const FAILED_WINDOW_MS = 15 * 60 * 1000 // ...within 15 minutes, then sign-in is blocked for that IP

// ---------- password hashing (scrypt) ----------

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 }

export function hashPassword(password) {
  const salt = crypto.randomBytes(16)
  const hash = crypto.scryptSync(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p })
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64'), hash.toString('base64')].join(':')
}

function verifyPassword(password, stored) {
  const [algo, N, r, p, salt, hash] = String(stored).split(':')
  if (algo !== 'scrypt' || !salt || !hash) return false
  const expected = Buffer.from(hash, 'base64')
  const actual = crypto.scryptSync(String(password), Buffer.from(salt, 'base64'), expected.length, {
    N: Number(N), r: Number(r), p: Number(p),
  })
  return crypto.timingSafeEqual(actual, expected)
}

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex')

function sameText(a, b) {
  const x = Buffer.from(sha256(String(a)))
  const y = Buffer.from(sha256(String(b)))
  return crypto.timingSafeEqual(x, y)
}

// ---------- sessions ----------

export function createAuth({ db, username, passwordHash }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)

  const findSession = db.prepare('SELECT expires_at FROM sessions WHERE token_hash = ?')
  const removeExpired = db.prepare('DELETE FROM sessions WHERE expires_at < ?')

  function requireAdmin(req, res, next) {
    const header = req.get('authorization') || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    const session = token && findSession.get(sha256(token))
    if (!session || session.expires_at < Date.now()) {
      return res.status(401).json({ error: 'Please sign in again.' })
    }
    req.sessionTokenHash = sha256(token)
    next()
  }

  const failed = new Map() // ip -> timestamps of failed sign-ins
  const recentFailures = (ip) => {
    const now = Date.now()
    const list = (failed.get(ip) || []).filter((t) => now - t < FAILED_WINDOW_MS)
    failed.set(ip, list)
    return list
  }

  const router = express.Router()

  router.post('/admin/login', (req, res) => {
    if (recentFailures(req.ip).length >= MAX_FAILED) {
      return res.status(429).json({ error: 'Too many failed sign-ins. Please wait 15 minutes and try again.' })
    }
    const { username: user, password } = req.body || {}
    // Always run the password check, so a wrong username takes as long as a wrong password.
    const passwordOk = verifyPassword(String(password ?? ''), passwordHash)
    if (!sameText(user ?? '', username) || !passwordOk) {
      recentFailures(req.ip).push(Date.now())
      return res.status(401).json({ error: 'Wrong username or password.' })
    }
    failed.delete(req.ip)
    removeExpired.run(Date.now())
    const token = crypto.randomBytes(32).toString('hex')
    const expiresAt = Date.now() + SESSION_HOURS * 60 * 60 * 1000
    db.prepare('INSERT INTO sessions (token_hash, expires_at) VALUES (?, ?)').run(sha256(token), expiresAt)
    res.json({ token, expiresAt, username })
  })

  router.post('/admin/logout', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash)
    res.status(204).end()
  })

  return { requireAdmin, router }
}
