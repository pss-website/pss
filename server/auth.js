// Admin sign-in: one admin account (username + password), with server-side sessions.
//
// The account is stored in the database (table admin_account). Create it, or reset a forgotten
// password, on the server with `npm run set-admin`; the admin can change the password from the
// admin pages. Only a hash of the password and hashes of session tokens are stored.
//
// Admin address: the admin pages live at /<admin_path>, stored here and changed by the admin. The
// website's code doesn't contain it: the browser asks POST /api/page-check whether an unknown
// address is the admin one (yes/no, limited per IP), so it can only be found by guessing.
//
// Two-step sign-in (optional, turned on by the admin): after the password, a 6-digit code from an
// authenticator app is asked. `npm run set-admin` turns it off (e.g. when the phone is lost).
import crypto from 'node:crypto'
import express from 'express'
import QRCode from 'qrcode'
import { newSecret, otpauthUri, verifyCode } from './totp.js'

const SESSION_HOURS = 8
const MAX_FAILED = 10 // failed sign-ins per IP...
const FAILED_WINDOW_MS = 15 * 60 * 1000 // ...within 15 minutes, then sign-in is blocked for that IP
export const MIN_PASSWORD = 10
const MAX_PASSWORD = 200

/** Returns why a new password is not accepted, or '' when it is fine. */
export function passwordProblem(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    return `The password must be at least ${MIN_PASSWORD} characters.`
  }
  if (password.length > MAX_PASSWORD) return `The password must be at most ${MAX_PASSWORD} characters.`
  return ''
}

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

// ---------- the account ----------

export function ensureAuthTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_account (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      username TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)
  // Two-step sign-in columns (added to databases made before this feature).
  const columns = db.prepare('PRAGMA table_info(admin_account)').all().map((c) => c.name)
  for (const [name, type] of [['totp_secret', 'TEXT'], ['totp_pending', 'TEXT'], ['totp_last_step', 'INTEGER'], ['admin_path', 'TEXT']]) {
    if (!columns.includes(name)) db.exec(`ALTER TABLE admin_account ADD COLUMN ${name} ${type}`)
  }
}

export function getAccount(db) {
  return (
    db
      .prepare('SELECT username, password_hash, totp_secret, totp_pending, totp_last_step, admin_path FROM admin_account WHERE id = 1')
      .get() || null
  )
}

// ---------- admin address ----------

// First parts of the public site's addresses: the admin address can't be one of them.
const RESERVED_PATHS = new Set([
  'about', 'api', 'assets', 'blog', 'career', 'careers', 'contact', 'get-involved', 'home', 'icons', 'impact', 'programs', 'team',
])

/** Returns why an admin address is not accepted, or '' when it is fine. */
export function adminPathProblem(path) {
  if (typeof path !== 'string' || !/^[a-z0-9][a-z0-9_-]{2,63}$/.test(path)) {
    return 'Use 3-64 lowercase letters, numbers, - or _, starting with a letter or number (e.g. office-pss).'
  }
  if (RESERVED_PATHS.has(path)) return `"${path}" is already a page of the website. Choose another address.`
  return ''
}

export const normalizeAdminPath = (path) => String(path ?? '').trim().replace(/^\/+|\/+$/g, '').toLowerCase()

/** The admin address. Sets it from `initial` (ADMIN_PATH) if the account has none yet. */
export function ensureAdminPath(db, initial) {
  const account = getAccount(db)
  if (!account) return ''
  if (account.admin_path) return account.admin_path
  let path = normalizeAdminPath(initial)
  if (adminPathProblem(path)) path = 'admin'
  setAdminPath(db, path)
  return path
}

export function setAdminPath(db, path) {
  db.prepare('UPDATE admin_account SET admin_path = ? WHERE id = 1').run(path)
}

/** Turns two-step sign-in off (used by set-admin, e.g. when the admin lost their phone). */
export function disableTwoStep(db) {
  return db.prepare('UPDATE admin_account SET totp_secret = NULL, totp_pending = NULL, totp_last_step = NULL WHERE id = 1').run().changes > 0
}

export function saveAccount(db, username, passwordHash) {
  db.prepare(`
    INSERT INTO admin_account (id, username, password_hash) VALUES (1, ?, ?)
    ON CONFLICT (id) DO UPDATE SET username = excluded.username, password_hash = excluded.password_hash,
      updated_at = datetime('now')
  `).run(username, passwordHash)
}

// ---------- sessions ----------

