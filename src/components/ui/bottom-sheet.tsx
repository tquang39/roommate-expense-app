'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)

interface BottomSheetProps {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  disabled?: boolean
  children: ReactNode
}

// renders a native-feeling bottom sheet on mobile and centered dialog on desktop
export function BottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  disabled = false,
  children,
}: BottomSheetProps) {
  const titleId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !disabled) {
        onClose()
      }
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, disabled, onClose])

  useGSAP(
    () => {
      if (!isOpen || !backdropRef.current || !sheetRef.current) return
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.2, ease: 'power2.out' }
        )
        gsap.fromTo(
          sheetRef.current,
          { y: 40, opacity: 0, scale: 0.98 },
          { y: 0, opacity: 1, scale: 1, duration: 0.24, ease: 'power3.out' }
        )
      })

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(backdropRef.current, { opacity: 1 })
        gsap.set(sheetRef.current, { y: 0, opacity: 1, scale: 1 })
      })

      return () => mm.revert()
    },
    { scope: rootRef, dependencies: [isOpen], revertOnUpdate: true }
  )

  if (!isOpen) return null

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        ref={backdropRef}
        className="absolute inset-0 bg-[#1c1917]/35 backdrop-blur-[2px]"
        onClick={() => {
          if (!disabled) onClose()
        }}
      />

      <div
        ref={sheetRef}
        className="relative z-10 max-h-[90dvh] w-full overflow-y-auto rounded-t-[28px] bg-[var(--sc-surface)] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_40px_-10px_rgba(28,25,23,0.22)] sm:max-w-sm sm:rounded-2xl sm:p-6 sm:shadow-[0_20px_50px_-12px_rgba(28,25,23,0.2)]"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--sc-border)] sm:hidden" />

        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-lg font-semibold tracking-tight text-[var(--sc-ink)]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-[var(--sc-ink-muted)]">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={disabled}
            aria-label="Đóng hộp thoại"
            className="tactile-press flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--sc-muted-bg)] text-[var(--sc-ink-subtle)] hover:bg-[var(--sc-border)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {children}
      </div>
    </div>
  )
}
