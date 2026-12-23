import express from 'express'
import cors from 'cors'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { openDatabase } from './db.js'
import { contentRoutes } from './content.js'
import { createAuth } from './auth.js'
import { blogRoutes } from './blog.js'
import { eventRoutes } from './events.js'
import { checkinRoutes } from './checkin.js'
import { messageRoutes } from './messages.js'
import {
  APPLICATION_STATUSES,
  hasErrors,
  parseApplication,
  parseJob,
} from './validate.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Load server/.env (or the file named by ENV_FILE) if present (Node >= 20.12 built-in, no dotenv
// needed). Variables already set in the environment win over the file.
try {
  process.loadEnvFile(process.env.ENV_FILE || path.join(__dirname, '.env'))
} catch {
  /* no .env file: rely on real environment variables */
}

const PORT = Number(process.env.PORT) || 3000
const DATA_DIR = path.resolve(__dirname, process.env.DATA_DIR || 'data')
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
const CORS_ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

fs.mkdirSync(UPLOAD_DIR, { recursive: true })
const db = openDatabase(DATA_DIR)

const app = express()
app.disable('x-powered-by')
// The visitor's IP (used to limit wrong sign-ins) comes from X-Forwarded-For, set by the proxies in
// front of the API (Vite in development, Caddy in Docker). Only proxies on private addresses are
// trusted, so a visitor cannot fake their IP.
app.set('trust proxy', 'loopback, linklocal, uniquelocal')
app.use(cors({ origin: CORS_ORIGINS }))
app.use(express.json({ limit: '2mb' }))

// ---------- helpers ----------

const PUBLIC_JOB_COLUMNS = `id, title, department, location, employment_type, summary,
  description, responsibilities, requirements, deadline, created_at, updated_at`

const OPEN_JOB_FILTER = `status = 'published' AND (deadline IS NULL OR deadline >= date('now'))`

function parseId(value) {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

function removeFile(name) {
  if (!name) return
  fs.rm(path.join(UPLOAD_DIR, path.basename(name)), { force: true }, () => {})
}

// Admin sign-in (username + password) and the check used by every admin route.
// An account from the older setup (ADMIN_USERNAME / ADMIN_PASSWORD_HASH in .env) is moved into
// the database the first time.
const { requireAdmin, isAdmin, router: authRoutes, hasAccount } = createAuth({
  db,
  legacyUsername: process.env.ADMIN_USERNAME || '',
  legacyPasswordHash: process.env.ADMIN_PASSWORD_HASH || '',
  // Starting address of the admin pages; after that the admin changes it in Security.
  initialAdminPath: process.env.ADMIN_PATH || 'admin',
})
if (!hasAccount()) {
  console.error('No admin account is set up. Run "npm run set-admin" (in server/) to choose a username and password.')
  process.exit(1)
}
app.use('/api', authRoutes)

// Simple in-memory limit: at most 5 successful applications per IP per 10 minutes.
const submissions = new Map()
const RATE_WINDOW_MS = 10 * 60 * 1000
function recentSubmissions(ip) {
  const now = Date.now()
  const recent = (submissions.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS)
  submissions.set(ip, recent)
  return recent
}
function rateLimitApplications(req, res, next) {
  if (recentSubmissions(req.ip).length >= 5) {
    return res.status(429).json({ error: 'Too many applications. Please try again later.' })
  }
  next()
}

const CV_EXTENSIONS = ['.pdf', '.doc', '.docx']
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) =>
      cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 10 },
  fileFilter: (_req, file, cb) => {
    const ok = CV_EXTENSIONS.includes(path.extname(file.originalname).toLowerCase())
    cb(ok ? null : new Error('CV must be a PDF, DOC or DOCX file'), ok)
  },
})

function uploadCv(req, res, next) {
  upload.single('cv')(req, res, (err) => {
    if (!err) return next()
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? 'CV must be 5 MB or smaller' : err.message || 'Upload failed'
    res.status(400).json({ error: message, errors: { cv: message } })
  })
}

// ---------- public routes ----------

app.get('/api/health', (_req, res) => res.json({ ok: true }))

app.get('/api/jobs', (_req, res) => {
  const jobs = db
    .prepare(`SELECT ${PUBLIC_JOB_COLUMNS} FROM jobs WHERE ${OPEN_JOB_FILTER} ORDER BY created_at DESC, id DESC`)
    .all()
  res.json({ jobs })
})

app.get('/api/jobs/:id', (req, res) => {
  const id = parseId(req.params.id)
  const job = id && db.prepare(`SELECT ${PUBLIC_JOB_COLUMNS} FROM jobs WHERE id = ? AND ${OPEN_JOB_FILTER}`).get(id)
  if (!job) return res.status(404).json({ error: 'Job not found' })
  res.json({ job })
})

app.post('/api/jobs/:id/applications', rateLimitApplications, uploadCv, (req, res) => {
  const id = parseId(req.params.id)
  const job = id && db.prepare(`SELECT id FROM jobs WHERE id = ? AND ${OPEN_JOB_FILTER}`).get(id)
  if (!job) {
    removeFile(req.file?.filename)
    return res.status(404).json({ error: 'This position is no longer open' })
  }

  const { application, errors } = parseApplication(req.body)
  if (!req.file) errors.cv = 'required'
  if (hasErrors(errors)) {
    removeFile(req.file?.filename)
    return res.status(400).json({ error: 'Please check the form', errors })
  }

  const result = db
    .prepare(
      `INSERT INTO applications (job_id, full_name, email, phone, cover_letter, cv_file, cv_original_name)
       VALUES (@job_id, @full_name, @email, @phone, @cover_letter, @cv_file, @cv_original_name)`,
    )
    .run({
      ...application,
      job_id: job.id,
      cv_file: req.file.filename,
      cv_original_name: req.file.originalname.slice(0, 200),
    })

  recentSubmissions(req.ip).push(Date.now())
  res.status(201).json({ id: result.lastInsertRowid })
})

