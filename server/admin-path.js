// Shows or changes the address of the admin pages, e.g. when the admin forgot it.
//
//   npm run admin-path                     shows it          (from server/ or the project root)
//   npm run admin-path -- office-pss       changes it
//   docker compose run --rm api node admin-path.js [new-address]          (Docker)
//
// Changing it signs everyone out. The admin can also change it in the admin: Security > Admin address.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { adminPathProblem, ensureAdminPath, ensureAuthTables, getAccount, normalizeAdminPath, setAdminPath } from './auth.js'
import { openDatabase } from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
try {
  process.loadEnvFile(process.env.ENV_FILE || path.join(__dirname, '.env'))
} catch {
  /* no .env file */
}

const db = openDatabase(path.resolve(__dirname, process.env.DATA_DIR || 'data'))
ensureAuthTables(db)
if (!getAccount(db)) {
  console.error('No admin account is set up yet. Run set-admin first.')
  process.exit(1)
}

const wanted = process.argv[2]
if (wanted === undefined) {
  console.log(`Admin pages: /${ensureAdminPath(db, process.env.ADMIN_PATH || 'admin')}`)
} else {
  const next = normalizeAdminPath(wanted)
  const problem = adminPathProblem(next)
  if (problem) {
    console.error(problem)
    process.exit(1)
  }
  setAdminPath(db, next)
  db.prepare('DELETE FROM sessions').run()
  console.log(`Admin pages are now at /${next}. Everyone was signed out.`)
}
db.close()
