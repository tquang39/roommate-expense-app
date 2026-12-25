/**
 * Settlement Calculator — pure domain logic for splitting bills and simplifying debts.
 *
 * Includes:
 * 1. Rounding up to the nearest 1,000 VND.
 * 2. Computing per-member net balances from expenses and confirmed settlements.
 * 3. Greedy two-pointer simplification — O(m log m).
 * 4. Optimal Bitmask DP simplification — O(m * 2^m) — with hybrid fallback.
 * 5. Dynamic VietQR Napas247 QuickLink URL builder.
 */

import type { User, MemberBalance, DebtTransaction } from '@/types'

/** Expense input shape required for net balance calculation. */
export interface ExpenseCalculationInput {
  paid_by: string
  splits: {
    user_id: string
    amount_owed: number
  }[]
}

/** Direct settlement input shape between two members. */
export interface SettlementCalculationInput {
  from_user: string
  to_user: string
  amount: number
  is_paid: boolean
}

/** Threshold of non-zero members for Bitmask DP (2^15 = 32,768 states, < 1ms). */
export const OPTIMAL_MEMBER_THRESHOLD = 15

/** Result returned by the hybrid solver, including comparison metrics against Greedy. */
export interface HybridSettlementResult {
  transactions: DebtTransaction[]
  algorithm: 'optimal' | 'greedy'
  greedyTransactionCount: number
  savedTransactions: number
}

/** Input parameters for building a VietQR Napas247 QuickLink image URL. */
export interface VietQrParams {
  bankCode: string
  bankAccount: string
  amount: number
  addInfo?: string
  accountName?: string
  template?: 'compact' | 'compact2' | 'qr_only' | 'print'
}

/**
 * Rounds an amount up to the nearest multiple of 1,000 VND.
 *
 * @param amount - Raw amount (e.g. 33333.33).
 * @returns Rounded amount (e.g. 34000).
 */
export function roundUpToThousand(amount: number): number {
  return Math.ceil(amount / 1000) * 1000
}

/**
 * Calculates each participant's rounded share when splitting an amount equally.
 *
 * @param totalAmount - Total bill or item amount.
 * @param numberOfPeople - Number of participants sharing the cost.
 * @returns Per-person share rounded up to 1,000 VND, or `0` if `numberOfPeople <= 0`.
 */
export function calculateSplitAmount(totalAmount: number, numberOfPeople: number): number {
  if (numberOfPeople <= 0) {
    return 0
  }

  const rawShare = totalAmount / numberOfPeople
  return roundUpToThousand(rawShare)
}

/**
 * Computes the net balance of each group member.
 *
 * Positive balance = creditor (owed money).
 * Negative balance = debtor (owes money).
 * Zero balance = settled.
 *
 * @param members - Group members.
 * @param expenses - Recorded expenses with pre-rounded splits.
 * @param settlements - Direct repayments between members.
 * @returns Array of member balances matching the input member order.
 */
export function calculateMemberBalances(
  members: User[],
  expenses: ExpenseCalculationInput[],
  settlements: SettlementCalculationInput[] = []
): MemberBalance[] {
  const balanceMap = new Map<string, number>()
  for (const member of members) {
    balanceMap.set(member.id, 0)
  }

  for (const expense of expenses) {
    let totalExpenseOwed = 0

    for (const split of expense.splits) {
      totalExpenseOwed += split.amount_owed
      const currentDebit = balanceMap.get(split.user_id) ?? 0
      balanceMap.set(split.user_id, currentDebit - split.amount_owed)
    }

    // Credit the payer with the sum of splits so rounding surplus stays with the payer.
    const currentCredit = balanceMap.get(expense.paid_by) ?? 0
    balanceMap.set(expense.paid_by, currentCredit + totalExpenseOwed)
  }

  for (const settlement of settlements) {
    // Only confirmed repayments affect net balances.
    if (!settlement.is_paid) {
      continue
    }

    const fromBalance = balanceMap.get(settlement.from_user) ?? 0
    balanceMap.set(settlement.from_user, fromBalance + settlement.amount)

    const toBalance = balanceMap.get(settlement.to_user) ?? 0
    balanceMap.set(settlement.to_user, toBalance - settlement.amount)
  }

  return members.map((user) => ({
    user,
    balance: balanceMap.get(user.id) ?? 0,
  }))
}

/**
 * Simplifies group debts using a greedy two-pointer strategy — O(m log m).
 *
 * @param balances - Net balances produced by `calculateMemberBalances`.
 * @returns List of transfer instructions settling all balances.
 */
export function simplifyDebts(balances: MemberBalance[]): DebtTransaction[] {
  const debtors: { user: User; amount: number }[] = []
  const creditors: { user: User; amount: number }[] = []

  for (const item of balances) {
    if (item.balance < 0) {
      debtors.push({ user: item.user, amount: Math.abs(item.balance) })
    } else if (item.balance > 0) {
      creditors.push({ user: item.user, amount: item.balance })
    }
  }

  debtors.sort((a, b) => b.amount - a.amount)
  creditors.sort((a, b) => b.amount - a.amount)

  const transactions: DebtTransaction[] = []
  let i = 0
  let j = 0

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i]
    const creditor = creditors[j]
    const transactionAmount = Math.min(debtor.amount, creditor.amount)

    transactions.push({
      from: debtor.user,
      to: creditor.user,
      amount: transactionAmount,
    })

    debtor.amount -= transactionAmount
    creditor.amount -= transactionAmount

    if (debtor.amount === 0) {
      i++
    }

    if (creditor.amount === 0) {
      j++
    }
  }

  return transactions
}

