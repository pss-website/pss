import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'

export function openDatabase(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true })

  const db = new Database(path.join(dataDir, 'pss.db'))
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  db.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      title            TEXT NOT NULL,
      department       TEXT NOT NULL DEFAULT '',
      location         TEXT NOT NULL DEFAULT '',
      employment_type  TEXT NOT NULL DEFAULT 'full_time',
      summary          TEXT NOT NULL DEFAULT '',
      description      TEXT NOT NULL DEFAULT '',
      responsibilities TEXT NOT NULL DEFAULT '',
      requirements     TEXT NOT NULL DEFAULT '',
      deadline         TEXT,
      status           TEXT NOT NULL DEFAULT 'draft',
      created_at       TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS applications (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id           INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      full_name        TEXT NOT NULL,
      email            TEXT NOT NULL,
      phone            TEXT NOT NULL DEFAULT '',
      cover_letter     TEXT NOT NULL DEFAULT '',
      cv_file          TEXT NOT NULL,
      cv_original_name TEXT NOT NULL,
      status           TEXT NOT NULL DEFAULT 'new',
      created_at       TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Page text edited in the admin. Overrides the built-in text in src/i18n/*.json.
    -- key is the dotted translation key, e.g. 'home.hero.title'.
    CREATE TABLE IF NOT EXISTS content (
      locale     TEXT NOT NULL,
      key        TEXT NOT NULL,
      value      TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (locale, key)
    );

    -- Images/documents replaced in the admin. key is the file's path under src/assets,
    -- e.g. 'images/staffs/BUNNA.png'; file is the uploaded file in data/media.
    CREATE TABLE IF NOT EXISTS media (
      key           TEXT PRIMARY KEY,
      file          TEXT NOT NULL,
      original_name TEXT NOT NULL,
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Editable lists (team members, partner logos). items is a JSON array; when a list has
    -- no row here the website shows its built-in list.
    CREATE TABLE IF NOT EXISTS lists (
      id         TEXT PRIMARY KEY,
      items      TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Website switches set in the admin, e.g. blog_enabled = '1'.
    CREATE TABLE IF NOT EXISTS settings (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
    CREATE INDEX IF NOT EXISTS idx_applications_job ON applications(job_id);
  `)

  // Columns added after the first release.
  const cols = db.prepare('PRAGMA table_info(applications)').all().map((c) => c.name)
  if (!cols.includes('expected_salary')) db.exec("ALTER TABLE applications ADD COLUMN expected_salary TEXT NOT NULL DEFAULT ''")
  // Certificates: JSON array of { file, name } (file is in data/uploads, name is the original name).
  if (!cols.includes('certificates')) db.exec("ALTER TABLE applications ADD COLUMN certificates TEXT NOT NULL DEFAULT '[]'")

  // Photo for the job's share picture: file name in data/jobs (empty: the standard photo).
  const jobCols = db.prepare('PRAGMA table_info(jobs)').all().map((c) => c.name)
  if (!jobCols.includes('photo')) db.exec("ALTER TABLE jobs ADD COLUMN photo TEXT NOT NULL DEFAULT ''")
  // Announcement description: formatted text about the organisation, shown before the role (optional).
  if (!jobCols.includes('announcement')) db.exec("ALTER TABLE jobs ADD COLUMN announcement TEXT NOT NULL DEFAULT ''")
  if (!jobCols.includes('reports_to')) db.exec("ALTER TABLE jobs ADD COLUMN reports_to TEXT NOT NULL DEFAULT ''")

  return db
}

export function getSetting(db, key, fallback = '') {
  return db.prepare('SELECT value FROM settings WHERE key = ?').get(key)?.value ?? fallback
}

export function setSetting(db, key, value) {
  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
  ).run(key, String(value))
}
