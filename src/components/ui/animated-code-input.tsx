'use client'

import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import {
  buildRoundedRectPerimeterPath,
  sanitizeCodeInput,
  shouldRoutePasteToUrl,
  type CodeInputMode,
} from '@/lib/code-input-utils'

gsap.registerPlugin(useGSAP)

export type CodeInputStatus = 'idle' | 'verifying' | 'success' | 'error'

export interface AnimatedCodeInputProps {
  length: 4 | 6 | 8
  mode: CodeInputMode
  value: string
  onChange: (value: string) => void
  onComplete?: (value: string) => void
  onUrlPaste?: (rawText: string) => void
  status?: CodeInputStatus
  masked?: boolean
  groupBreakAt?: number
  disabled?: boolean
  autoFocus?: boolean
  drawDelayMs?: number
  replayKey?: number
  errorShakeKey?: number
  inputId?: string
  ariaLabel?: string
}

interface SlotMetrics {
  viewW: number
  viewH: number
  radius: number
  boxClass: string
  rowGapClass: string
  textClass: string
}

const SLOT_METRICS: Record<4 | 6 | 8, SlotMetrics> = {
  4: {
    viewW: 50,
    viewH: 56,
    radius: 13,
    boxClass: 'h-[56px] w-[50px]',
    rowGapClass: 'gap-2.5',
    textClass: 'text-[20px]',
  },
  6: {
    viewW: 42,
    viewH: 52,
    radius: 11,
    boxClass: 'h-[48px] w-[38px] sm:h-[52px] sm:w-[42px]',
    rowGapClass: 'gap-1.5 sm:gap-2',
    textClass: 'text-[19px]',
  },
  8: {
    viewW: 36,
    viewH: 46,
    radius: 9,
    boxClass: 'h-[42px] w-[31px] sm:h-[46px] sm:w-[36px]',
    rowGapClass: 'gap-[3px] sm:gap-1',
    textClass: 'text-[15px] sm:text-[16px]',
  },
}

const EMERALD = '#059669'
const EMERALD_SOFT = '#ecfdf5'
const EMERALD_BORDER = '#a7f3d0'
const BORDER_REST = '#e7e5e4'
const BORDER_FILLED = '#d6d3d1'
const ROSE = '#be123c'

/**
 * Reusable minimalist OTP/PIN/group-code input with GSAP + SVG path tracing:
 * 1) Draw-in: crisp emerald dot traces each rounded-rect hairline perimeter.
 * 2) Verifying: quiet opacity shimmer wave across slots.
 * 3) Success: dots collapse to center and draw a checkmark inside an emerald-soft ring.
 * 4) Error: damped micro-shake with rose hairline border.
 */
