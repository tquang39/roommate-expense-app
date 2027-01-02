/** 32-character unambiguous alphabet (omits 0, O, 1, I) matching the DB migration. */
export const INVITE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Fixed length of a short group invite code. */
export const INVITE_CODE_LENGTH = 8

/** Matches a standalone UUID v4/standard group ID. */
export const GROUP_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Extracts a group UUID from a full URL, relative path, or pasted chat message. */
const GROUP_URL_UUID_REGEX =
  /\/groups\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?=$|[/?#\s.,;:!?)])/i

/** Matches a normalized 8-character invite code. */
const INVITE_CODE_REGEX = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/

export type ParsedGroupInvite =
  | { type: 'id'; value: string }
  | { type: 'code'; value: string }

/**
 * Formats an 8-character invite code as "XXXX-XXXX" for readability.
 * Example: "k7m9p2x4" -> "K7M9-P2X4"
 */
export function formatInviteCode(code: string): string {
  const cleaned = code.replace(/[\s-]+/g, '').toUpperCase()
  if (cleaned.length === INVITE_CODE_LENGTH) {
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
  }
  return cleaned
}

/**
 * Normalizes and validates a raw 8-character group invite code.
 * Accepts lowercase, spaces, and hyphens (e.g., "k7m9-p2x4" -> "K7M9P2X4").
 * Returns null if the code contains invalid characters (like 0, O, 1, I) or wrong length.
 */
export function normalizeInviteCode(rawInput: string): string | null {
  const cleaned = rawInput.replace(/[\s-]+/g, '').toUpperCase()
  if (INVITE_CODE_REGEX.test(cleaned)) {
    return cleaned
  }
  return null
}

/**
 * Parses user input from the "Join group" sheet.
 * Supports:
 *  1) Full/relative URL or chat message containing "/groups/<uuid>" -> { type: 'id', value }
 *  2) Standalone UUID -> { type: 'id', value }
 *  3) 8-character short invite code (with or without hyphen) -> { type: 'code', value }
 * Returns null when input cannot be recognized.
 */
export function parseGroupInvite(rawInput: string): ParsedGroupInvite | null {
  const trimmed = rawInput.trim()
  if (!trimmed) return null
  
  const urlMatch = trimmed.match(GROUP_URL_UUID_REGEX)
  if (urlMatch) {
    return { type: 'id', value: urlMatch[1].toLowerCase() }
  }
  
  if (GROUP_UUID_REGEX.test(trimmed)) {
    return { type: 'id', value: trimmed.toLowerCase() }
  }

  const normalizedCode = normalizeInviteCode(trimmed)
  if (normalizedCode) {
    return { type: 'code', value: normalizedCode }
  }
  
  return null
}
