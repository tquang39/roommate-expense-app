/**
 * Unit and property-based invariant tests for the settlement calculator module.
 * Covers rounding rules, Greedy vs. Bitmask DP counterexample, hybrid fallback,
 * VietQR QuickLink generation, and 100 deterministic randomized scenarios.
 */

import { describe, it, expect } from 'vitest'
import type { User, MemberBalance, DebtTransaction } from '@/types'
import {
  roundUpToThousand,
  calculateSplitAmount,
  calculateMemberBalances,
  simplifyDebts,
  simplifyDebtsOptimal,
  solveDebtsHybrid,
  buildVietQrUrl,
  OPTIMAL_MEMBER_THRESHOLD,
  type ExpenseCalculationInput,
  type SettlementCalculationInput,
} from './calculator'

/** Creates a minimal User fixture for test cases. */
function makeUser(id: string, name: string): User {
  return {
    id,
    name,
    created_at: '2026-01-01T00:00:00Z',
  }
}

/** Asserts that applying all transfers settles every member's balance to zero. */
function verifyTransactionsClearBalances(
  balances: MemberBalance[],
  txs: DebtTransaction[]
): void {
  const remaining = new Map<string, number>()
  for (const item of balances) {
    remaining.set(item.user.id, item.balance)
  }

  for (const tx of txs) {
    remaining.set(tx.from.id, (remaining.get(tx.from.id) ?? 0) + tx.amount)
    remaining.set(tx.to.id, (remaining.get(tx.to.id) ?? 0) - tx.amount)
  }

  for (const value of remaining.values()) {
    expect(value).toBe(0)
  }
}

/** Deterministic PRNG (Mulberry32) so randomized invariant tests stay reproducible. */
function createSeededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('rounding rules (roundUpToThousand & calculateSplitAmount)', () => {
  it('rounds fractional shares up to the nearest 1,000 VND and preserves exact multiples', () => {
    expect(calculateSplitAmount(100000, 3)).toBe(34000)
    expect(calculateSplitAmount(90000, 3)).toBe(30000)
    expect(roundUpToThousand(33001)).toBe(34000)
    expect(roundUpToThousand(0)).toBe(0)
  })

  it('returns 0 when participant count is non-positive', () => {
    expect(calculateSplitAmount(100000, 0)).toBe(0)
    expect(calculateSplitAmount(100000, -2)).toBe(0)
  })
})

describe('Greedy vs. Bitmask DP counterexample [-50k, -40k, -40k, +80k, +50k]', () => {
  it('reduces transfers from 4 (Greedy) to 3 (Bitmask DP) and clears all balances', () => {
    const balances: MemberBalance[] = [
      { user: makeUser('a', 'A'), balance: -50000 },
      { user: makeUser('b', 'B'), balance: -40000 },
      { user: makeUser('c', 'C'), balance: -40000 },
      { user: makeUser('d', 'D'), balance: 80000 },
      { user: makeUser('e', 'E'), balance: 50000 },
    ]

    expect(simplifyDebts(balances)).toHaveLength(4)
    expect(simplifyDebtsOptimal(balances)).toHaveLength(3)
    const hybrid = solveDebtsHybrid(balances)
    expect(hybrid.algorithm).toBe('optimal')
    expect(hybrid.transactions).toHaveLength(3)
    expect(hybrid.greedyTransactionCount).toBe(4)
    expect(hybrid.savedTransactions).toBe(1)
    verifyTransactionsClearBalances(balances, hybrid.transactions)
  })
})

describe('hybrid fallback threshold (m > 15)', () => {
  it('falls back to Greedy when non-zero members exceed OPTIMAL_MEMBER_THRESHOLD', () => {
    const debtorCount = OPTIMAL_MEMBER_THRESHOLD
    const balances: MemberBalance[] = []

    for (let i = 0; i < debtorCount; i++) {
      balances.push({ user: makeUser(`d${i}`, `Debtor ${i}`), balance: -10000 })
    }
    balances.push({ user: makeUser('creditor', 'Creditor'), balance: debtorCount * 10000 })

    const result = solveDebtsHybrid(balances)
    expect(result.algorithm).toBe('greedy')
    expect(result.savedTransactions).toBe(0)
    expect(result.greedyTransactionCount).toBe(debtorCount)
    expect(result.transactions).toHaveLength(debtorCount)
    verifyTransactionsClearBalances(balances, result.transactions)
  })
})

