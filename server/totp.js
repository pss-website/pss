// Time-based one-time codes (TOTP, RFC 6238): the 6-digit codes shown by authenticator apps
// (Google Authenticator, Microsoft Authenticator, 1Password, ...). 30-second steps, SHA-1.
import crypto from 'node:crypto'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567' // base32, as authenticator apps expect
const STEP_SECONDS = 30
const DIGITS = 6

export function base32Encode(buffer) {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of buffer) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31]
  return out
}

export function base32Decode(text) {
  const clean = String(text).toUpperCase().replace(/[\s=-]/g, '')
  let bits = 0
  let value = 0
  const out = []
  for (const char of clean) {
    const index = ALPHABET.indexOf(char)
    if (index < 0) throw new Error('Invalid base32')
    value = (value << 5) | index
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

/** A new random secret, base32 (160 bits, as recommended by RFC 4226). */
export function newSecret() {
  return base32Encode(crypto.randomBytes(20))
}

export const currentStep = (now = Date.now()) => Math.floor(now / 1000 / STEP_SECONDS)

/** The code for one time step. `secret` is a Buffer. */
export function codeAt(secret, step, digits = DIGITS) {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const hmac = crypto.createHmac('sha1', secret).update(counter).digest()
  const offset = hmac[hmac.length - 1] & 15
  const number = (hmac.readUInt32BE(offset) & 0x7fffffff) % 10 ** digits
  return String(number).padStart(digits, '0')
}

/**
 * Checks a code, allowing one step of clock difference either way. Returns the matching step, or
 * null. Steps at or before `lastUsedStep` are refused, so a code cannot be used twice.
 */
export function verifyCode(secretBase32, code, lastUsedStep = -1, now = Date.now()) {
  const given = String(code ?? '').replace(/\s/g, '')
  if (!/^\d{6}$/.test(given)) return null
  const secret = base32Decode(secretBase32)
  const step = currentStep(now)
  for (const s of [step - 1, step, step + 1]) {
    if (s <= lastUsedStep) continue
    if (crypto.timingSafeEqual(Buffer.from(codeAt(secret, s)), Buffer.from(given))) return s
  }
  return null
}

/** The link an authenticator app reads from the QR code. */
export function otpauthUri(secretBase32, accountName, issuer = 'PSS Cambodia') {
  const label = encodeURIComponent(`${issuer}:${accountName}`)
  const params = new URLSearchParams({ secret: secretBase32, issuer, algorithm: 'SHA1', digits: String(DIGITS), period: String(STEP_SECONDS) })
  return `otpauth://totp/${label}?${params}`
}
