import { INVITE_CODE_ALPHABET, parseGroupInvite } from '@/lib/group-invite'

export type CodeInputMode = 'numeric' | 'alphanumeric'

const ALLOWED_ALPHANUMERIC_SET = new Set(INVITE_CODE_ALPHABET.split(''))

/**
 * Filters raw typed or pasted text according to the input mode and max length.
 * - `numeric`: keeps only digits 0-9.
 * - `alphanumeric`: uppercases and keeps only characters in INVITE_CODE_ALPHABET
 *   (omits ambiguous 0, O, 1, I).
 */
export function sanitizeCodeInput(
  raw: string,
  length: number,
  mode: CodeInputMode
): string {
  if (length <= 0) return ''

  if (mode === 'numeric') {
    return raw.replace(/\D/g, '').slice(0, length)
  }

  let result = ''
  for (const ch of raw.toUpperCase()) {
    if (ALLOWED_ALPHANUMERIC_SET.has(ch)) {
      result += ch
      if (result.length >= length) break
    }
  }
  return result
}

/**
 * Generates an SVG rounded-rectangle perimeter path starting at top-center
 * and tracing clockwise, so a leading dot draws each slot symmetrically.
 */
export function buildRoundedRectPerimeterPath(
  width: number,
  height: number,
  radius: number,
  inset = 1
): string {
  const x0 = inset
  const y0 = inset
  const x1 = width - inset
  const y1 = height - inset
  const maxRadius = Math.max(0, Math.min((x1 - x0) / 2, (y1 - y0) / 2))
  const r = Math.max(0, Math.min(radius, maxRadius))
  const midX = (x0 + x1) / 2

  return [
    `M ${midX} ${y0}`,
    `L ${x1 - r} ${y0}`,
    `A ${r} ${r} 0 0 1 ${x1} ${y0 + r}`,
    `L ${x1} ${y1 - r}`,
    `A ${r} ${r} 0 0 1 ${x1 - r} ${y1}`,
    `L ${x0 + r} ${y1}`,
    `A ${r} ${r} 0 0 1 ${x0} ${y1 - r}`,
    `L ${x0} ${y0 + r}`,
    `A ${r} ${r} 0 0 1 ${x0 + r} ${y0}`,
    'Z',
  ].join(' ')
}

/**
 * Returns true when pasted text contains a group URL, relative `/groups/<uuid>`
 * path, chat message with a group link, or standalone group UUID.
 */
export function shouldRoutePasteToUrl(rawText: string): boolean {
  return parseGroupInvite(rawText)?.type === 'id'
}