describe('VietQR Napas247 QuickLink (buildVietQrUrl)', () => {
  it('builds a trimmed and encoded VietQR URL for valid inputs', () => {
    const url = buildVietQrUrl({
      bankCode: ' MB ',
      bankAccount: ' 0123456789 ',
      amount: 50000.4,
      addInfo: '  Tra tien phong thang 12  ',
      accountName: '  NGUYEN VAN A  ',
    })

    expect(url).not.toBeNull()
    expect(url!.startsWith('https://img.vietqr.io/image/MB-0123456789-compact2.png?')).toBe(true)

    const parsed = new URL(url!)
    expect(parsed.searchParams.get('amount')).toBe('50000')
    expect(parsed.searchParams.get('addInfo')).toBe('Tra tien phong thang 12')
    expect(parsed.searchParams.get('accountName')).toBe('NGUYEN VAN A')
  })

  it('returns null for missing bank details or non-positive/invalid amounts', () => {
    expect(
      buildVietQrUrl({ bankCode: '   ', bankAccount: '0123456789', amount: 50000 })
    ).toBeNull()
    expect(
      buildVietQrUrl({ bankCode: 'MB', bankAccount: '', amount: 50000 })
    ).toBeNull()
    expect(
      buildVietQrUrl({ bankCode: 'MB', bankAccount: '0123456789', amount: 0 })
    ).toBeNull()
    expect(
      buildVietQrUrl({ bankCode: 'MB', bankAccount: '0123456789', amount: -5000 })
    ).toBeNull()
    expect(
      buildVietQrUrl({ bankCode: 'MB', bankAccount: '0123456789', amount: Number.NaN })
    ).toBeNull()
    expect(
      buildVietQrUrl({
        bankCode: 'MB',
        bankAccount: '0123456789',
        amount: Number.POSITIVE_INFINITY,
      })
    ).toBeNull()
  })
})

describe('property / invariant tests across 100 randomized scenarios', () => {
  it('preserves zero-sum balance, optimality over Greedy, and full settlement clearance', () => {
    const rand = createSeededRandom(20261230)
    const randInt = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1))

    for (let trial = 0; trial < 100; trial++) {
      const memberCount = randInt(3, 10)
      const members: User[] = Array.from({ length: memberCount }, (_, idx) =>
        makeUser(`u${idx}`, `User ${idx}`)
      )

      const expenseCount = randInt(1, 10)
      const expenses: ExpenseCalculationInput[] = []
      for (let e = 0; e < expenseCount; e++) {
        const paidBy = members[randInt(0, memberCount - 1)].id
        const participantCount = randInt(1, memberCount)
        const shuffled = [...members].sort(() => rand() - 0.5).slice(0, participantCount)
        const totalAmount = randInt(1, 500) * 1000
        const share = calculateSplitAmount(totalAmount, participantCount)

        expenses.push({
          paid_by: paidBy,
          splits: shuffled.map((user) => ({
            user_id: user.id,
            amount_owed: share,
          })),
        })
      }

      const settlementCount = randInt(0, 3)
      const settlements: SettlementCalculationInput[] = []
      for (let s = 0; s < settlementCount; s++) {
        const fromIdx = randInt(0, memberCount - 1)
        let toIdx = randInt(0, memberCount - 1)
        if (toIdx === fromIdx) {
          toIdx = (fromIdx + 1) % memberCount
        }
        settlements.push({
          from_user: members[fromIdx].id,
          to_user: members[toIdx].id,
          amount: randInt(1, 50) * 1000,
          is_paid: rand() > 0.4,
        })
      }

      const balances = calculateMemberBalances(members, expenses, settlements)

      // Invariant 1: Net balances across the group always sum to zero.
      const totalBalance = balances.reduce((acc, item) => acc + item.balance, 0)
      expect(totalBalance).toBe(0)

      // Invariant 2: Bitmask DP never uses more transfers than Greedy.
      const greedy = simplifyDebts(balances)
      const hybrid = solveDebtsHybrid(balances)
      expect(hybrid.algorithm).toBe('optimal')
      expect(hybrid.transactions.length).toBeLessThanOrEqual(greedy.length)
      expect(hybrid.savedTransactions).toBe(greedy.length - hybrid.transactions.length)

      // Invariant 3: Every transfer is strictly positive and never self-addressed.
      for (const tx of hybrid.transactions) {
        expect(tx.amount).toBeGreaterThan(0)
        expect(tx.from.id).not.toBe(tx.to.id)
      }

      // Invariant 4: Executing all transfers brings every member's balance back to zero.
      verifyTransactionsClearBalances(balances, hybrid.transactions)
      verifyTransactionsClearBalances(balances, greedy)
    }
  })
})
