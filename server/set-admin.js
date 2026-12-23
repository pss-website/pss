// Creates the admin account, or resets its username and password (e.g. a forgotten password),
// turns two-step sign-in off (e.g. a lost phone) and signs out every open admin session.
// Takes effect at once: no restart needed.
//
//   npm run set-admin            (from server/)   or   npm run set-admin   (from the project root)
//   docker compose run --rm api node set-admin.js                         (Docker)
//
// You are asked for the username and the password (typed twice, hidden).
// Non-interactive use: pipe "username\npassword\n" on stdin.
// The signed-in admin can also change the password from the admin pages.
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'
import { disableTwoStep, ensureAdminPath, ensureAuthTables, getAccount, hashPassword, passwordProblem, saveAccount } from './auth.js'
import { openDatabase } from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ENV_FILE = process.env.ENV_FILE || path.join(__dirname, '.env')

// The .env file only matters here for DATA_DIR (where the database is).
try {
  process.loadEnvFile(ENV_FILE)
} catch {
  /* no .env file */
}

const db = openDatabase(path.resolve(__dirname, process.env.DATA_DIR || 'data'))
ensureAuthTables(db)
const currentUsername = getAccount(db)?.username || process.env.ADMIN_USERNAME || ''

async function ask() {
  if (!process.stdin.isTTY) {
    const lines = fs.readFileSync(0, 'utf8').split(/\r?\n/)
    return { username: lines[0]?.trim() || currentUsername, password: lines[1] ?? '', confirm: lines[1] ?? '' }
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
  const question = (q, hidden = false) =>
    new Promise((resolve) => {
      if (hidden) {
        // Hide what is typed: print the prompt, then swallow the echoed characters.
        process.stdout.write(q)
        rl._writeToOutput = () => {}
      }
      rl.question(hidden ? '' : q, (answer) => {
        if (hidden) {
          rl._writeToOutput = (s) => process.stdout.write(s)
          process.stdout.write('\n')
        }
        resolve(answer)
      })
    })
  const username = (await question(`Admin username${currentUsername ? ` [${currentUsername}]` : ''}: `)).trim() || currentUsername
  const password = await question('New password: ', true)
  const confirm = await question('Repeat the password: ', true)
  rl.close()
  return { username, password, confirm }
}

function fail(message) {
  console.error(message)
  db.close()
  process.exit(1)
}

const { username, password, confirm } = await ask()
if (!username || !/^[A-Za-z0-9._@-]{3,64}$/.test(username)) {
  fail('The username must be 3-64 characters: letters, numbers, . _ @ -')
}
const problem = passwordProblem(password)
if (problem) fail(problem)
if (password !== confirm) fail('The two passwords are different.')

const hadTwoStep = !!getAccount(db)?.totp_secret
saveAccount(db, username, hashPassword(password))
disableTwoStep(db)
const adminPath = ensureAdminPath(db, process.env.ADMIN_PATH || 'admin')
db.prepare('DELETE FROM sessions').run() // sign out everyone
db.close()

// The account used to live in .env (ADMIN_USERNAME, ADMIN_PASSWORD_HASH); remove those lines so
// an old password hash isn't left lying around.
if (fs.existsSync(ENV_FILE)) {
  const env = fs.readFileSync(ENV_FILE, 'utf8')
  const cleaned = env
    .replace(/^# The admin account \(one admin\)[^\n]*\r?\n#[^\n]*\r?\n/m, '')
    .replace(/^ADMIN_(USERNAME|PASSWORD_HASH|TOKEN)=.*(\r?\n|$)/gm, '')
  if (cleaned !== env) fs.writeFileSync(ENV_FILE, cleaned)
}

console.log(`Admin account saved for "${username}". Everyone was signed out; sign in with the new password.`)
console.log(`Admin pages: /${adminPath}  (change it in the admin: Security > Admin address)`)
if (hadTwoStep) console.log('Two-step sign-in was turned off. Turn it on again in the admin (Security).')
