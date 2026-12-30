'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export interface ExpenseSplitInput {
  user_id: string
  amount_owed: number
}

export interface ExpenseItemInput {
  name: string
  amount: number
  splits: ExpenseSplitInput[]
}

export interface CreateExpenseInput {
  groupId: string
  paidBy: string
  title: string
  expenseDate?: string
  items: ExpenseItemInput[]
}

export type CreateExpenseResult =
  | { success: true; expenseId: string }
  | { success: false; error: string }

export interface ConfirmSettlementInput {
  groupId: string
  fromUserId: string
  toUserId: string
  amount: number
}

export type ConfirmSettlementResult =
  | { success: true }
  | { success: false; error: string }

// creates an expense with all items and splits atomically via postgres rpc
export async function createExpense(
  input: CreateExpenseInput
): Promise<CreateExpenseResult> {
  const trimmedTitle = input.title.trim()
  if (!trimmedTitle) {
    return { success: false, error: 'Tên khoản chi không được để trống.' }
  }
  if (!input.paidBy) {
    return { success: false, error: 'Vui lòng chọn người trả tiền.' }
  }
  if (input.items.length === 0) {
    return { success: false, error: 'Khoản chi cần ít nhất 1 mục.' }
  }

  const sanitizedItems: ExpenseItemInput[] = []
  for (const item of input.items) {
    const trimmedName = item.name.trim()
    const amount = Math.round(item.amount)
    if (!trimmedName || !Number.isFinite(item.amount) || amount <= 0) {
      return {
        success: false,
        error: 'Tên mục không được để trống và số tiền phải lớn hơn 0.',
      }
    }
    if (item.splits.length === 0) {
      return { success: false, error: 'Mỗi mục cần ít nhất 1 người chia.' }
    }
    const sanitizedSplits: ExpenseSplitInput[] = []
    for (const split of item.splits) {
      const owed = Math.round(split.amount_owed)
      if (!split.user_id || !Number.isFinite(split.amount_owed) || owed < 0) {
        return { success: false, error: 'Số tiền chia không hợp lệ.' }
      }
      sanitizedSplits.push({ user_id: split.user_id, amount_owed: owed })
    }
    sanitizedItems.push({ name: trimmedName, amount, splits: sanitizedSplits })
  }

  const totalAmount = sanitizedItems.reduce((sum, item) => sum + item.amount, 0)

  const supabase = await createClient()
  const expenseDate = input.expenseDate || new Date().toISOString().slice(0, 10)
  const { data, error } = await supabase.rpc('create_expense_with_splits', {
    p_group_id: input.groupId,
    p_paid_by: input.paidBy,
    p_title: trimmedTitle,
    p_total_amount: totalAmount,
    p_expense_date: expenseDate,
    p_items: sanitizedItems,
  })

  if (error || !data) {
    console.error('Failed to create expense:', error?.message)
    return { success: false, error: 'Không thể lưu khoản chi. Vui lòng thử lại.' }
  }

  revalidatePath(`/groups/${input.groupId}`)
  return { success: true, expenseId: String(data) }
}

// records a confirmed direct repayment so net balances are updated immediately
export async function confirmSettlement(
  input: ConfirmSettlementInput
): Promise<ConfirmSettlementResult> {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { success: false, error: 'Số tiền thanh toán phải lớn hơn 0.' }
  }
  if (!input.fromUserId || !input.toUserId || input.fromUserId === input.toUserId) {
    return { success: false, error: 'Người gửi và người nhận không hợp lệ.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('settlements').insert({
    group_id: input.groupId,
    from_user: input.fromUserId,
    to_user: input.toUserId,
    amount: Math.round(input.amount),
    is_paid: true,
  })

  if (error) {
    console.error('Failed to confirm settlement:', error.message)
    return { success: false, error: 'Không thể ghi nhận thanh toán.' }
  }

  revalidatePath(`/groups/${input.groupId}`)
  return { success: true }
} 
