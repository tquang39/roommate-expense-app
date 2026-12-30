'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Check, Copy, QrCode, X } from 'lucide-react'
import { buildVietQrUrl } from '@/modules/settlement/calculator'
import { formatCurrency } from '@/lib/utils'
import type { DebtTransaction } from '@/types'

interface VietQrModalProps {
  transaction: DebtTransaction | null
  groupName: string
  onClose: () => void
}

export function VietQrModal({
  transaction,
  groupName,
  onClose,
}: VietQrModalProps) {
  const [copiedAccount, setCopiedAccount] = useState(false)

  if (!transaction) return null

  const transferNote = `${transaction.from.name} tra ${groupName}`
  const qrUrl =
    transaction.to.bank_code && transaction.to.bank_account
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
    if (!transaction.to.bank_account) return
    try {
      await navigator.clipboard.writeText(transaction.to.bank_account)
      setCopiedAccount(true)
      setTimeout(() => setCopiedAccount(false), 2000)
    } catch {
      // ignore clipboard failures on restricted contexts
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vietqr-modal-title"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2
              id="vietqr-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              Chuyển khoản VietQR
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {transaction.from.name} → {transaction.to.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại VietQR"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-center">
          <p className="text-xs font-medium text-emerald-700">Số tiền cần trả</p>
          <p className="mt-0.5 text-2xl font-bold text-emerald-800">
            {formatCurrency(transaction.amount)}
          </p>
        </div>

        {qrUrl ? (
          <>
            <div className="mb-4 flex justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
              <Image
                src={qrUrl}
                alt={`Mã VietQR chuyển cho ${transaction.to.name}`}
                width={260}
                height={330}
                unoptimized
                className="h-auto max-h-72 w-auto object-contain"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Ngân hàng</span>
                <span className="font-semibold text-slate-900">
                  {transaction.to.bank_code}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Số tài khoản</span>
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-mono font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  <span>{transaction.to.bank_account}</span>
                  {copiedAccount ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              {transaction.to.bank_holder_name && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Chủ tài khoản</span>
                  <span className="font-semibold text-slate-900">
                    {transaction.to.bank_holder_name}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Nội dung CK</span>
                <span className="truncate font-medium text-slate-800">
                  {transferNote}
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-500">
              <QrCode className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-slate-800">
              Chưa có thông tin ngân hàng
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {transaction.to.name} chưa cập nhật mã ngân hàng và số tài khoản
              nên chưa thể tạo mã VietQR tự động.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full cursor-pointer rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
        >
          Đóng
        </button>
      </div>
    </div>
  )
}
