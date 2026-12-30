'use client'

import type { ReactNode } from 'react'
import { useLinkStatus } from 'next/link'
import { Loader2 } from 'lucide-react'

interface LinkPendingIconProps {
  fallback: ReactNode
  spinnerClassName?: string
}

/**
 * Displays a spinning loader while its parent Next.js `<Link>` navigation is pending.
 * Must be rendered as a descendant of `<Link>`.
 */
export function LinkPendingIcon({
  fallback,
  spinnerClassName = 'h-4 w-4 shrink-0',
}: LinkPendingIconProps) {
  const { pending } = useLinkStatus()

  if (pending) {
    return (
      <Loader2
        className={`animate-spin ${spinnerClassName}`}
        aria-hidden="true"
      />
    )
  }

  return <>{fallback}</>
}
