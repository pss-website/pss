import express from 'express'
import cors from 'cors'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { openDatabase } from './db.js'
import { contentRoutes, hasSignature, IMAGE_EXTS } from './content.js'
import { createAuth } from './auth.js'
import { blogRoutes } from './blog.js'
import { eventRoutes } from './events.js'
import { checkinRoutes } from './checkin.js'
import { messageRoutes } from './messages.js'
import { shareRoutes } from './share.js'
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
const JOB_PHOTO_DIR = path.join(DATA_DIR, 'jobs')
const CORS_ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

fs.mkdirSync(UPLOAD_DIR, { recursive: true })
fs.mkdirSync(JOB_PHOTO_DIR, { recursive: true })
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

const PUBLIC_JOB_COLUMNS = `id, title, department, location, reports_to, employment_type, summary,
  announcement, description, responsibilities, requirements, deadline, created_at, updated_at`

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
const CERTIFICATE_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png']
const MAX_CERTIFICATES = 5
const upload = multer({
  defParamCharset: 'utf8', // keep Khmer and French file names readable
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) =>
      cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 + MAX_CERTIFICATES, fields: 10 },
  fileFilter: (_req, file, cb) => {
    const isCertificate = file.fieldname === 'certificates'
    const allowed = isCertificate ? CERTIFICATE_EXTENSIONS : CV_EXTENSIONS
    if (allowed.includes(path.extname(file.originalname).toLowerCase())) return cb(null, true)
    const err = new Error(isCertificate ? 'Certificates must be PDF, JPG or PNG files' : 'CV must be a PDF, DOC or DOCX file')
    err.field = file.fieldname
    cb(err)
  },
})

const applicationFiles = upload.fields([
  { name: 'cv', maxCount: 1 },
  { name: 'certificates', maxCount: MAX_CERTIFICATES },
])
function uploadApplicationFiles(req, res, next) {
  applicationFiles(req, res, (err) => {
    if (!err) return next()
    // LIMIT_FILE_COUNT names no field; only extra certificates can cause it.
    const field = err.field === 'certificates' || err.code === 'LIMIT_FILE_COUNT' ? 'certificates' : 'cv'
    let message = err.message || 'Upload failed'
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = field === 'cv' ? 'CV must be 5 MB or smaller' : 'Each certificate must be 5 MB or smaller'
    } else if (field === 'certificates' && ['LIMIT_UNEXPECTED_FILE', 'LIMIT_FILE_COUNT'].includes(err.code)) {
      message = `You can upload at most ${MAX_CERTIFICATES} certificates`
    }
    res.status(400).json({ error: message, errors: { [field]: message } })
  })
}

