import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

/** Matches an optional 4-digit numeric group PIN. */
export const PIN_REGEX = /^\d{4}$/

/** Cookie name prefix storing a verified group PIN session token. */
export const GROUP_PIN_COOKIE_PREFIX = 'group_pin_'

const SALT_BYTES = 16
const KEY_BYTES = 32

/**
 * Hashes a 4-digit PIN with a per-group random salt using scrypt.
 * Format: "<saltHex>:<derivedKeyHex>"
 */
export function hashPin(pin: string): string {
  const salt = randomBytes(SALT_BYTES).toString('hex')
  const derivedKey = scryptSync(pin, salt, KEY_BYTES).toString('hex')
  return `${salt}:${derivedKey}`
}

/**
 * Verifies a plaintext PIN against a stored "<saltHex>:<derivedKeyHex>" hash
 * using constant-time comparison to prevent timing attacks.
 */
export function verifyPin(pin: string, storedHash: string): boolean {
  const parts = storedHash.split(':')
  if (parts.length !== 2) return false

  const [salt, keyHex] = parts
  if (!salt || !keyHex) return false

  const storedKey = Buffer.from(keyHex, 'hex')
  const derivedKey = scryptSync(pin, salt, KEY_BYTES)
  if (storedKey.length !== derivedKey.length) return false

  return timingSafeEqual(storedKey, derivedKey)
}

/**
 * Derives an HMAC-SHA256 session token bound to a group ID and its current PIN hash.
 * Changing or removing the group's PIN automatically invalidates existing tokens.
 */
export function createPinSessionToken(groupId: string, pinHash: string): string {
  return createHmac('sha256', pinHash).update(groupId).digest('hex')
}

/**
 * Verifies a group PIN session token in constant time.
 */
export function verifyPinSessionToken(
  groupId: string,
  pinHash: string,
  token: string | undefined
): boolean {
  if (!token) return false

  const expectedHex = createPinSessionToken(groupId, pinHash)
  const expectedBuf = Buffer.from(expectedHex, 'hex')
  const providedBuf = Buffer.from(token, 'hex')
  if (expectedBuf.length !== providedBuf.length) return false

  return timingSafeEqual(expectedBuf, providedBuf)
}
