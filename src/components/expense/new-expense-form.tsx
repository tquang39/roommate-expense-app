'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft, Plus, Trash2, Users } from 'lucide-react'
import { createExpense, type ExpenseItemInput } from '@/app/actions/expense'
import { calculateSplitAmount } from '@/modules/settlement/calculator'
import { formatCurrency } from '@/lib/utils'
import type { User } from '@/types'

interface NewExpenseFormProps {
  groupId: string
  groupName: string
  members: User[]
}

interface DraftItem {
  id: string
  name: string
  amount: string
  participantIds: string[]
}

function createDraftItem(defaultParticipantIds: string[]): DraftItem {
  return {
    id: crypto.randomUUID(),
    name: '',
    amount: '',
    participantIds: [...defaultParticipantIds],
  }
}

export function NewExpenseForm({
  groupId,
  groupName,
  members,
}: NewExpenseFormProps) {
  const router = useRouter()
  const allMemberIds = members.map((member) => member.id)

  const [title, setTitle] = useState('')
  const [paidBy, setPaidBy] = useState(members[0]?.id ?? '')
  const [expenseDate, setExpenseDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  )
  const [items, setItems] = useState<DraftItem[]>(() => [
    createDraftItem(allMemberIds),
  ])
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // appends a new bill item pre-selected with all group members
  const handleAddItem = () => {
    setItems((prev) => [...prev, createDraftItem(allMemberIds)])
  }

  // removes a bill item while keeping at least one row
  const handleRemoveItem = (itemId: string) => {
    setItems((prev) =>
      prev.length <= 1 ? prev : prev.filter((item) => item.id !== itemId)
    )
  }

  // updates text fields of a specific draft item
  const handleUpdateItem = (
    itemId: string,
    field: 'name' | 'amount',
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item
      )
    )
  }

  // toggles a member's participation in a specific bill item
  const handleToggleParticipant = (itemId: string, userId: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item
        const exists = item.participantIds.includes(userId)
        return {
          ...item,
          participantIds: exists
            ? item.participantIds.filter((id) => id !== userId)
            : [...item.participantIds, userId],
        }
      })
    )
  }

  // selects all members for a specific bill item
  const handleSelectAllParticipants = (itemId: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, participantIds: [...allMemberIds] } : item
      )
    )
  }

  // validates line items, computes rounded splits, and submits the expense atomically
  const handleSubmitExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setFormError(null)
    setIsSubmitting(true)

    const payloadItems: ExpenseItemInput[] = []

    for (const item of items) {
      const amountNum = Number(item.amount)
      const resolvedName = item.name.trim() || (items.length === 1 ? title.trim() : '')

      if (!resolvedName) {
        setFormError('Vui lòng nhập tên cho từng mục chi.')
        setIsSubmitting(false)
        return
      }

      if (!Number.isFinite(amountNum) || amountNum <= 0) {
        setFormError('Số tiền mỗi mục phải lớn hơn 0.')
        setIsSubmitting(false)
        return
      }

      if (item.participantIds.length === 0) {
        setFormError('Mỗi mục cần chọn ít nhất 1 người chia.')
        setIsSubmitting(false)
        return
      }

      const share = calculateSplitAmount(amountNum, item.participantIds.length)
      const splits = item.participantIds.map((userId) => ({
        user_id: userId,
        amount_owed: share,
      }))

      payloadItems.push({
        name: resolvedName,
        amount: Math.round(amountNum),
        splits,
      })
    }

    try {
      const result = await createExpense({
        groupId,
        paidBy,
        title,
        expenseDate,
        items: payloadItems,
      })

      if (!result.success) {
        setFormError(result.error)
        return
      }

      router.push(`/groups/${groupId}`)
      router.refresh()
    } catch {
      setFormError('Đã xảy ra lỗi kết nối. Vui lòng thử lại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (members.length === 0) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 text-slate-900">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Users className="h-5 w-5" />
          </div>
          <h1 className="text-base font-semibold text-slate-900">
            Chưa có thành viên trong nhóm
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Hãy quay lại trang nhóm và thêm thành viên trước khi tạo hóa đơn chia tiền.
          </p>
          <Link
            href={`/groups/${groupId}`}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại {groupName}</span>
          </Link>
        </div>
      </main>
    )
  }

  const totalBillAmount = items.reduce((sum, item) => {
    const val = Number(item.amount)
    return sum + (Number.isFinite(val) && val > 0 ? Math.round(val) : 0)
  }, 0)

  const totalRoundedSplits = items.reduce((sum, item) => {
    const val = Number(item.amount)
    if (!Number.isFinite(val) || val <= 0 || item.participantIds.length === 0) {
      return sum
    }
    const share = calculateSplitAmount(val, item.participantIds.length)
    return sum + share * item.participantIds.length
  }, 0)

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-md px-4 pb-24 pt-6">
        <header className="mb-5">
          <Link
            href={`/groups/${groupId}`}
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại {groupName}</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Thêm khoản chi mới
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Hỗ trợ chia hóa đơn nhiều món linh hoạt, tự động làm tròn lên
            1.000đ mỗi phần.
          </p>
        </header>

        <form onSubmit={handleSubmitExpense} className="space-y-5">
          {/* General Bill Metadata */}
          <section className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div>
              <label
                htmlFor="expense-title"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Tên hóa đơn <span className="text-red-500">*</span>
              </label>
              <input
                id="expense-title"
                type="text"
                required
                maxLength={255}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Đi WinMart, Tiền điện tháng 12..."
                disabled={isSubmitting}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="paid-by"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Người trả tiền <span className="text-red-500">*</span>
                </label>
                <select
                  id="paid-by"
                  required
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                  disabled={isSubmitting}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
                >
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="expense-date"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Ngày chi
                </label>
                <input
                  id="expense-date"
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  disabled={isSubmitting}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
                />
              </div>
            </div>
          </section>

          {/* Bill Line Items */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Chi tiết các mục ({items.length})
              </h2>
              <button
                type="button"
                onClick={handleAddItem}
                disabled={isSubmitting}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm mục</span>
              </button>
            </div>

            {items.map((item, idx) => {
              const amountNum = Number(item.amount)
              const hasValidPreview =
                Number.isFinite(amountNum) &&
                amountNum > 0 &&
                item.participantIds.length > 0
              const sharePerPerson = hasValidPreview
                ? calculateSplitAmount(amountNum, item.participantIds.length)
                : 0

              return (
                <div
                  key={item.id}
                  className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Mục #{idx + 1}
                    </span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        disabled={isSubmitting}
                        aria-label={`Xóa mục ${idx + 1}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) =>
                        handleUpdateItem(item.id, 'name', e.target.value)
                      }
                      placeholder={
                        items.length === 1
                          ? 'Tên mục (để trống = tên hóa đơn)'
                          : 'Tên món (VD: Dầu ăn)'
                      }
                      disabled={isSubmitting}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
                    />
                    <input
                      type="number"
                      min={1}
                      step="1"
                      inputMode="numeric"
                      required
                      value={item.amount}
                      onChange={(e) =>
                        handleUpdateItem(item.id, 'amount', e.target.value)
                      }
                      placeholder="Số tiền (VNĐ)"
                      disabled={isSubmitting}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-600">
                        Chia cho ({item.participantIds.length}/{members.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectAllParticipants(item.id)}
                        disabled={isSubmitting}
                        className="cursor-pointer text-[11px] font-medium text-emerald-700 hover:underline disabled:opacity-50"
                      >
                        Chọn tất cả
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {members.map((member) => {
                        const selected = item.participantIds.includes(member.id)
                        return (
                          <button
                            key={member.id}
                            type="button"
                            onClick={() =>
                              handleToggleParticipant(item.id, member.id)
                            }
                            disabled={isSubmitting}
                            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition disabled:opacity-50 ${
                              selected
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-300'
                            }`}
                          >
                            {member.name}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {hasValidPreview && (
                    <div className="rounded-xl bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800">
                      Mỗi người chịu{' '}
                      <span className="font-bold">
                        {formatCurrency(sharePerPerson)}
                      </span>{' '}
                      <span className="text-emerald-700">
                        (tổng làm tròn:{' '}
                        {formatCurrency(
                          sharePerPerson * item.participantIds.length
                        )}
                        )
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </section>

          {/* Summary Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Tổng hóa đơn gốc</span>
              <span className="font-bold text-slate-900">
                {formatCurrency(totalBillAmount)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
              <span>Tổng phần chia (làm tròn lên 1.000đ)</span>
              <span className="font-semibold text-emerald-700">
                {formatCurrency(totalRoundedSplits)}
              </span>
            </div>
          </section>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full cursor-pointer rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Đang lưu giao dịch...' : 'Lưu khoản chi'}
          </button>
        </form>
      </div>
    </main>
  )
}
