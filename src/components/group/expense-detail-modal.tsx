'use client'

import { BottomSheet } from '@/components/ui/bottom-sheet'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { ExpenseWithDetails } from '@/types'

interface ExpenseDetailModalProps {
  expense: ExpenseWithDetails | null
  onClose: () => void
}

/**
 * Displays the itemized breakdown and per-member splits for a selected expense.
 */
export function ExpenseDetailModal({
  expense,
  onClose,
}: ExpenseDetailModalProps) {
  const items = expense?.items ?? []
  const totalRoundedSplits = items.reduce(
    (sum, item) =>
      sum + item.splits.reduce((itemSum, split) => itemSum + split.amount_owed, 0),
    0
  )

  return (
    <BottomSheet
      isOpen={Boolean(expense)}
      onClose={onClose}
      title={expense?.title ?? 'Chi tiết hóa đơn'}
      subtitle={
        expense
          ? `${expense.payer_name} trả · ${formatDate(expense.expense_date)}`
          : undefined
      }
    >
      {expense && (
        <div>
          <div className="mb-5 text-center">
            <p className="text-[36px] font-bold leading-none tracking-[-0.03em] text-[var(--sc-ink)] tabular-nums">
              {formatCurrency(expense.total_amount)}
            </p>
            {totalRoundedSplits > expense.total_amount && (
              <p className="mt-1.5 text-xs text-[#047857] tabular-nums">
                Tổng chia sau làm tròn: {formatCurrency(totalRoundedSplits)}
              </p>
            )}
          </div>

          <h3 className="mb-2 text-[13px] font-semibold text-[var(--sc-ink-muted)]">
            Chi tiết các mục ({items.length})
          </h3>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d6d3d1] bg-[var(--sc-bg)] px-4 py-8 text-center">
              <p className="text-xs leading-relaxed text-[var(--sc-ink-muted)]">
                Chưa có chi tiết từng mục cho hóa đơn này.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--sc-border)] overflow-hidden rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-bg)]">
              {items.map((item) => {
                const firstOwed = item.splits[0]?.amount_owed ?? 0
                const hasEqualSplits =
                  item.splits.length > 0 &&
                  item.splits.every((split) => split.amount_owed === firstOwed)

                return (
                  <li key={item.id} className="px-3.5 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 text-[14px] font-semibold text-[var(--sc-ink)]">
                        {item.name}
                      </p>
                      <p className="shrink-0 text-[14px] font-bold text-[var(--sc-ink)] tabular-nums">
                        {formatCurrency(item.amount)}
                      </p>
                    </div>

                    {item.splits.length > 0 && (
                      <>
                        <p className="mt-1 text-xs text-[var(--sc-ink-muted)]">
                          Chia {item.splits.length} người
                          {hasEqualSplits && (
                            <>
                              {' · '}
                              <span className="font-semibold text-[#047857] tabular-nums">
                                {formatCurrency(firstOwed)}/người
                              </span>
                            </>
                          )}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.splits.map((split) => (
                            <span
                              key={`${item.id}-${split.user_id}`}
                              className="inline-flex items-center rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--sc-ink-subtle)] tabular-nums"
                            >
                              {hasEqualSplits
                                ? split.user_name
                                : `${split.user_name} · ${formatCurrency(split.amount_owed)}`}
                            </span>
                          ))}
                        </div>
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          <button
            type="button"
            onClick={onClose}
            className="tactile-press mt-5 w-full cursor-pointer rounded-xl bg-[var(--sc-ink)] px-4 py-3 text-sm font-semibold text-white hover:bg-[#292524]"
          >
            Đóng
          </button>
        </div>
      )}
    </BottomSheet>
  )
}
