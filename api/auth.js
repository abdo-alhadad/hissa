import { SESSION_COOKIE, readCookie } from './http.js'

const ITERATIONS = 100000
const SESSION_DAYS = 30

const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (value) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0))

async function deriveBits(password, salt, iterations) {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  return crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    256
  )
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const bits = await deriveBits(password, salt, ITERATIONS)
  return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(new Uint8Array(bits))}`
}

function equalStrings(a, b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index)
  }
  return diff === 0
}

export async function verifyPassword(password, stored) {
  const [scheme, iterations, salt, hash] = (stored || '').split('$')
  if (scheme !== 'pbkdf2') return false
  const bits = await deriveBits(password, fromBase64(salt), Number(iterations))
  return equalStrings(toBase64(new Uint8Array(bits)), hash)
}

const randomToken = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return toBase64(bytes).replace(/[^a-zA-Z0-9]/g, '')
}

const sha256 = async (value) =>
  toBase64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))))

export async function createSession(db, userId) {
  const token = randomToken()
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19)

  await db
    .prepare('INSERT INTO auth_sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)')
    .bind(userId, await sha256(token), expires)
    .run()

  return token
}

export async function destroySession(request, db) {
  const token = readCookie(request, SESSION_COOKIE)
  if (!token) return
  await db
    .prepare('DELETE FROM auth_sessions WHERE token_hash = ?')
    .bind(await sha256(token))
    .run()
}

export async function currentUser(request, db) {
  const token = readCookie(request, SESSION_COOKIE)
  if (!token) return null

  const user = await db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.must_change
         FROM auth_sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > datetime('now')`
    )
    .bind(await sha256(token))
    .first()

  return user || null
}

const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function randomPassword(length = 8) {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (byte) => PASSWORD_ALPHABET[byte % PASSWORD_ALPHABET.length]).join('')
}

export const SESSION_MAX_AGE = SESSION_DAYS * 24 * 60 * 60