function parseCertificates(json) {
  try {
    const list = JSON.parse(json)
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

// CV names saved before file names were read as UTF-8 look like "Callerâ€™s": read them again.
function readableName(name) {
  if (!/[\u0080-\u00ff]/.test(name) || /[^\u0000-\u00ff]/.test(name)) return name
  const fixed = Buffer.from(name, 'latin1').toString('utf8')
  return fixed.includes('\ufffd') ? name : fixed
}

/** Deletes the CV and certificates of an application row. */
function removeApplicationFiles(row) {
  removeFile(row.cv_file)
  parseCertificates(row.certificates).forEach((c) => removeFile(c.file))
}

// ---------- job photos (for the share picture, see share.js) ----------

const uploadPhoto = multer({
  storage: multer.diskStorage({
    destination: JOB_PHOTO_DIR,
    filename: (_req, file, cb) =>
      cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 2 },
  fileFilter: (_req, file, cb) => {
    const ok = IMAGE_EXTS.includes(path.extname(file.originalname).toLowerCase())
    cb(ok ? null : new Error(`The photo must be: ${IMAGE_EXTS.join(', ')}`), ok)
  },
})

/** The photo to save: an uploaded file, '' for none; the current one when the form doesn't send it. */
function jobPhoto(value, current = '') {
  if (value === undefined) return current
  const name = typeof value === 'string' ? path.basename(value) : ''
  return /^[a-f0-9-]+\.[a-z]+$/.test(name) && fs.existsSync(path.join(JOB_PHOTO_DIR, name)) ? name : ''
}

// Deletes photos no job uses. Ones younger than a day are kept: the job may still be being written.
function removeUnusedPhotos() {
  const used = new Set(db.prepare("SELECT photo FROM jobs WHERE photo != ''").all().map((r) => r.photo))
  const cutoff = Date.now() - 24 * 60 * 60 * 1000
  for (const name of fs.readdirSync(JOB_PHOTO_DIR)) {
    const file = path.join(JOB_PHOTO_DIR, name)
    if (!used.has(name) && fs.statSync(file).mtimeMs < cutoff) fs.rm(file, { force: true }, () => {})
  }
}

// ---------- public routes ----------

app.get('/api/health', (_req, res) => res.json({ ok: true }))

app.get('/api/jobs', (_req, res) => {
  const jobs = db
    .prepare(`SELECT ${PUBLIC_JOB_COLUMNS} FROM jobs WHERE ${OPEN_JOB_FILTER} ORDER BY created_at DESC, id DESC`)
    .all()
  res.json({ jobs })
})

// Photos have random, never-reused names, so they can be cached forever.
app.use('/api/jobs/images', express.static(JOB_PHOTO_DIR, {
  immutable: true, maxAge: '365d', index: false,
  setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
}))

app.get('/api/jobs/:id', (req, res) => {
  const id = parseId(req.params.id)
  const job = id && db.prepare(`SELECT ${PUBLIC_JOB_COLUMNS} FROM jobs WHERE id = ? AND ${OPEN_JOB_FILTER}`).get(id)
  if (!job) return res.status(404).json({ error: 'Job not found' })
  res.json({ job })
})

app.post('/api/jobs/:id/applications', rateLimitApplications, uploadApplicationFiles, (req, res) => {
  const cv = req.files?.cv?.[0]
  const certificates = req.files?.certificates || []
  const discardUploads = () => [cv, ...certificates].forEach((f) => removeFile(f?.filename))

  const id = parseId(req.params.id)
  const job = id && db.prepare(`SELECT id FROM jobs WHERE id = ? AND ${OPEN_JOB_FILTER}`).get(id)
  if (!job) {
    discardUploads()
    return res.status(404).json({ error: 'This position is no longer open' })
  }

  const { application, errors } = parseApplication(req.body)
  if (!cv) errors.cv = 'required'
  if (hasErrors(errors)) {
    discardUploads()
    return res.status(400).json({ error: 'Please check the form', errors })
  }

  const result = db
    .prepare(
      `INSERT INTO applications (job_id, full_name, email, phone, cover_letter, expected_salary, cv_file, cv_original_name, certificates)
       VALUES (@job_id, @full_name, @email, @phone, @cover_letter, @expected_salary, @cv_file, @cv_original_name, @certificates)`,
    )
    .run({
      ...application,
      job_id: job.id,
      cv_file: cv.filename,
      cv_original_name: cv.originalname.slice(0, 200),
      certificates: JSON.stringify(certificates.map((f) => ({ file: f.filename, name: f.originalname.slice(0, 200) }))),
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

// Photo upload. Returns the file name to save with the job.
admin.post('/jobs/images', (req, res) => {
  uploadPhoto.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'The photo must be 8 MB or smaller.' : err.message })
    }
    if (!req.file) return res.status(400).json({ error: 'Choose a photo.' })
    if (!hasSignature(req.file.path, path.extname(req.file.filename))) {
      fs.rm(req.file.path, { force: true }, () => {})
      return res.status(400).json({ error: 'The file is not a valid image.' })
    }
    res.status(201).json({ file: req.file.filename })
  })
})

admin.post('/jobs', (req, res) => {
  const { job, errors } = parseJob(req.body)
  if (hasErrors(errors)) return res.status(400).json({ error: 'Please check the form', errors })
  const result = db
    .prepare(
      `INSERT INTO jobs (title, department, location, reports_to, employment_type, summary, announcement, description,
         responsibilities, requirements, deadline, status, photo)
       VALUES (@title, @department, @location, @reports_to, @employment_type, @summary, @announcement, @description,
         @responsibilities, @requirements, @deadline, @status, @photo)`,
    )
    .run({ ...job, photo: jobPhoto(req.body?.photo) })
  removeUnusedPhotos()
  res.status(201).json({ job: db.prepare('SELECT * FROM jobs WHERE id = ?').get(result.lastInsertRowid) })
})

admin.put('/jobs/:id', (req, res) => {
  const id = parseId(req.params.id)
  const { job, errors } = parseJob(req.body)
  if (hasErrors(errors)) return res.status(400).json({ error: 'Please check the form', errors })
  const existing = db.prepare('SELECT photo FROM jobs WHERE id = ?').get(id)
  const result = db
    .prepare(
      `UPDATE jobs SET title = @title, department = @department, location = @location, reports_to = @reports_to,
         employment_type = @employment_type, summary = @summary, announcement = @announcement, description = @description,
         responsibilities = @responsibilities, requirements = @requirements, deadline = @deadline,
         status = @status, photo = @photo, updated_at = datetime('now')
       WHERE id = @id`,
    )
    .run({ ...job, id, photo: jobPhoto(req.body?.photo, existing?.photo) })
  if (!result.changes) return res.status(404).json({ error: 'Job not found' })
  removeUnusedPhotos()
  res.json({ job: db.prepare('SELECT * FROM jobs WHERE id = ?').get(id) })
})

admin.delete('/jobs/:id', (req, res) => {
  const id = parseId(req.params.id)
  const files = db.prepare('SELECT cv_file, certificates FROM applications WHERE job_id = ?').all(id)
  const result = db.prepare('DELETE FROM jobs WHERE id = ?').run(id)
  if (!result.changes) return res.status(404).json({ error: 'Job not found' })
  files.forEach(removeApplicationFiles)
  removeUnusedPhotos()
  res.status(204).end()
})

admin.get('/applications', (req, res) => {
  const jobId = parseId(req.query.job_id)
  const rows = db
    .prepare(
      `SELECT a.id, a.job_id, j.title AS job_title, a.full_name, a.email, a.phone, a.cover_letter,
         a.expected_salary, a.cv_original_name, a.certificates, a.status, a.created_at
       FROM applications a JOIN jobs j ON j.id = a.job_id
       ${jobId ? 'WHERE a.job_id = ?' : ''}
       ORDER BY a.created_at DESC, a.id DESC`,
    )
    .all(...(jobId ? [jobId] : []))
  // Certificates: only the original names; the files are downloaded by position.
  res.json({
    applications: rows.map((r) => ({ ...r, cv_original_name: readableName(r.cv_original_name), certificates: parseCertificates(r.certificates).map((c) => c.name) })),
  })
})

// Several at once: { ids: [1, 2], status }.
admin.patch('/applications', (req, res) => {
  const { ids, status } = req.body || {}
  if (!APPLICATION_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${APPLICATION_STATUSES.join(', ')}` })
  }
  if (!Array.isArray(ids) || !ids.length || ids.length > 10000 || !ids.every((id) => Number.isInteger(id) && id > 0)) {
    return res.status(400).json({ error: 'Choose at least one application' })
  }
  const update = db.prepare('UPDATE applications SET status = ? WHERE id = ?')
  const changed = db.transaction(() => ids.reduce((n, id) => n + update.run(status, id).changes, 0))()
  res.json({ ok: true, changed })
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
  const row = db.prepare('SELECT cv_file, certificates FROM applications WHERE id = ?').get(id)
  if (!row) return res.status(404).json({ error: 'Application not found' })
  db.prepare('DELETE FROM applications WHERE id = ?').run(id)
  removeApplicationFiles(row)
  res.status(204).end()
})

admin.get('/applications/:id/cv', (req, res) => {
  const row = db
    .prepare('SELECT cv_file, cv_original_name FROM applications WHERE id = ?')
    .get(parseId(req.params.id))
  if (!row) return res.status(404).json({ error: 'Application not found' })
  res.download(path.join(UPLOAD_DIR, path.basename(row.cv_file)), readableName(row.cv_original_name))
})

admin.get('/applications/:id/certificates/:index', (req, res) => {
  const row = db.prepare('SELECT certificates FROM applications WHERE id = ?').get(parseId(req.params.id))
  const certificate = row && parseCertificates(row.certificates)[Number(req.params.index)]
  if (!certificate) return res.status(404).json({ error: 'Certificate not found' })
  res.download(path.join(UPLOAD_DIR, path.basename(certificate.file)), certificate.name)
})

app.use('/api/admin', admin)

// Editable page text and images (see content.js).
app.use('/api', contentRoutes({ db, requireAdmin, mediaDir: path.join(DATA_DIR, 'media') }))
app.use('/api', blogRoutes({ db, requireAdmin, blogDir: path.join(DATA_DIR, 'blog') }))
const checkin = checkinRoutes({ db, isAdmin })
app.use('/api', eventRoutes({ db, requireAdmin, eventsDir: path.join(DATA_DIR, 'events'), onPinChange: checkin.forgetEvent }))
app.use('/api', checkin.router)
app.use('/api', messageRoutes({ db, requireAdmin }))
// Previews of links shared on Facebook, Telegram, etc. (see share.js).
app.use('/api', shareRoutes({
  db, openJobFilter: OPEN_JOB_FILTER, jobsDir: JOB_PHOTO_DIR, blogDir: path.join(DATA_DIR, 'blog'), eventsDir: path.join(DATA_DIR, 'events'),
}))

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }))

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

app.listen(PORT, () => {
  console.log(`PSS API listening on http://localhost:${PORT}`)
})
