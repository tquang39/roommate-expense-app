'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft, Lock } from 'lucide-react'
import { verifyGroupPin } from '@/app/actions/group'

interface PinGateProps {
  groupId: string
  groupName: string
}

export function PinGate({ groupId, groupName }: PinGateProps) {
  const router = useRouter()
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // verifies the 4-digit pin on the server and refreshes the group route
  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setError(null)
    setIsSubmitting(true)

    try {
      const result = await verifyGroupPin(groupId, pin)
      if (!result.success) {
        setError(result.error)
        return
      }
      router.refresh()
    } catch {
      setError('Đã xảy ra lỗi kết nối. Vui lòng thử lại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">{groupName}</h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Nhóm này được bảo vệ bằng mã PIN 4 chữ số. Nhập PIN một lần để mở
            khóa trên thiết bị này.
          </p>
        </div>

        <form onSubmit={handleVerifyPin} className="space-y-4">
          <div>
            <label htmlFor="pin-input" className="sr-only">
              Mã PIN 4 chữ số
            </label>
            <input
              id="pin-input"
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              required
              autoFocus
              value={pin}
              onChange={(e) =>
                setPin(e.target.value.replace(/\D/g, '').slice(0, 4))
              }
              placeholder="••••"
              disabled={isSubmitting}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-2xl font-semibold tracking-[0.5em] text-slate-900 placeholder:text-slate-300 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-center text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || pin.length !== 4}
            className="w-full cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Đang kiểm tra...' : 'Mở khóa nhóm'}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay về trang chủ</span>
          </Link>
        </div>
      </div>
    </main>
  )
}
