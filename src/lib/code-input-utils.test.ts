import { describe, it, expect } from 'vitest'
import {
  buildRoundedRectPerimeterPath,
  sanitizeCodeInput,
  shouldRoutePasteToUrl,
} from './code-input-utils'

const SAMPLE_UUID = '550e8400-e29b-41d4-a716-446655440000'

describe('sanitizeCodeInput', () => {
  it('keeps only digits and truncates to length in numeric mode', () => {
    expect(sanitizeCodeInput('24-6a8 91', 4, 'numeric')).toBe('2468')
    expect(sanitizeCodeInput('1234567', 6, 'numeric')).toBe('123456')
    expect(sanitizeCodeInput('abc', 4, 'numeric')).toBe('')
  })

  it('uppercases and filters ambiguous chars (0, O, 1, I) in alphanumeric mode', () => {
    expect(sanitizeCodeInput('k7m9-p2x4', 8, 'alphanumeric')).toBe('K7M9P2X4')
    expect(sanitizeCodeInput('0O1I k7m9 p2x4 z9', 8, 'alphanumeric')).toBe(
      'K7M9P2X4'
    )
  })

  it('returns empty string when length is non-positive', () => {
    expect(sanitizeCodeInput('1234', 0, 'numeric')).toBe('')
  })
})

describe('buildRoundedRectPerimeterPath', () => {
  it('starts at top-center and closes with Z', () => {
    const d = buildRoundedRectPerimeterPath(50, 56, 13, 1)
    expect(d.startsWith('M 25 1 ')).toBe(true)
    expect(d.endsWith(' Z')).toBe(true)
    expect(d).toContain('A 13 13 0 0 1')
  })

  it('clamps oversized radius safely to half the smallest inner side', () => {
    const d = buildRoundedRectPerimeterPath(36, 46, 999, 1)
    // Inner width = 34 -> max radius = 17
    expect(d).toContain('A 17 17 0 0 1')
  })
})

describe('shouldRoutePasteToUrl', () => {
  it('returns true for full group URLs, chat messages, relative paths, and raw UUIDs', () => {
    expect(
      shouldRoutePasteToUrl(`https://so-chung.vercel.app/groups/${SAMPLE_UUID}`)
    ).toBe(true)
    expect(
      shouldRoutePasteToUrl(
        `Vào nhóm nhé https://so-chung.vercel.app/groups/${SAMPLE_UUID}`
      )
    ).toBe(true)
    expect(shouldRoutePasteToUrl(`/groups/${SAMPLE_UUID}`)).toBe(true)
    expect(shouldRoutePasteToUrl(SAMPLE_UUID.toUpperCase())).toBe(true)
  })

  it('returns false for 8-character invite codes, empty strings, or random text', () => {
    expect(shouldRoutePasteToUrl('K7M9-P2X4')).toBe(false)
    expect(shouldRoutePasteToUrl('k7m9p2x4')).toBe(false)
    expect(shouldRoutePasteToUrl('')).toBe(false)
    expect(shouldRoutePasteToUrl('hello world')).toBe(false)
  })
})
