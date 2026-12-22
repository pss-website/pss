// Sets the admin username and password in server/.env, and signs out every open admin session.
//
//   npm run set-admin            (from server/)   or   npm run set-admin   (from the project root)
//
// You are asked for the username and the password (typed twice, hidden).
// Non-interactive use: pipe "username\npassword\n" on stdin.
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'
import { hashPassword } from './auth.js'
import { openDatabase } from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ENV_FILE = process.env.ENV_FILE || path.join(__dirname, '.env')
const EXAMPLE_FILE = path.join(__dirname, '.env.example')
const MIN_PASSWORD = 10

function readEnv() {
  return fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, 'utf8') : fs.readFileSync(EXAMPLE_FILE, 'utf8')
}

function setVar(text, name, value) {
  const line = `${name}=${value}`
  const re = new RegExp(`^${name}=.*$`, 'm')
  return re.test(text) ? text.replace(re, line) : `${text.replace(/\s*$/, '')}\n${line}\n`
}

async function ask() {
  if (!process.stdin.isTTY) {
    const lines = fs.readFileSync(0, 'utf8').split(/\r?\n/)
    return { username: lines[0]?.trim(), password: lines[1] ?? '', confirm: lines[1] ?? '' }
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
  const current = /^ADMIN_USERNAME=(.*)$/m.exec(readEnv())?.[1]?.trim()
  const username = (await question(`Admin username${current ? ` [${current}]` : ''}: `)).trim() || current
  const password = await question('New password: ', true)
  const confirm = await question('Repeat the password: ', true)
  rl.close()
  return { username, password, confirm }
}

const { username, password, confirm } = await ask()
if (!username || !/^[A-Za-z0-9._@-]{3,64}$/.test(username)) {
  console.error('The username must be 3-64 characters: letters, numbers, . _ @ -')
  process.exit(1)
}
if (password.length < MIN_PASSWORD) {
  console.error(`The password must be at least ${MIN_PASSWORD} characters.`)
  process.exit(1)
}
if (password !== confirm) {
  console.error('The two passwords are different.')
  process.exit(1)
}

let env = readEnv()
env = setVar(env, 'ADMIN_USERNAME', username)
env = setVar(env, 'ADMIN_PASSWORD_HASH', hashPassword(password))
env = env.replace(/^# Secret used to log in.*\r?\n/m, '').replace(/^ADMIN_TOKEN=.*\r?\n?/m, '') // replaced by the account above
fs.writeFileSync(ENV_FILE, env)

// Sign out everyone who was signed in with the old password.
try {
  process.loadEnvFile(ENV_FILE)
} catch {
  /* ignore */
}
const db = openDatabase(path.resolve(__dirname, process.env.DATA_DIR || 'data'))
db.exec('CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL, created_at TEXT)')
db.prepare('DELETE FROM sessions').run()
db.close()

console.log(`Admin account saved for "${username}". Restart the API server to use it.`)
