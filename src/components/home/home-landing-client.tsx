'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { BrandLogo } from '@/components/ui/brand-logo'
import { LinkPendingIcon } from '@/components/ui/link-pending-icon'
import { useRecentGroups } from '@/hooks/use-recent-groups'

export function HomeLandingClient() {
  const { recentGroups, isLoaded } = useRecentGroups()
  const [isGoogleSheetOpen, setIsGoogleSheetOpen] = useState(false)

  // Placeholder until Google sign-in is wired:
  // supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: '/groups' } })
  const handleGoogleSignIn = () => {
    setIsGoogleSheetOpen(true)
  }

  const hasRecentGroups = isLoaded && recentGroups.length > 0

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[var(--sc-bg)] text-[var(--sc-ink)]">
      {/* Minimal Top Navbar */}
      <header className="border-b border-[var(--sc-border)]/70">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-5 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-[15px] font-bold tracking-tight text-[var(--sc-ink)]"
          >
            <BrandLogo size={28} decorative />
            <span>Sổ Chung</span>
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              href="/demo"
              className="text-xs font-medium text-[var(--sc-ink-subtle)] transition-colors hover:text-[var(--sc-ink)]"
            >
              Xem mẫu
            </Link>
            {hasRecentGroups && (
              <Link
                href="/groups"
                className="tactile-press rounded-full bg-[var(--sc-accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--sc-accent)] hover:bg-[#d1fae5]"
              >
                Nhóm của tôi ({recentGroups.length})
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Centered Minimal Entry Area */}
      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-[360px] space-y-6">
          {/* Returning-user shortcut */}
          {hasRecentGroups && (
            <Link
              href="/groups"
              className="tactile-press flex w-full items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-[var(--sc-accent-soft)] px-3.5 py-2.5 text-left"
            >
              <span className="truncate text-xs font-medium text-[#065f46]">
                Bạn có {recentGroups.length} nhóm trên thiết bị này
              </span>
              <span className="shrink-0 text-xs font-semibold text-[var(--sc-accent)]">
                Mở ngay →
              </span>
            </Link>
          )}

          {/* Brand Header */}
          <div className="space-y-3 text-center">
            <div className="flex justify-center">
              <BrandLogo size={48} />
            </div>
            <h1 className="text-[28px] font-bold leading-[1.18] tracking-[-0.03em] text-[var(--sc-ink)] sm:text-[32px]">
              Cùng chia sẻ,
              <br />
              <span className="text-[var(--sc-accent)]">cùng thoải mái.</span>
            </h1>
            <p className="text-[14.5px] leading-relaxed text-[var(--sc-ink-muted)]">
              Quản lý chi tiêu chung cùng nhóm bạn dễ dàng hơn.
            </p>
          </div>

          {/* Entry Choice Card */}
          <div className="space-y-3 rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
            <Link
              href="/groups"
              className="tactile-press flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--sc-accent)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--sc-accent-hover)]"
            >
              <span>Dùng ngay không cần đăng nhập</span>
              <LinkPendingIcon
                fallback={<ArrowRight className="h-4 w-4 shrink-0" />}
                spinnerClassName="h-4 w-4 shrink-0 text-white"
              />
            </Link>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--sc-border)]" />
              <span className="text-xs text-[#a8a29e]">hoặc</span>
              <div className="h-px flex-1 bg-[var(--sc-border)]" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="tactile-press flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-4 py-2.5 text-sm font-medium text-[var(--sc-ink)] hover:bg-[#f5f3ef]"
            >
              <span className="flex items-center gap-2.5">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.66z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.45 1.14-4.06 1.14-3.12 0-5.77-2.11-6.71-4.95H1.29v3.11A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.29 14.27a7.2 7.2 0 0 1 0-4.54V6.62H1.29a12 12 0 0 0 0 10.76l4-3.11z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.78c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.11C6.23 6.89 8.88 4.78 12 4.78z"
                  />
                </svg>
                <span>Tiếp tục với Google</span>
              </span>
              <span className="rounded-full bg-[var(--sc-muted-bg)] px-2 py-0.5 text-xs font-medium text-[var(--sc-ink-muted)]">
                Sắp ra mắt
              </span>
            </button>
          </div>

          {/* Quiet Privacy Note */}
          <p className="text-center text-xs text-[var(--sc-ink-muted)]">
            Bảo mật qua link riêng và mã PIN tùy chọn.
          </p>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[var(--sc-border)]/70">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-5 py-4 text-xs text-[var(--sc-ink-muted)]">
          <span>Sổ Chung</span>
          <Link
            href="/demo"
            className="font-medium text-[var(--sc-accent)] hover:underline"
          >
            Xem thử nhóm mẫu →
          </Link>
        </div>
      </footer>

      {/* Google Sign-In Coming Soon Sheet */}
      <BottomSheet
        isOpen={isGoogleSheetOpen}
        onClose={() => setIsGoogleSheetOpen(false)}
        title="Đăng nhập với Google"
        subtitle="Sắp ra mắt"
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-[var(--sc-ink-subtle)]">
            Tính năng đồng bộ nhóm qua tài khoản Google đang được hoàn thiện.
            Hiện tại bạn có thể dùng ngay không cần đăng nhập.
          </p>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setIsGoogleSheetOpen(false)}
              className="tactile-press flex-1 cursor-pointer rounded-xl bg-[var(--sc-muted-bg)] px-4 py-3 text-sm font-medium text-[var(--sc-ink-subtle)] hover:bg-[var(--sc-border)]"
            >
              Đóng
            </button>
            <Link
              href="/groups"
              onClick={() => setIsGoogleSheetOpen(false)}
              className="tactile-press flex-[1.5] rounded-xl bg-[var(--sc-accent)] px-4 py-3 text-center text-sm font-semibold text-white hover:bg-[var(--sc-accent-hover)]"
            >
              Dùng ngay
            </Link>
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}
