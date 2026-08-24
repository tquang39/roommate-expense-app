// =============================================================================
// CORE ENTITY TYPES — Khop voi 7 bang CSDL Supabase
// Day la noi duy nhat dinh nghia type cho cac entity dung chung.
// Module-specific types (neu co) nam trong tung module/types.ts rieng.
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
}

export interface Group {
  id: string
  name: string
  created_by: string | null
  created_at: string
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
// COMPOSITE TYPES — Dung cho UI, ket hop nhieu bang
// =============================================================================

/** Net balance cua mot thanh vien trong nhom */
export interface MemberBalance {
  user: User
  balance: number  // Duong = chu no, Am = nguoi no
}

/** Giao dich tra no toi gian (output cua calculator.ts) */
export interface DebtTransaction {
  from: User
  to: User
  amount: number
}
