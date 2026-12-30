'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Check, Copy, QrCode } from 'lucide-react'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { SlideToConfirm } from '@/components/ui/slide-to-confirm'
import { buildVietQrUrl } from '@/modules/settlement/calculator'
import { formatCurrency } from '@/lib/utils'
import type { DebtTransaction } from '@/types'

interface VietQrModalProps {
  transaction: DebtTransaction | null
  groupName: string
  onClose: () => void
  onConfirmPaid?: () => Promise<void> | void
  isConfirming?: boolean
  confirmError?: string | null
  confirmLabel?: string
}

export function VietQrModal({
  transaction,
  groupName,
  onClose,
  onConfirmPaid,
  isConfirming = false,
  confirmError = null,
  confirmLabel = 'Trượt để xác nhận đã nhận',
}: VietQrModalProps) {
  const [copiedAccount, setCopiedAccount] = useState(false)

  const transferNote = transaction
    ? `${transaction.from.name} tra ${groupName}`
    : ''
  const qrUrl =
    transaction && transaction.to.bank_code && transaction.to.bank_account
      ? buildVietQrUrl({
          bankCode: transaction.to.bank_code,
          bankAccount: transaction.to.bank_account,
          amount: transaction.amount,
          addInfo: transferNote,
          accountName: transaction.to.bank_holder_name ?? undefined,
        })
      : null

  // copies the creditor bank account number to clipboard with brief feedback
  const handleCopyAccount = async () => {
    if (!transaction?.to.bank_account) return
    try {
      await navigator.clipboard.writeText(transaction.to.bank_account)
      setCopiedAccount(true)
      setTimeout(() => setCopiedAccount(false), 2000)
    } catch {
      // ignore clipboard failures on restricted contexts
    }
  }

  return (
    <BottomSheet
      isOpen={Boolean(transaction)}
      onClose={onClose}
      disabled={isConfirming}
      title="Chuyển khoản VietQR"
      subtitle={
        transaction
          ? `${transaction.from.name} → ${transaction.to.name} · ${groupName}`
          : undefined
      }
    >
      {transaction && (
        <div>
          <p className="mb-4 text-center text-[36px] font-bold leading-none tracking-[-0.03em] text-[var(--sc-ink)] tabular-nums">
            {formatCurrency(transaction.amount)}
          </p>

          {qrUrl ? (
            <>
              <div className="mb-4 flex justify-center overflow-hidden rounded-2xl border border-[var(--sc-border)] bg-white p-3">
                <Image
                  src={qrUrl}
                  alt={`Mã VietQR chuyển cho ${transaction.to.name}`}
                  width={260}
                  height={330}
                  unoptimized
                  className="h-auto max-h-64 w-auto object-contain"
                />
              </div>

              <div className="divide-y divide-[var(--sc-border)] rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3.5 text-xs">
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <span className="text-[var(--sc-ink-muted)]">Ngân hàng</span>
                  <span className="font-semibold text-[var(--sc-ink)]">
                    {transaction.to.bank_code}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <span className="text-[var(--sc-ink-muted)]">Số tài khoản</span>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="tactile-press inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[var(--sc-accent)] tabular-nums hover:text-[var(--sc-accent-hover)]"
                  >
                    <span>{transaction.to.bank_account}</span>
                    <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                      {copiedAccount ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </button>
                </div>
                {transaction.to.bank_holder_name && (
                  <div className="flex items-center justify-between gap-2 py-2.5">
                    <span className="text-[var(--sc-ink-muted)]">
                      Chủ tài khoản
                    </span>
                    <span className="font-semibold text-[var(--sc-ink)]">
                      {transaction.to.bank_holder_name}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <span className="text-[var(--sc-ink-muted)]">Nội dung</span>
                  <span className="truncate font-medium text-[var(--sc-ink)]">
                    {transferNote}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#d6d3d1] bg-[var(--sc-bg)] px-4 py-8 text-center">
              <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--sc-muted-bg)] text-[var(--sc-ink-muted)]">
                <QrCode className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-[var(--sc-ink)]">
                Chưa có thông tin ngân hàng
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--sc-ink-muted)]">
                {transaction.to.name} chưa gắn mã ngân hàng và số tài khoản.
              </p>
            </div>
          )}

          {confirmError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-[var(--sc-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--sc-danger)]"
            >
              {confirmError}
            </div>
          )}

          <div className="mt-5">
            {onConfirmPaid ? (
              <SlideToConfirm
                label={confirmLabel}
                isConfirming={isConfirming}
                onConfirm={onConfirmPaid}
              />
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="tactile-press w-full cursor-pointer rounded-xl bg-[var(--sc-ink)] px-4 py-3 text-sm font-semibold text-white hover:bg-[#292524]"
              >
                Đóng
              </button>
            )}
          </div>
        </div>
      )}
    </BottomSheet>
  )
}
