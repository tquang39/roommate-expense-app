// =============================================================================
// CORE ENTITY TYPES — Matches the 7 Supabase database tables
// Single source of truth for shared domain entity types.
// Module-specific types live in their respective module/types.ts files.
// =============================================================================

export interface User {
  id: string
  name: string
  phone?: string | null
  bank_code?: string | null
  bank_account?: string | null
  bank_holder_name?: string | null
  avatar_url?: string | null
  created_at: string
  auth_id?: string | null
}

export interface Group {
  id: string
  name: string
  created_by: string | null
  created_at: string
  pin_hash?: string | null
  invite_code?: string | null
}

export interface GroupMember {
  group_id: string
  user_id: string
  role: 'ADMIN' | 'MEMBER'
  joined_at: string
}

export interface Expense {
  id: string
  group_id: string
  paid_by: string
  title: string
  total_amount: number
  expense_date: string
  created_at: string
}

export interface ExpenseItem {
  id: string
  expense_id: string
  name: string
  amount: number
  created_at: string
}

export interface ItemSplit {
  id: string
  item_id: string
  user_id: string
  amount_owed: number
}

export interface Settlement {
  id: string
  group_id: string
  from_user: string
  to_user: string
  amount: number
  is_paid: boolean
  created_at: string
}

// =============================================================================
// COMPOSITE TYPES — Combined shapes used by the UI and settlement engine
// =============================================================================

/** Net balance of a single member within a group */
export interface MemberBalance {
  user: User
  balance: number // Positive = creditor, Negative = debtor
}

/** Minimal debt transfer recommendation (output of calculator.ts) */
export interface DebtTransaction {
  from: User
  to: User
  amount: number
}

/** Recently visited group entry stored in browser localStorage */
export interface RecentGroup {
  id: string
  name: string
  visited_at: string
}

/** Per-member split breakdown inside an expense item */
export interface ExpenseSplitDetail {
  user_id: string
  user_name: string
  amount_owed: number
}

/** Single line item inside an expense with its split breakdown */
export interface ExpenseItemDetail {
  id: string
  name: string
  amount: number
  splits: ExpenseSplitDetail[]
}

/** Expense summary with itemized breakdown for dashboard and detail sheet */
export interface ExpenseWithDetails {
  id: string
  title: string
  total_amount: number
  expense_date: string
  paid_by: string
  payer_name: string
  item_count: number
  items?: ExpenseItemDetail[]
}
