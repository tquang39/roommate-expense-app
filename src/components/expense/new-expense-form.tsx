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
      <main className="mx-auto max-w-md bg-[var(--sc-bg)] px-5 py-12 text-[var(--sc-ink)]">
        <div className="rounded-2xl border border-dashed border-[#d6d3d1] bg-[var(--sc-surface)] px-6 py-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--sc-muted-bg)] text-[var(--sc-ink-muted)]">
            <Users className="h-5 w-5" />
          </div>
          <h1 className="text-base font-semibold text-[var(--sc-ink)]">
            Chưa có thành viên trong nhóm
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[var(--sc-ink-muted)]">
            Hãy quay lại trang nhóm và thêm thành viên trước khi tạo hóa đơn
            chia tiền.
          </p>
          <Link
            href={`/groups/${groupId}`}
            className="tactile-press mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--sc-ink)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#292524]"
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
    <main className="min-h-screen bg-[var(--sc-bg)] text-[var(--sc-ink)]">
      <form onSubmit={handleSubmitExpense}>
        <div className="mx-auto max-w-md px-5 pb-44 pt-6">
          <header className="mb-6">
            <Link
              href={`/groups/${groupId}`}
              className="tactile-press mb-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)] text-[var(--sc-ink)] hover:border-[#d6d3d1]"
              aria-label={`Quay lại ${groupName}`}
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[var(--sc-ink)]">
              Thêm khoản chi
            </h1>
            <p className="mt-1 text-xs text-[var(--sc-ink-muted)]">
              {groupName} · Tự làm tròn lên 1.000&nbsp;₫ mỗi phần
            </p>
          </header>

          <div className="space-y-5">
            {/* General Bill Metadata */}
            <section className="space-y-3.5 rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-4">
              <div>
                <label
                  htmlFor="expense-title"
                  className="mb-1 block text-xs font-medium text-[var(--sc-ink-subtle)]"
                >
                  Tên hóa đơn <span className="text-[var(--sc-danger)]">*</span>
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
                  className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3.5 py-2.5 text-sm text-[var(--sc-ink)] placeholder:text-[#a8a29e] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="paid-by"
                    className="mb-1 block text-xs font-medium text-[var(--sc-ink-subtle)]"
                  >
                    Người trả <span className="text-[var(--sc-danger)]">*</span>
                  </label>
                  <select
                    id="paid-by"
                    required
                    value={paidBy}
                    onChange={(e) => setPaidBy(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3 py-2.5 text-sm text-[var(--sc-ink)] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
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
                    className="mb-1 block text-xs font-medium text-[var(--sc-ink-subtle)]"
                  >
                    Ngày chi
                  </label>
                  <input
                    id="expense-date"
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3 py-2.5 text-sm tabular-nums text-[var(--sc-ink)] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
                  />
                </div>
              </div>
            </section>

            {/* Bill Line Items */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[13px] font-semibold text-[var(--sc-ink-muted)]">
                  Chi tiết các mục ({items.length})
                </h2>
                <button
                  type="button"
                  onClick={handleAddItem}
                  disabled={isSubmitting}
                  className="tactile-press inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--sc-accent)] hover:border-[#a7f3d0] hover:bg-[var(--sc-accent-soft)] disabled:opacity-50"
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
                    className="space-y-3 rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--sc-ink-muted)]">
                        Mục {idx + 1}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          disabled={isSubmitting}
                          aria-label={`Xóa mục ${idx + 1}`}
                          className="tactile-press inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#a8a29e] hover:bg-[var(--sc-danger-soft)] hover:text-[var(--sc-danger)] disabled:opacity-50"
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
                            ? 'Tên mục (trống = tên hóa đơn)'
                            : 'Tên món (VD: Dầu ăn)'
                        }
                        disabled={isSubmitting}
                        className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3 py-2.5 text-sm text-[var(--sc-ink)] placeholder:text-[#a8a29e] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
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
                        placeholder="Số tiền (₫)"
                        disabled={isSubmitting}
                        className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3 py-2.5 text-sm tabular-nums text-[var(--sc-ink)] placeholder:text-[#a8a29e] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[11.5px] font-medium text-[var(--sc-ink-muted)]">
                          Chia cho ({item.participantIds.length}/{members.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSelectAllParticipants(item.id)}
                          disabled={isSubmitting}
                          className="cursor-pointer text-[11.5px] font-semibold text-[var(--sc-accent)] hover:underline disabled:opacity-50"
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
                              className={`tactile-press cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium disabled:opacity-50 ${
                                selected
                                  ? 'border-[var(--sc-accent)] bg-[var(--sc-accent)] text-white'
                                  : 'border-[var(--sc-border)] bg-[var(--sc-bg)] text-[var(--sc-ink-subtle)] hover:border-[#d6d3d1]'
                              }`}
                            >
                              {member.name}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {hasValidPreview && (
                      <div className="rounded-xl bg-[var(--sc-accent-soft)] px-3 py-2 text-xs text-[#047857]">
                        Mỗi người chịu{' '}
                        <span className="font-bold tabular-nums">
                          {formatCurrency(sharePerPerson)}
                        </span>{' '}
                        <span className="opacity-85 tabular-nums">
                          (tổng: {formatCurrency(sharePerPerson * item.participantIds.length)})
                        </span>
                      </div>
                    )}
                  </div>
                )
              })}
            </section>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-[var(--sc-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--sc-danger)]"
              >
                {formError}
              </div>
            )}
          </div>
        </div>

        {/* Sticky frosted liquid-glass total + submit bar */}
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-5">
          <div className="liquid-glass-surface pointer-events-auto w-full max-w-[390px] rounded-[26px] p-3.5">
            <div className="mb-2.5 flex items-baseline justify-between px-1">
              <div className="text-xs text-[var(--sc-ink-muted)]">
                Tổng hóa đơn
                {totalRoundedSplits > totalBillAmount && (
                  <span className="ml-1.5 text-[11px] text-[#047857] tabular-nums">
                    (sau làm tròn: {formatCurrency(totalRoundedSplits)})
                  </span>
                )}
              </div>
              <span className="text-lg font-bold text-[var(--sc-ink)] tabular-nums">
                {formatCurrency(totalBillAmount)}
              </span>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="tactile-press w-full cursor-pointer rounded-full bg-[var(--sc-accent)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--sc-accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Đang lưu...' : 'Lưu khoản chi'}
            </button>
          </div>
        </div>
      </form>
    </main>
  )
}