/**
 * legacyUsername / legacyPasswordHash: an account from the older setup (ADMIN_USERNAME and
 * ADMIN_PASSWORD_HASH in .env). It is copied into the database once, if there is no account yet.
 */
export function createAuth({ db, legacyUsername = '', legacyPasswordHash = '', initialAdminPath = '' }) {
  ensureAuthTables(db)
  if (!getAccount(db) && legacyUsername && legacyPasswordHash) {
    saveAccount(db, legacyUsername, legacyPasswordHash)
  }
  ensureAdminPath(db, initialAdminPath)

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

  /** True when the request carries a valid admin session (no reply sent). */
  function isAdmin(req) {
    const header = req.get('authorization') || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    const session = token && findSession.get(sha256(token))
    return !!session && session.expires_at >= Date.now()
  }

  const failed = new Map() // ip -> timestamps of failed sign-ins
  const recentFailures = (ip) => {
    const now = Date.now()
    const list = (failed.get(ip) || []).filter((t) => now - t < FAILED_WINDOW_MS)
    failed.set(ip, list)
    return list
  }

  const router = express.Router()

  /** Sends 429 and returns true when this IP has failed too often. */
  function tooManyFailures(req, res) {
    if (recentFailures(req.ip).length < MAX_FAILED) return false
    res.status(429).json({ error: 'Too many failed attempts. Please wait 15 minutes and try again.' })
    return true
  }
  const fail = (req) => recentFailures(req.ip).push(Date.now())

  /** Checks a code against the account's two-step secret, and remembers it so it can't be used again. */
  function useCode(account, code) {
    const step = verifyCode(account.totp_secret, code, account.totp_last_step ?? -1)
    if (step === null) return false
    db.prepare('UPDATE admin_account SET totp_last_step = ? WHERE id = 1').run(step)
    return true
  }

  router.post('/admin/login', (req, res) => {
    if (tooManyFailures(req, res)) return
    const account = getAccount(db)
    if (!account) {
      return res.status(503).json({ error: 'No admin account is set up yet. Create it on the server (npm run set-admin).' })
    }
    const { username: user, password } = req.body || {}
    // Always run the password check, so a wrong username takes as long as a wrong password.
    const passwordOk = verifyPassword(String(password ?? ''), account.password_hash)
    if (!sameText(user ?? '', account.username) || !passwordOk) {
      fail(req)
      return res.status(401).json({ error: 'Wrong username or password.' })
    }
    // Two-step sign-in: the password was right; now the code from the app is needed too.
    if (account.totp_secret) {
      const code = req.body?.code
      if (!code) return res.json({ twoStepRequired: true })
      if (!useCode(account, code)) {
        fail(req)
        return res.status(401).json({ error: 'Wrong or expired code. Enter the code your app shows now.', twoStepRequired: true })
      }
    }
    failed.delete(req.ip)
    removeExpired.run(Date.now())
    const token = crypto.randomBytes(32).toString('hex')
    const expiresAt = Date.now() + SESSION_HOURS * 60 * 60 * 1000
    db.prepare('INSERT INTO sessions (token_hash, expires_at) VALUES (?, ?)').run(sha256(token), expiresAt)
    res.json({ token, expiresAt, username: account.username })
  })

  router.post('/admin/logout', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash)
    res.status(204).end()
  })

  // The signed-in admin changes the password. The current password is asked again, so nobody can
  // change it from a computer that was left signed in. Wrong guesses count towards the sign-in limit.
  router.post('/admin/password', requireAdmin, (req, res) => {
    if (tooManyFailures(req, res)) return
    const { currentPassword, newPassword } = req.body || {}
    const account = checkCurrentPassword(req, res)
    if (!account) return
    const problem = passwordProblem(newPassword)
    if (problem) return res.status(400).json({ error: problem, errors: { newPassword: problem } })
    if (newPassword === currentPassword) {
      const error = 'Choose a password different from the current one.'
      return res.status(400).json({ error, errors: { newPassword: error } })
    }

    saveAccount(db, account.username, hashPassword(newPassword))
    // Sign out every other browser; this one stays signed in.
    const { changes } = db.prepare('DELETE FROM sessions WHERE token_hash != ?').run(req.sessionTokenHash)
    res.json({ ok: true, signedOutOthers: changes })
  })

  /** Returns the account if req.body.currentPassword is right; otherwise sends 400 and returns null. */
  function checkCurrentPassword(req, res) {
    const account = getAccount(db)
    if (account && verifyPassword(String(req.body?.currentPassword ?? ''), account.password_hash)) return account
    fail(req)
    const error = 'The current password is wrong.'
    res.status(400).json({ error, errors: { currentPassword: error } })
    return null
  }

  const signOutOthers = (req) => db.prepare('DELETE FROM sessions WHERE token_hash != ?').run(req.sessionTokenHash).changes

  // ---------- two-step sign-in ----------

  router.get('/admin/two-step', requireAdmin, (_req, res) => {
    res.json({ enabled: !!getAccount(db)?.totp_secret })
  })

  // 1. Start: the password is asked again; a new secret is made (not active until confirmed).
  router.post('/admin/two-step/setup', requireAdmin, async (req, res) => {
    if (tooManyFailures(req, res)) return
    const account = checkCurrentPassword(req, res)
    if (!account) return
    if (account.totp_secret) return res.status(409).json({ error: 'Two-step sign-in is already on.' })
    const secret = newSecret()
    db.prepare('UPDATE admin_account SET totp_pending = ? WHERE id = 1').run(secret)
    const uri = otpauthUri(secret, account.username)
    const svg = await QRCode.toString(uri, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })
    res.json({ secret, uri, qr: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}` })
  })

  // 2. Confirm with a code from the app: only then is two-step sign-in turned on.
  router.post('/admin/two-step/enable', requireAdmin, (req, res) => {
    if (tooManyFailures(req, res)) return
    const account = getAccount(db)
    if (!account?.totp_pending) return res.status(400).json({ error: 'Start again: the setup has expired.' })
    const step = verifyCode(account.totp_pending, req.body?.code)
    if (step === null) {
      fail(req)
      const error = 'Wrong or expired code. Enter the code your app shows now.'
      return res.status(400).json({ error, errors: { code: error } })
    }
    db.prepare('UPDATE admin_account SET totp_secret = totp_pending, totp_pending = NULL, totp_last_step = ? WHERE id = 1').run(step)
    res.json({ enabled: true, signedOutOthers: signOutOthers(req) })
  })

  // Turn off: needs the password and a current code.
  router.post('/admin/two-step/disable', requireAdmin, (req, res) => {
    if (tooManyFailures(req, res)) return
    const account = checkCurrentPassword(req, res)
    if (!account) return
    if (!account.totp_secret) return res.json({ enabled: false })
    if (!useCode(account, req.body?.code)) {
      fail(req)
      const error = 'Wrong or expired code. Enter the code your app shows now.'
      return res.status(400).json({ error, errors: { code: error } })
    }
    disableTwoStep(db)
    res.json({ enabled: false })
  })

  // ---------- admin address ----------

  // Public: "is this the admin address?" Only yes or no. Wrong guesses are limited per IP; past
  // the limit the answer is always no, so the address can't be found by trying many.
  const MAX_PAGE_MISSES = 60 // per IP per 15 minutes
  const misses = new Map()
  router.post('/page-check', (req, res) => {
    const now = Date.now()
    if (misses.size > 10000) misses.clear() // keep memory bounded
    const list = (misses.get(req.ip) || []).filter((t) => now - t < FAILED_WINDOW_MS)
    misses.set(req.ip, list)
    const guess = normalizeAdminPath(req.body?.path)
    const actual = ensureAdminPath(db, initialAdminPath)
    if (list.length < MAX_PAGE_MISSES && actual && !adminPathProblem(guess) && sameText(guess, actual)) {
      return res.json({ admin: true })
    }
    list.push(now)
    res.json({ admin: false })
  })

  router.get('/admin/admin-path', requireAdmin, (_req, res) => {
    res.json({ path: ensureAdminPath(db, initialAdminPath) })
  })

  // Change the address: needs the password. Other browsers are signed out.
  router.post('/admin/admin-path', requireAdmin, (req, res) => {
    if (tooManyFailures(req, res)) return
    const path = normalizeAdminPath(req.body?.path)
    const problem = adminPathProblem(path)
    if (problem) return res.status(400).json({ error: problem, errors: { path: problem } })
    const account = checkCurrentPassword(req, res)
    if (!account) return
    if (path === account.admin_path) {
      const error = 'This is already the admin address.'
      return res.status(400).json({ error, errors: { path: error } })
    }
    setAdminPath(db, path)
    res.json({ path, signedOutOthers: signOutOthers(req) })
  })

  return { requireAdmin, isAdmin, router, hasAccount: () => !!getAccount(db), adminPath: () => ensureAdminPath(db, initialAdminPath) }
}