/**
 * Simplifies debts with the global minimum number of transfers using Bitmask DP — O(m * 2^m).
 *
 * Maximizes the number `k` of disjoint zero-sum subsets; the optimal transfer count is `m - k`.
 *
 * @param balances - Net balances produced by `calculateMemberBalances`.
 * @returns Minimum-length list of transfer instructions.
 */
export function simplifyDebtsOptimal(balances: MemberBalance[]): DebtTransaction[] {
  const nonZero = balances.filter((item) => item.balance !== 0)
  const m = nonZero.length
  if (m === 0) {
    return []
  }

  const totalMasks = 1 << m

  // Use JS number[] (64-bit float) instead of Int32Array to avoid overflow on large VND totals.
  const subsetSum: number[] = new Array<number>(totalMasks).fill(0)
  for (let i = 0; i < m; i++) {
    const bit = 1 << i
    const bal = nonZero[i].balance
    for (let mask = 0; mask < bit; mask++) {
      subsetSum[mask | bit] = subsetSum[mask] + bal
    }
  }

  // Fallback safely if caller passes unbalanced totals.
  if (subsetSum[totalMasks - 1] !== 0) {
    return simplifyDebts(balances)
  }

  const dp = new Array<number>(totalMasks).fill(0)
  const prevBit = new Array<number>(totalMasks).fill(-1)

  for (let mask = 1; mask < totalMasks; mask++) {
    let bestPrev = -1
    let bestI = -1
    for (let i = 0; i < m; i++) {
      if ((mask & (1 << i)) !== 0) {
        const prevMask = mask ^ (1 << i)
        if (dp[prevMask] > bestPrev) {
          bestPrev = dp[prevMask]
          bestI = i
        }
      }
    }
    prevBit[mask] = bestI
    dp[mask] = bestPrev + (subsetSum[mask] === 0 ? 1 : 0)
  }

  // Reconstruct disjoint zero-sum clusters and settle each cluster independently.
  const transactions: DebtTransaction[] = []
  let currentCluster: MemberBalance[] = []
  let cur = totalMasks - 1

  while (cur > 0) {
    const bitIndex = prevBit[cur]
    currentCluster.push(nonZero[bitIndex])
    cur = cur ^ (1 << bitIndex)
    if (subsetSum[cur] === 0) {
      const clusterTransactions = simplifyDebts(currentCluster)
      transactions.push(...clusterTransactions)
      currentCluster = []
    }
  }

  return transactions
}

/**
 * Solves debt simplification using Bitmask DP up to `OPTIMAL_MEMBER_THRESHOLD` members,
 * falling back to Greedy for larger groups to prevent exponential blow-up.
 *
 * @param balances - Net balances produced by `calculateMemberBalances`.
 * @returns Optimal or greedy result along with transaction savings metadata.
 */
export function solveDebtsHybrid(balances: MemberBalance[]): HybridSettlementResult {
  const nonZeroCount = balances.filter((item) => item.balance !== 0).length
  const greedyTransactions = simplifyDebts(balances)

  if (nonZeroCount <= OPTIMAL_MEMBER_THRESHOLD) {
    const optimalTransactions = simplifyDebtsOptimal(balances)
    const savedTransactions = Math.max(0, greedyTransactions.length - optimalTransactions.length)
    return {
      transactions: optimalTransactions,
      algorithm: 'optimal',
      greedyTransactionCount: greedyTransactions.length,
      savedTransactions,
    }
  }

  return {
    transactions: greedyTransactions,
    algorithm: 'greedy',
    greedyTransactionCount: greedyTransactions.length,
    savedTransactions: 0,
  }
}

/**
 * Builds a VietQR Napas247 QuickLink PNG URL for pre-filled bank transfers.
 *
 * @param params - Recipient bank details and transfer amount.
 * @returns Encoded QuickLink URL, or `null` when bank details or amount are invalid.
 */
export function buildVietQrUrl(params: VietQrParams): string | null {
  const { bankCode, bankAccount, amount, addInfo, accountName, template = 'compact2' } = params
  const cleanBankCode = bankCode.trim()
  const cleanAccount = bankAccount.trim()

  if (!cleanBankCode || !cleanAccount || !Number.isFinite(amount) || amount <= 0) {
    return null
  }

  const baseUrl = `https://img.vietqr.io/image/${encodeURIComponent(cleanBankCode)}-${encodeURIComponent(cleanAccount)}-${template}.png`

  const query = new URLSearchParams()
  query.set('amount', String(Math.round(amount)))
  if (addInfo?.trim()) {
    query.set('addInfo', addInfo.trim())
  }
  if (accountName?.trim()) {
    query.set('accountName', accountName.trim())
  }

  return `${baseUrl}?${query.toString()}`
}