// ---------- admin routes ----------

const admin = express.Router()
admin.use(requireAdmin)

admin.get('/session', (_req, res) => res.json({ ok: true }))

admin.get('/jobs', (_req, res) => {
  const jobs = db
    .prepare(
      `SELECT j.*, (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS application_count,
         (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status = 'new') AS new_count
       FROM jobs j ORDER BY j.created_at DESC, j.id DESC`,
    )
    .all()
  res.json({ jobs })
})

admin.post('/jobs', (req, res) => {
  const { job, errors } = parseJob(req.body)
  if (hasErrors(errors)) return res.status(400).json({ error: 'Please check the form', errors })
  const result = db
    .prepare(
      `INSERT INTO jobs (title, department, location, employment_type, summary, description,
         responsibilities, requirements, deadline, status)
       VALUES (@title, @department, @location, @employment_type, @summary, @description,
         @responsibilities, @requirements, @deadline, @status)`,
    )
    .run(job)
  res.status(201).json({ job: db.prepare('SELECT * FROM jobs WHERE id = ?').get(result.lastInsertRowid) })
})

admin.put('/jobs/:id', (req, res) => {
  const id = parseId(req.params.id)
  const { job, errors } = parseJob(req.body)
  if (hasErrors(errors)) return res.status(400).json({ error: 'Please check the form', errors })
  const result = db
    .prepare(
      `UPDATE jobs SET title = @title, department = @department, location = @location,
         employment_type = @employment_type, summary = @summary, description = @description,
         responsibilities = @responsibilities, requirements = @requirements, deadline = @deadline,
         status = @status, updated_at = datetime('now')
       WHERE id = @id`,
    )
    .run({ ...job, id })
  if (!result.changes) return res.status(404).json({ error: 'Job not found' })
  res.json({ job: db.prepare('SELECT * FROM jobs WHERE id = ?').get(id) })
})

admin.delete('/jobs/:id', (req, res) => {
  const id = parseId(req.params.id)
  const files = db.prepare('SELECT cv_file FROM applications WHERE job_id = ?').all(id)
  const result = db.prepare('DELETE FROM jobs WHERE id = ?').run(id)
  if (!result.changes) return res.status(404).json({ error: 'Job not found' })
  files.forEach((f) => removeFile(f.cv_file))
  res.status(204).end()
})

admin.get('/applications', (req, res) => {
  const jobId = parseId(req.query.job_id)
  const rows = db
    .prepare(
      `SELECT a.id, a.job_id, j.title AS job_title, a.full_name, a.email, a.phone, a.cover_letter,
         a.cv_original_name, a.status, a.created_at
       FROM applications a JOIN jobs j ON j.id = a.job_id
       ${jobId ? 'WHERE a.job_id = ?' : ''}
       ORDER BY a.created_at DESC, a.id DESC`,
    )
    .all(...(jobId ? [jobId] : []))
  res.json({ applications: rows })
})

admin.patch('/applications/:id', (req, res) => {
  const status = req.body?.status
  if (!APPLICATION_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${APPLICATION_STATUSES.join(', ')}` })
  }
  const result = db.prepare('UPDATE applications SET status = ? WHERE id = ?').run(status, parseId(req.params.id))
  if (!result.changes) return res.status(404).json({ error: 'Application not found' })
  res.json({ ok: true })
})

admin.delete('/applications/:id', (req, res) => {
  const id = parseId(req.params.id)
  const row = db.prepare('SELECT cv_file FROM applications WHERE id = ?').get(id)
  if (!row) return res.status(404).json({ error: 'Application not found' })
  db.prepare('DELETE FROM applications WHERE id = ?').run(id)
  removeFile(row.cv_file)
  res.status(204).end()
})

admin.get('/applications/:id/cv', (req, res) => {
  const row = db
    .prepare('SELECT cv_file, cv_original_name FROM applications WHERE id = ?')
    .get(parseId(req.params.id))
  if (!row) return res.status(404).json({ error: 'Application not found' })
  res.download(path.join(UPLOAD_DIR, path.basename(row.cv_file)), row.cv_original_name)
})

app.use('/api/admin', admin)

// Editable page text and images (see content.js).
app.use('/api', contentRoutes({ db, requireAdmin, mediaDir: path.join(DATA_DIR, 'media') }))
app.use('/api', blogRoutes({ db, requireAdmin, blogDir: path.join(DATA_DIR, 'blog') }))
const checkin = checkinRoutes({ db, isAdmin })
app.use('/api', eventRoutes({ db, requireAdmin, eventsDir: path.join(DATA_DIR, 'events'), onPinChange: checkin.forgetEvent }))
app.use('/api', checkin.router)
app.use('/api', messageRoutes({ db, requireAdmin }))

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }))

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

app.listen(PORT, () => {
  console.log(`PSS API listening on http://localhost:${PORT}`)
})
