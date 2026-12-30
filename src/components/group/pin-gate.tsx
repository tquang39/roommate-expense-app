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
    <main className="flex min-h-screen items-center justify-center bg-[var(--sc-bg)] px-5 py-12 text-[var(--sc-ink)]">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-6">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sc-accent-soft)] text-[var(--sc-accent)]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--sc-ink)]">
            {groupName}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--sc-ink-muted)]">
            Nhập mã PIN 4 chữ số để mở khóa nhóm trên thiết bị này.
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
              className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-4 py-3 text-center text-2xl font-semibold tabular-nums tracking-[0.5em] text-[var(--sc-ink)] placeholder:text-[#d6d3d1] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-[var(--sc-danger-soft)] px-3.5 py-2.5 text-center text-xs font-medium text-[var(--sc-danger)]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || pin.length !== 4}
            className="tactile-press w-full cursor-pointer rounded-xl bg-[var(--sc-accent)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--sc-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Đang kiểm tra...' : 'Mở khóa nhóm'}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link
            href="/groups"
            className="tactile-press inline-flex items-center gap-1.5 text-xs font-medium text-[var(--sc-ink-muted)] hover:text-[var(--sc-ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay về danh sách nhóm</span>
          </Link>
        </div>
      </div>
    </main>
  )
}
