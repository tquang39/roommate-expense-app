import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

/** Matches an optional 4-digit numeric group PIN. */
export const PIN_REGEX = /^\d{4}$/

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