export function AnimatedCodeInput({
  length,
  mode,
  value,
  onChange,
  onComplete,
  onUrlPaste,
  status = 'idle',
  masked = false,
  groupBreakAt,
  disabled = false,
  autoFocus = false,
  drawDelayMs = 0,
  replayKey = 0,
  errorShakeKey = 0,
  inputId,
  ariaLabel,
}: AnimatedCodeInputProps) {
  const [isFocused, setIsFocused] = useState(false)

  const containerRef = useRef<HTMLDivElement>(null)
  const slotsWrapRef = useRef<HTMLDivElement>(null)
  const slotsRowRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const slotBoxRefs = useRef<(HTMLDivElement | null)[]>([])
  const pathRefs = useRef<(SVGPathElement | null)[]>([])
  const dotRefs = useRef<(SVGCircleElement | null)[]>([])
  const morphSvgRef = useRef<SVGSVGElement>(null)
  const morphDotRefs = useRef<(SVGCircleElement | null)[]>([])
  const morphRingRef = useRef<SVGCircleElement>(null)
  const morphCheckGroupRef = useRef<SVGGElement>(null)
  const morphCheckPathRef = useRef<SVGPathElement>(null)
  const drawTlRef = useRef<gsap.core.Timeline | null>(null)

  const metrics = SLOT_METRICS[length]
  const isLocked = disabled || status === 'verifying' || status === 'success'

  const perimeterPath = useMemo(
    () =>
      buildRoundedRectPerimeterPath(
        metrics.viewW,
        metrics.viewH,
        metrics.radius,
        1
      ),
    [metrics.viewW, metrics.viewH, metrics.radius]
  )

  useEffect(() => {
    if (!autoFocus || isLocked) return
    const timer = setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true })
    }, 60)
    return () => clearTimeout(timer)
  }, [autoFocus, isLocked, replayKey])

  // Draw-in animation: crisp 2px emerald bead traces each slot perimeter
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      const paths = pathRefs.current.slice(0, length)
      const dots = dotRefs.current.slice(0, length)

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ delay: drawDelayMs / 1000 })
        drawTlRef.current = tl
        const stagger = length === 8 ? 0.028 : 0.04
        const drawDur = 0.34
        const fadeDur = 0.12

        paths.forEach((path, idx) => {
          const dot = dots[idx]
          if (!path || !dot) return

          const totalLen = path.getTotalLength()
          const proxy = { p: 0 }

          gsap.set(path, {
            strokeDasharray: totalLen,
            strokeDashoffset: totalLen,
            stroke: EMERALD,
          })
          gsap.set(dot, { opacity: 0 })

          const startAt = idx * stagger
          tl.to(
            proxy,
            {
              p: 1,
              duration: drawDur,
              ease: 'power3.out',
              onUpdate: () => {
                const clamped = Math.min(1, Math.max(0, proxy.p))
                path.style.strokeDashoffset = String(totalLen * (1 - clamped))
                const pt = path.getPointAtLength(totalLen * clamped)
                dot.setAttribute('cx', String(pt.x))
                dot.setAttribute('cy', String(pt.y))
                dot.setAttribute('opacity', '1')
              },
            },
            startAt
          )
            .to(
              dot,
              {
                opacity: 0,
                duration: fadeDur,
                ease: 'power2.out',
              },
              startAt + drawDur
            )
            .set(path, { clearProps: 'stroke' }, startAt + drawDur + fadeDur)
        })
      })

      mm.add('(prefers-reduced-motion: reduce)', () => {
        drawTlRef.current = null
        paths.forEach((path) => {
          if (!path) return
          gsap.set(path, { strokeDashoffset: 0, clearProps: 'stroke' })
        })
        dots.forEach((dot) => {
          if (!dot) return
          gsap.set(dot, { opacity: 0 })
        })
      })

      return () => {
        drawTlRef.current = null
        mm.revert()
      }
    },
    {
      scope: containerRef,
      dependencies: [length, replayKey, drawDelayMs],
      revertOnUpdate: true,
    }
  )

  // Success morph: dissolve slots -> dots converge to center -> checkmark inside emerald-soft ring
  useGSAP(
    () => {
      const wrap = slotsWrapRef.current
      const row = slotsRowRef.current
      const svg = morphSvgRef.current
      const ring = morphRingRef.current
      const checkGroup = morphCheckGroupRef.current
      const checkPath = morphCheckPathRef.current
      const dots = morphDotRefs.current.slice(0, length)
      const boxes = slotBoxRefs.current.slice(0, length)

      if (!wrap || !row || !svg || !ring || !checkGroup || !checkPath) return

      if (status !== 'success') {
        gsap.set(row, { opacity: 1 })
        gsap.set(svg, { opacity: 0 })
        gsap.set(ring, { opacity: 0, attr: { r: 0 } })
        gsap.set(checkGroup, { opacity: 0 })
        dots.forEach((dot) => {
          if (dot) gsap.set(dot, { opacity: 0, attr: { r: 0 } })
        })
        return
      }

      drawTlRef.current?.progress(1)

      const wrapRect = wrap.getBoundingClientRect()
      const w = wrapRect.width || 300
      const h = wrapRect.height || metrics.viewH
      const centerX = w / 2
      const centerY = h / 2

      svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
      checkGroup.setAttribute(
        'transform',
        `translate(${centerX - 12}, ${centerY - 12})`
      )
      ring.setAttribute('cx', String(centerX))
      ring.setAttribute('cy', String(centerY))

      const checkLen = checkPath.getTotalLength()
      const startXs = boxes.map((box, idx) => {
        if (!box) {
          const offset = (idx - (length - 1) / 2) * 32
          return centerX + offset
        }
        const rect = box.getBoundingClientRect()
        return rect.left - wrapRect.left + rect.width / 2
      })

      dots.forEach((dot, idx) => {
        if (!dot) return
        dot.setAttribute('cx', String(startXs[idx]))
        dot.setAttribute('cy', String(centerY))
        dot.setAttribute('r', '0')
        dot.setAttribute('opacity', '1')
      })

      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.set(svg, { opacity: 1 })
        gsap.set(ring, { opacity: 0, attr: { r: 0 } })
        gsap.set(checkGroup, { opacity: 0 })
        gsap.set(checkPath, {
          strokeDasharray: checkLen,
          strokeDashoffset: checkLen,
        })

        const tl = gsap.timeline()
        tl.to(row, { opacity: 0, duration: 0.16, ease: 'power2.out' }, 0)

        dots.forEach((dot) => {
          if (!dot) return
          tl.to(
            dot,
            { attr: { r: 3.5 }, duration: 0.16, ease: 'back.out(1.6)' },
            0
          )
          tl.to(
            dot,
            {
              attr: { cx: centerX },
              duration: 0.25,
              ease: 'power3.inOut',
            },
            0.14
          )
          tl.to(dot, { opacity: 0, duration: 0.04 }, 0.37)
        })

        tl.to(
          ring,
          { opacity: 1, attr: { r: 20 }, duration: 0.22, ease: 'back.out(1.4)' },
          0.37
        )
        tl.set(checkGroup, { opacity: 1 }, 0.37)
        tl.to(
          checkPath,
          { strokeDashoffset: 0, duration: 0.24, ease: 'power3.out' },
          0.38
        )
      })

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(row, { opacity: 0 })
        gsap.set(svg, { opacity: 1 })
        dots.forEach((dot) => {
          if (dot) gsap.set(dot, { opacity: 0 })
        })
        gsap.set(ring, { opacity: 1, attr: { r: 20 } })
        gsap.set(checkGroup, { opacity: 1 })
        gsap.set(checkPath, {
          strokeDasharray: checkLen,
          strokeDashoffset: 0,
        })
      })

      return () => mm.revert()
    },
    {
      scope: containerRef,
      dependencies: [status, length, metrics.viewH],
    }
  )

  // Error damped micro-shake
  useGSAP(
    () => {
      if (status !== 'error' || !slotsRowRef.current) return
      drawTlRef.current?.progress(1)

      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          slotsRowRef.current,
          { x: 0 },
          {
            keyframes: [
              { x: -5, duration: 0.06 },
              { x: 5, duration: 0.075 },
              { x: -3, duration: 0.075 },
              { x: 2, duration: 0.05 },
              { x: 0, duration: 0.04 },
            ],
            ease: 'power2.out',
          }
        )
      })

      return () => mm.revert()
    },
    {
      scope: containerRef,
      dependencies: [status, errorShakeKey],
    }
  )

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isLocked) return
    drawTlRef.current?.progress(1)

    const next = sanitizeCodeInput(e.target.value, length, mode)
    onChange(next)
    if (next.length === length && next !== value) {
      onComplete?.(next)
    }
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (isLocked) return
    drawTlRef.current?.progress(1)

    const pasted = e.clipboardData.getData('text') || ''
    if (onUrlPaste && shouldRoutePasteToUrl(pasted)) {
      e.preventDefault()
      onUrlPaste(pasted.trim())
      return
    }

    e.preventDefault()
    const next = sanitizeCodeInput(pasted, length, mode)
    onChange(next)
    if (next.length === length) {
      onComplete?.(next)
    }
  }

  const activeIdx = Math.min(value.length, length - 1)

  const getSlotStroke = (isActive: boolean, hasChar: boolean): string => {
    if (status === 'error') return ROSE
    if (status === 'verifying') return EMERALD_BORDER
    if (isActive) return EMERALD
    if (hasChar) return BORDER_FILLED
    return BORDER_REST
  }

  const getSlotStrokeWidth = (isActive: boolean): number => {
    if (status === 'error') return 1.35
    if (isActive && status === 'idle') return 1.5
    return 1.25
  }

  return (
    <div ref={containerRef} className="relative py-1">
      <div
        ref={slotsWrapRef}
        className="relative flex min-h-[56px] items-center justify-center"
      >
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          inputMode={mode === 'numeric' ? 'numeric' : 'text'}
          autoComplete="one-time-code"
          autoCorrect="off"
          autoCapitalize={mode === 'alphanumeric' ? 'characters' : 'off'}
          spellCheck={false}
          maxLength={length}
          value={value}
          disabled={isLocked}
          aria-label={ariaLabel}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={handleChange}
          onPaste={handlePaste}
          className="absolute inset-0 z-20 h-full w-full cursor-text opacity-0 disabled:cursor-not-allowed"
        />

        <div
          ref={slotsRowRef}
          aria-hidden="true"
          className={`flex items-center justify-center ${metrics.rowGapClass}`}
        >
          {Array.from({ length }, (_, idx) => {
            const ch = value[idx] ?? ''
            const isActive = status === 'idle' && isFocused && idx === activeIdx
            const strokeColor = getSlotStroke(isActive, Boolean(ch))
            const strokeWidth = getSlotStrokeWidth(isActive)
            const showCaret = isActive && !ch

            return (
              <Fragment key={idx}>
                {groupBreakAt === idx && (
                  <span className="select-none text-base font-bold leading-none text-[#a8a29e]">
                    ·
                  </span>
                )}
                <div
                  ref={(el) => {
                    slotBoxRefs.current[idx] = el
                  }}
                  style={
                    status === 'verifying'
                      ? { animationDelay: `${idx * 65}ms` }
                      : undefined
                  }
                  className={`relative flex shrink-0 items-center justify-center ${metrics.boxClass} ${
                    status === 'verifying' ? 'sc-code-shimmer' : ''
                  }`}
                >
                  <svg
                    viewBox={`0 0 ${metrics.viewW} ${metrics.viewH}`}
                    className="absolute inset-0 h-full w-full overflow-visible"
                  >
                    <path
                      d={perimeterPath}
                      fill={status === 'verifying' ? '#faf9f7' : '#ffffff'}
                    />
                    <path
                      ref={(el) => {
                        pathRefs.current[idx] = el
                      }}
                      d={perimeterPath}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                    <circle
                      ref={(el) => {
                        dotRefs.current[idx] = el
                      }}
                      r={2.1}
                      fill={EMERALD}
                      opacity={0}
                    />
                  </svg>

                  <span
                    className={`relative z-10 flex select-none items-center justify-center font-semibold text-[var(--sc-ink)] tabular-nums ${metrics.textClass}`}
                  >
                    {masked && ch ? (
                      <span
                        key={`dot-${idx}`}
                        className="sc-code-pop inline-block h-2 w-2 rounded-full bg-[var(--sc-ink)]"
                      />
                    ) : ch ? (
                      <span
                        key={`char-${idx}-${ch}`}
                        className="sc-code-pop font-mono"
                      >
                        {ch}
                      </span>
                    ) : showCaret ? (
                      <span className="sc-code-caret inline-block h-[18px] w-[1.5px] rounded-full bg-[var(--sc-accent)]" />
                    ) : null}
                  </span>
                </div>
              </Fragment>
            )
          })}
        </div>

        {/* Overlay SVG for dots -> emerald-soft ring + checkmark morph */}
        <svg
          ref={morphSvgRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible opacity-0"
        >
          {Array.from({ length }, (_, idx) => (
            <circle
              key={idx}
              ref={(el) => {
                morphDotRefs.current[idx] = el
              }}
              r={0}
              fill={EMERALD}
              opacity={0}
            />
          ))}
          <circle
            ref={morphRingRef}
            r={0}
            fill={EMERALD_SOFT}
            stroke={EMERALD_BORDER}
            strokeWidth={1.25}
            opacity={0}
          />
          <g ref={morphCheckGroupRef} opacity={0}>
            <path
              ref={morphCheckPathRef}
              d="M 5 12.5 L 10 17.5 L 19 7"
              fill="none"
              stroke={EMERALD}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
    </div>
  )
}
