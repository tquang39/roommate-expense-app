import { describe, it, expect } from 'vitest'
import {
  formatInviteCode,
  normalizeInviteCode,
  parseGroupInvite,
} from './group-invite'

const SAMPLE_UUID = '550e8400-e29b-41d4-a716-446655440000'

describe('formatInviteCode', () => {
  it('formats an 8-character code as XXXX-XXXX in uppercase', () => {
    expect(formatInviteCode('k7m9p2x4')).toBe('K7M9-P2X4')
    expect(formatInviteCode(' K7M9-P2X4 ')).toBe('K7M9-P2X4')
  })

  it('returns cleaned string as-is when length is not 8', () => {
    expect(formatInviteCode('ab12')).toBe('AB12')
  })
})

describe('normalizeInviteCode', () => {
  it('accepts valid 8-character codes with spaces, hyphens, or lowercase', () => {
    expect(normalizeInviteCode('k7m9-p2x4')).toBe('K7M9P2X4')
    expect(normalizeInviteCode('  K7M9 P2X4  ')).toBe('K7M9P2X4')
  })

  it('rejects ambiguous characters (0, O, 1, I) and invalid lengths', () => {
    expect(normalizeInviteCode('K7M9-02X4')).toBeNull()
    expect(normalizeInviteCode('K7M9-O2X4')).toBeNull()
    expect(normalizeInviteCode('K7M9-12X4')).toBeNull()
    expect(normalizeInviteCode('K7M9-I2X4')).toBeNull()
    expect(normalizeInviteCode('K7M9')).toBeNull()
  })
})

describe('parseGroupInvite', () => {
  it('extracts UUID from full Vercel URLs, query params, and subpaths', () => {
    expect(
      parseGroupInvite(`https://so-chung.vercel.app/groups/${SAMPLE_UUID}`)
    ).toEqual({ type: 'id', value: SAMPLE_UUID })

    expect(
      parseGroupInvite(
        `https://so-chung.vercel.app/groups/${SAMPLE_UUID.toUpperCase()}/expenses/new?ref=zalo`
      )
    ).toEqual({ type: 'id', value: SAMPLE_UUID })
  })

  it('extracts UUID from a pasted Zalo/Messenger chat message', () => {
    expect(
      parseGroupInvite(
        `Vào nhóm Phòng 302 chia tiền nhé https://so-chung.vercel.app/groups/${SAMPLE_UUID} cảm ơn!`
      )
    ).toEqual({ type: 'id', value: SAMPLE_UUID })
  })

  it('parses a raw UUID and normalizes it to lowercase', () => {
    expect(parseGroupInvite(`  ${SAMPLE_UUID.toUpperCase()}  `)).toEqual({
      type: 'id',
      value: SAMPLE_UUID,
    })
  })

  it('parses a valid 8-character short invite code', () => {
    expect(parseGroupInvite('k7m9-p2x4')).toEqual({
      type: 'code',
      value: 'K7M9P2X4',
    })
  })

  it('returns null for empty or unrecognized inputs', () => {
    expect(parseGroupInvite('')).toBeNull()
    expect(parseGroupInvite('   ')).toBeNull()
    expect(parseGroupInvite('https://so-chung.vercel.app/groups/not-a-uuid')).toBeNull()
    expect(parseGroupInvite('hello world')).toBeNull()
  })
})
