'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Loader2, Lock } from 'lucide-react'
import { verifyGroupPin } from '@/app/actions/group'
import {
  AnimatedCodeInput,
  type CodeInputStatus,
} from '@/components/ui/animated-code-input'

interface PinGateProps {
  groupId: string
  groupName: string
}

export function PinGate({ groupId, groupName }: PinGateProps) {
  const router = useRouter()
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<CodeInputStatus>('idle')
  const [errorShakeKey, setErrorShakeKey] = useState(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearPendingTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  useEffect(() => {
    return () => clearPendingTimer()
  }, [])

  // verifies the 4-digit pin on the server, plays status animation, then refreshes the route
  const submitPin = async (pinValue: string) => {
    if (status === 'verifying' || status === 'success') return
    clearPendingTimer()
    setError(null)
    setStatus('verifying')

    try {
      const result = await verifyGroupPin(groupId, pinValue)
      if (!result.success) {
        setError(result.error)
        setStatus('error')
        setErrorShakeKey((k) => k + 1)
        timerRef.current = setTimeout(() => {
          setPin('')
          setStatus('idle')
        }, 650)
        return
      }
      setStatus('success')
      timerRef.current = setTimeout(() => {
        router.refresh()
      }, 750)
    } catch {
      setError('Đã xảy ra lỗi kết nối. Vui lòng thử lại.')
      setStatus('error')
      setErrorShakeKey((k) => k + 1)
      timerRef.current = setTimeout(() => {
        setStatus('idle')
      }, 650)
    }
  }

  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault()
    if (pin.length !== 4) return
    void submitPin(pin)
  }

  const handlePinChange = (nextValue: string) => {
    clearPendingTimer()
    setPin(nextValue)
    if (status === 'error') {
      setStatus('idle')
    }
    if (error) {
      setError(null)
    }
  }

  const isBusy = status === 'verifying' || status === 'success'

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--sc-bg)] px-5 py-12 text-[var(--sc-ink)]">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-6">
        <div className="mb-5 flex flex-col items-center text-center">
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
            <AnimatedCodeInput
              length={4}
              mode="numeric"
              masked
              value={pin}
              onChange={handlePinChange}
              onComplete={(completedPin) => {
                void submitPin(completedPin)
              }}
              status={status}
              errorShakeKey={errorShakeKey}
              autoFocus
              inputId="pin-input"
              ariaLabel="Mã PIN 4 chữ số"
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
            disabled={isBusy || pin.length !== 4}
            className={
              status === 'success'
                ? 'flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[#a7f3d0] bg-[var(--sc-accent-soft)] px-4 text-sm font-semibold text-[var(--sc-accent)] transition-colors'
                : 'tactile-press flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--sc-accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--sc-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50'
            }
          >
            {status === 'verifying' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang kiểm tra...</span>
              </>
            ) : status === 'success' ? (
              <span>Đã mở khóa ✓</span>
            ) : (
              <span>Mở khóa nhóm</span>
            )}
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
