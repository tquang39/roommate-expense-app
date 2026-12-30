'use client'

import { useRef, useState } from 'react'
import { ArrowRight, Check, Loader2 } from 'lucide-react'
import gsap from 'gsap'
import { Draggable } from 'gsap/Draggable'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(Draggable, useGSAP)

interface SlideToConfirmProps {
  label: string
  confirmingLabel?: string
  isConfirming?: boolean
  onConfirm: () => Promise<void> | void
}

const CONFIRM_THRESHOLD = 0.78
const TRACK_PADDING = 5
const THUMB_SIZE = 48

// liquid-glass slide-to-confirm control preventing accidental one-tap payment confirmations
export function SlideToConfirm({
  label,
  confirmingLabel = 'Đang xác nhận...',
  isConfirming = false,
  onConfirm,
}: SlideToConfirmProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLButtonElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const onConfirmRef = useRef(onConfirm)
  const isConfirmingRef = useRef(isConfirming)
  const [completed, setCompleted] = useState(false)

  useGSAP(() => {
    onConfirmRef.current = onConfirm
    isConfirmingRef.current = isConfirming
  }, [onConfirm, isConfirming])

  useGSAP(
    (_context, contextSafe) => {
      const track = trackRef.current
      const thumb = thumbRef.current
      const labelEl = labelRef.current
      if (!track || !thumb || isConfirming || completed) return

      const getMaxX = () =>
        Math.max(0, track.clientWidth - THUMB_SIZE - TRACK_PADDING * 2)

      const resetThumb = contextSafe!(() => {
        gsap.to(thumb, { x: 0, duration: 0.24, ease: 'power3.out' })
        if (labelEl) {
          gsap.to(labelEl, { opacity: 1, duration: 0.18, ease: 'power2.out' })
        }
      })

      const [draggable] = Draggable.create(thumb, {
        type: 'x',
        bounds: track,
        inertia: false,
        dragClickables: true,
        onDrag() {
          const maxX = getMaxX()
          if (maxX <= 0 || !labelEl) return
          const progress = Math.min(1, Math.max(0, this.x / maxX))
          gsap.set(labelEl, { opacity: 1 - progress * 1.3 })
        },
        onRelease() {
          if (isConfirmingRef.current) {
            resetThumb()
            return
          }
          const maxX = getMaxX()
          const progress = maxX > 0 ? this.x / maxX : 0
          if (progress >= CONFIRM_THRESHOLD) {
            gsap.to(thumb, {
              x: maxX,
              duration: 0.14,
              ease: 'power2.out',
              onComplete: contextSafe!(() => {
                setCompleted(true)
                Promise.resolve(onConfirmRef.current()).finally(() => {
                  setCompleted(false)
                  gsap.set(thumb, { x: 0 })
                  if (labelEl) gsap.set(labelEl, { opacity: 1 })
                })
              }),
            })
          } else {
            resetThumb()
          }
        },
      })

      return () => {
        draggable.kill()
      }
    },
    { scope: trackRef, dependencies: [isConfirming, completed], revertOnUpdate: true }
  )

  const handleKeyboardConfirm = () => {
    if (isConfirming || completed) return
    setCompleted(true)
    Promise.resolve(onConfirm()).finally(() => {
      setCompleted(false)
    })
  }

  return (
    <div
      ref={trackRef}
      className="liquid-glass-track relative flex h-[58px] w-full select-none items-center overflow-hidden rounded-full px-[5px]"
    >
      <span
        ref={labelRef}
        className="pointer-events-none absolute inset-x-0 px-14 text-center text-xs font-semibold text-[#047857]"
      >
        {isConfirming || completed ? confirmingLabel : label}
      </span>

      <button
        ref={thumbRef}
        type="button"
        disabled={isConfirming || completed}
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handleKeyboardConfirm()
          }
        }}
        className="relative z-10 flex h-12 w-12 shrink-0 cursor-grab touch-none items-center justify-center rounded-full border border-[#a7f3d0] bg-white text-[var(--sc-accent)] shadow-[0_4px_12px_rgba(5,150,105,0.2)] active:cursor-grabbing disabled:cursor-wait"
      >
        {isConfirming ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : completed ? (
          <Check className="h-4 w-4" />
        ) : (
          <ArrowRight className="h-4 w-4" />
        )}
      </button>
    </div>
  )
}
