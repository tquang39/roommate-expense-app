'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ClipboardPaste,
  Link2,
  Loader2,
  Lock,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import { createGroup, resolveGroupInvite } from '@/app/actions/group'
import {
  AnimatedCodeInput,
  type CodeInputStatus,
} from '@/components/ui/animated-code-input'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { BrandLogo } from '@/components/ui/brand-logo'
import { LinkPendingIcon } from '@/components/ui/link-pending-icon'
import { useRecentGroups } from '@/hooks/use-recent-groups'
import {
  sanitizeCodeInput,
  shouldRoutePasteToUrl,
} from '@/lib/code-input-utils'

export function GroupsWorkspaceClient() {
  const router = useRouter()
  const { recentGroups, isLoaded, saveRecentGroup, removeRecentGroup } =
    useRecentGroups()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const [newGroupPin, setNewGroupPin] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [isJoinOpen, setIsJoinOpen] = useState(false)
  const [joinTab, setJoinTab] = useState<'code' | 'link'>('code')
  const [joinCode, setJoinCode] = useState('')
  const [joinInput, setJoinInput] = useState('')
  const [joinStatus, setJoinStatus] = useState<CodeInputStatus>('idle')
  const [joinError, setJoinError] = useState<string | null>(null)
  const [joinReplayKey, setJoinReplayKey] = useState(0)
  const [joinErrorShakeKey, setJoinErrorShakeKey] = useState(0)
  const joinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const isJoining = joinStatus === 'verifying' || joinStatus === 'success'

  const clearJoinTimer = () => {
    if (joinTimerRef.current) {
      clearTimeout(joinTimerRef.current)
      joinTimerRef.current = null
    }
  }

  useEffect(() => {
    return () => clearJoinTimer()
  }, [])

  // submits the new group form via server action, guards double-submit, and redirects to the group url
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setFormError(null)
    setIsSubmitting(true)
    try {
      const result = await createGroup({ name: newGroupName, pin: newGroupPin })
      if (!result.success) {
        setFormError(result.error)
        return
      }
      saveRecentGroup(result.group)
      setNewGroupName('')
      setNewGroupPin('')
      setIsModalOpen(false)
      router.push(`/groups/${result.group.id}`)
    } catch (error) {
      console.error('Error creating group:', error)
      setFormError('Đã xảy ra lỗi kết nối. Vui lòng thử lại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // resets form state and closes the create-group modal unless a submission is in flight
  const handleCloseModal = () => {
    if (isSubmitting) return
    setIsModalOpen(false)
    setFormError(null)
    setNewGroupName('')
    setNewGroupPin('')
  }

  // opens the join sheet starting cleanly on the 8-character code tab
  const handleOpenJoinModal = () => {
    clearJoinTimer()
    setJoinError(null)
    setJoinStatus('idle')
    setJoinTab('code')
    setJoinCode('')
    setJoinInput('')
    setJoinReplayKey((k) => k + 1)
    setIsJoinOpen(true)
  }

  // resets join-group sheet state unless a lookup or success transition is in flight
  const handleCloseJoinModal = () => {
    if (isJoining) return
    clearJoinTimer()
    setIsJoinOpen(false)
    setJoinError(null)
    setJoinStatus('idle')
    setJoinCode('')
    setJoinInput('')
  }

  const handleSwitchJoinTab = (nextTab: 'code' | 'link') => {
    if (isJoining || nextTab === joinTab) return
    clearJoinTimer()
    setJoinError(null)
    setJoinStatus('idle')
    setJoinTab(nextTab)
    if (nextTab === 'code') {
      setJoinReplayKey((k) => k + 1)
    }
  }

  // validates an invite link or 8-character code via server action and opens the group
  const submitJoinInvite = async (
    rawValue: string,
    sourceTab: 'code' | 'link'
  ) => {
    if (isJoining) return
    clearJoinTimer()
    setJoinError(null)
    setJoinStatus('verifying')
    try {
      const result = await resolveGroupInvite(rawValue)
      if (!result.success) {
        setJoinError(result.error)
        setJoinStatus('error')
        setJoinErrorShakeKey((k) => k + 1)
        joinTimerRef.current = setTimeout(() => {
          if (sourceTab === 'code') {
            setJoinCode('')
          }
          setJoinStatus('idle')
        }, 650)
        return
      }
      if (!result.group.hasPin) {
        saveRecentGroup({ id: result.group.id, name: result.group.name })
      }
      setJoinStatus('success')
      joinTimerRef.current = setTimeout(
        () => {
          setJoinCode('')
          setJoinInput('')
          setJoinStatus('idle')
          setIsJoinOpen(false)
          router.push(`/groups/${result.group.id}`)
        },
        sourceTab === 'code' ? 750 : 300
      )
    } catch (error) {
      console.error('Error joining group:', error)
      setJoinError('Đã xảy ra lỗi kết nối. Vui lòng thử lại.')
      setJoinStatus('error')
      setJoinErrorShakeKey((k) => k + 1)
      joinTimerRef.current = setTimeout(() => {
        setJoinStatus('idle')
      }, 650)
    }
  }

  // routes a full invite link pasted inside the 8-character tab directly to link verification
  const handleRoutedUrlPaste = (rawUrl: string) => {
    clearJoinTimer()
    setJoinTab('link')
    setJoinInput(rawUrl)
    setJoinError(null)
    void submitJoinInvite(rawUrl, 'link')
  }

  // reads an invite link or code from the device clipboard with smart routing
  const handlePasteInvite = async () => {
    if (isJoining) return
    try {
      const text = (await navigator.clipboard.readText()).trim()
      if (!text) {
        setJoinError(
          'Bộ nhớ tạm đang trống. Hãy copy link hoặc mã nhóm trước.'
        )
        return
      }

      if (joinTab === 'code') {
        if (shouldRoutePasteToUrl(text)) {
          handleRoutedUrlPaste(text)
          return
        }
        const cleaned = sanitizeCodeInput(text, 8, 'alphanumeric')
        if (!cleaned) {
          setJoinError(
            'Nội dung vừa dán không phải mã nhóm 8 ký tự hay link mời.'
          )
          return
        }
        setJoinCode(cleaned)
        setJoinError(null)
        if (joinStatus === 'error') setJoinStatus('idle')
        if (cleaned.length === 8) {
          void submitJoinInvite(cleaned, 'code')
        }
        return
      }

      setJoinInput(text)
      setJoinError(null)
      if (joinStatus === 'error') setJoinStatus('idle')
    } catch (error) {
      console.error('Error reading clipboard:', error)
      setJoinError(
        'Trình duyệt không cho đọc bộ nhớ tạm. Hãy nhấn giữ ô nhập để dán thủ công.'
      )
    }
  }

  const handleJoinGroup = (e: React.FormEvent) => {
    e.preventDefault()
    if (joinTab === 'code') {
      if (joinCode.length !== 8) return
      void submitJoinInvite(joinCode, 'code')
      return
    }
    if (!joinInput.trim()) return
    void submitJoinInvite(joinInput, 'link')
  }

  return (
    <main className="min-h-screen bg-[var(--sc-bg)] text-[var(--sc-ink)]">
      <div className="mx-auto max-w-md px-5 pb-32 pt-6">
        {/* Top utility row */}
        <div className="mb-6 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="tactile-press inline-flex items-center gap-1.5 text-xs font-medium text-[var(--sc-ink-muted)] hover:text-[var(--sc-ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Trang chủ</span>
          </Link>
          <span className="rounded-full bg-[var(--sc-muted-bg)] px-2.5 py-1 text-xs font-medium text-[var(--sc-ink-subtle)]">
            Không cần đăng nhập
          </span>
        </div>

        {/* Minimal brand header */}
        <header className="mb-8 flex items-center gap-3.5">
          <BrandLogo size={40} decorative />
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-[-0.03em] text-[var(--sc-ink)]">
              Sổ Chung
            </h1>
            <p className="mt-0.5 text-[14px] leading-relaxed text-[var(--sc-ink-muted)]">
              Cùng chia sẻ, cùng thoải mái.
            </p>
          </div>
        </header>

        {/* Quiet sample group row */}
        <section className="mb-8">
          <Link
            href="/demo"
            className="tactile-press group flex items-center justify-between gap-3 rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] px-4 py-3.5 hover:border-[#d6d3d1]"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--sc-accent-soft)] text-[var(--sc-accent)]">
                <ArrowRight className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-[var(--sc-ink)]">
                  Xem nhóm mẫu
                </h2>
                <p className="truncate text-[12.5px] text-[var(--sc-ink-muted)]">
                  Thử chia tiền 5 người và quét mã VietQR
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#a8a29e] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--sc-ink)]" />
          </Link>
        </section>

        {/* Recent groups in a single flat hairline-divided card */}
        <section>
          <h2 className="mb-2.5 text-[13px] font-semibold text-[var(--sc-ink-muted)]">
            Nhóm của bạn
          </h2>

          {!isLoaded ? (
            <div
              className="divide-y divide-[var(--sc-border)] overflow-hidden rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)]"
              aria-label="Đang tải danh sách nhóm"
            >
              <div className="h-[72px] animate-pulse bg-[#f5f5f4]/60" />
              <div className="h-[72px] animate-pulse bg-[#f5f5f4]/40" />
            </div>
          ) : recentGroups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d6d3d1] bg-[var(--sc-surface)] px-6 py-12 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--sc-muted-bg)] text-[var(--sc-ink-muted)]">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-[var(--sc-ink)]">
                Chưa có nhóm nào
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--sc-ink-muted)]">
                Bấm nút Tạo nhóm hoặc nhập mã / dán link mời từ bạn cùng phòng.
              </p>
              <button
                type="button"
                onClick={handleOpenJoinModal}
                className="tactile-press mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--sc-ink)] hover:border-[#d6d3d1] hover:bg-white"
              >
                <Link2 className="h-3.5 w-3.5 text-[var(--sc-accent)]" />
                <span>Vào nhóm bằng mã / link</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--sc-border)] overflow-hidden rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)]">
              {recentGroups.map((group) => (
                <li
                  key={group.id}
                  className="flex items-center gap-1 pr-2 transition-colors duration-150 hover:bg-[#faf9f7]"
                >
                  <Link
                    href={`/groups/${group.id}`}
                    className="tactile-press group flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-4"
                  >
                    <div className="min-w-0">
                      <h3 className="truncate text-[15.5px] font-semibold text-[var(--sc-ink)]">
                        {group.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--sc-ink-muted)]">
                        Xem sổ chi tiêu và mục cần thanh toán
                      </p>
                    </div>
                    <LinkPendingIcon
                      fallback={
                        <ChevronRight className="h-4 w-4 shrink-0 text-[#a8a29e] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--sc-accent)]" />
                      }
                      spinnerClassName="h-4 w-4 shrink-0 text-[var(--sc-accent)]"
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeRecentGroup(group.id)}
                    aria-label={`Xóa nhóm ${group.name} khỏi thiết bị`}
                    title="Xóa khỏi danh sách gần đây"
                    className="tactile-press flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#a8a29e] hover:bg-[var(--sc-danger-soft)] hover:text-[var(--sc-danger)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Restrained liquid-glass floating dual-action dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-5">
        <div className="liquid-glass-surface pointer-events-auto inline-flex items-center gap-1.5 rounded-full p-2">
          <button
            type="button"
            onClick={handleOpenJoinModal}
            className="tactile-press inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[14.5px] font-semibold text-[var(--sc-ink)] hover:bg-black/5"
          >
            <Link2 className="h-4 w-4 text-[var(--sc-accent)]" />
            <span>Vào nhóm</span>
          </button>
          <span className="h-5 w-px bg-[var(--sc-border)]" aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              setFormError(null)
              setIsModalOpen(true)
            }}
            className="tactile-press inline-flex cursor-pointer items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-[14.5px] font-semibold text-[var(--sc-ink)] hover:bg-black/5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--sc-accent)] text-white">
              <Plus className="h-4 w-4" />
            </span>
            <span>Tạo nhóm</span>
          </button>
        </div>
      </div>

      {/* Join existing group bottom sheet */}
      <BottomSheet
        isOpen={isJoinOpen}
        onClose={handleCloseJoinModal}
        disabled={isJoining}
        title="Vào nhóm có sẵn"
        subtitle="Nhập mã 8 ký tự hoặc dán link mời từ bạn cùng phòng."
      >
        <form onSubmit={handleJoinGroup} className="space-y-4">
          {/* Compact 2-tab switcher */}
          <div
            className="grid grid-cols-2 rounded-xl bg-[var(--sc-muted-bg)] p-0.5 text-xs"
            role="tablist"
            aria-label="Cách tham gia nhóm"
          >
            <button
              type="button"
              role="tab"
              aria-selected={joinTab === 'code'}
              disabled={isJoining}
              onClick={() => handleSwitchJoinTab('code')}
              className={`cursor-pointer rounded-[10px] py-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                joinTab === 'code'
                  ? 'bg-[var(--sc-surface)] font-semibold text-[var(--sc-ink)] shadow-sm'
                  : 'font-medium text-[var(--sc-ink-muted)] hover:text-[var(--sc-ink)]'
              }`}
            >
              Mã 8 ký tự
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={joinTab === 'link'}
              disabled={isJoining}
              onClick={() => handleSwitchJoinTab('link')}
              className={`cursor-pointer rounded-[10px] py-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                joinTab === 'link'
                  ? 'bg-[var(--sc-surface)] font-semibold text-[var(--sc-ink)] shadow-sm'
                  : 'font-medium text-[var(--sc-ink-muted)] hover:text-[var(--sc-ink)]'
              }`}
            >
              Dán link
            </button>
          </div>

          {joinTab === 'code' ? (
            <div className="space-y-2.5">
              <label htmlFor="join-code-input" className="sr-only">
                Mã nhóm 8 ký tự
              </label>
              <AnimatedCodeInput
                length={8}
                mode="alphanumeric"
                groupBreakAt={4}
                value={joinCode}
                onChange={(nextValue) => {
                  clearJoinTimer()
                  setJoinCode(nextValue)
                  if (joinStatus === 'error') setJoinStatus('idle')
                  if (joinError) setJoinError(null)
                }}
                onComplete={(completedCode) => {
                  void submitJoinInvite(completedCode, 'code')
                }}
                onUrlPaste={handleRoutedUrlPaste}
                status={joinStatus}
                drawDelayMs={140}
                replayKey={joinReplayKey}
                errorShakeKey={joinErrorShakeKey}
                autoFocus
                inputId="join-code-input"
                ariaLabel="Mã nhóm 8 ký tự"
              />
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handlePasteInvite}
                  disabled={isJoining}
                  className="tactile-press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[var(--sc-muted-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--sc-accent)] hover:bg-[var(--sc-border)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  <span>Dán</span>
                </button>
              </div>
            </div>
          ) : (
            <div>
              <label
                htmlFor="join-group-input"
                className="mb-1.5 block text-xs font-medium text-[var(--sc-ink-subtle)]"
              >
                Đường link mời hoặc tin nhắn chứa link
              </label>
              <div className="flex gap-2">
                <input
                  id="join-group-input"
                  type="text"
                  value={joinInput}
                  onChange={(e) => {
                    setJoinInput(e.target.value)
                    if (joinStatus === 'error') setJoinStatus('idle')
                    if (joinError) setJoinError(null)
                  }}
                  placeholder="VD: https://.../groups/..."
                  disabled={isJoining}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className="min-w-0 flex-1 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3.5 py-2.5 text-sm text-[var(--sc-ink)] placeholder:text-[#a8a29e] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handlePasteInvite}
                  disabled={isJoining}
                  className="tactile-press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3.5 py-2.5 text-xs font-semibold text-[var(--sc-ink)] hover:border-[#d6d3d1] hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ClipboardPaste className="h-4 w-4 text-[var(--sc-accent)]" />
                  <span>Dán</span>
                </button>
              </div>
            </div>
          )}

          {joinError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-[var(--sc-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--sc-danger)]"
            >
              {joinError}
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCloseJoinModal}
              disabled={isJoining}
              className="tactile-press flex-1 cursor-pointer rounded-xl bg-[var(--sc-muted-bg)] px-4 py-3 text-sm font-medium text-[var(--sc-ink-subtle)] hover:bg-[var(--sc-border)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={
                isJoining ||
                (joinTab === 'code' ? joinCode.length !== 8 : !joinInput.trim())
              }
              className={
                joinStatus === 'success'
                  ? 'flex flex-[1.5] items-center justify-center gap-1.5 rounded-xl border border-[#a7f3d0] bg-[var(--sc-accent-soft)] px-4 py-3 text-sm font-semibold text-[var(--sc-accent)] transition-colors'
                  : 'tactile-press flex flex-[1.5] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--sc-accent)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--sc-accent-hover)] disabled:cursor-not-allowed disabled:opacity-60'
              }
            >
              {joinStatus === 'verifying' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang tìm...</span>
                </>
              ) : joinStatus === 'success' ? (
                <span>Đã tìm thấy ✓</span>
              ) : (
                <span>Mở nhóm</span>
              )}
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* Create group bottom sheet */}
      <BottomSheet
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        disabled={isSubmitting}
        title="Tạo nhóm mới"
        subtitle="Nhóm có đường link riêng để gửi cho bạn cùng phòng."
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <div>
            <label
              htmlFor="group-name"
              className="mb-1.5 block text-xs font-medium text-[var(--sc-ink-subtle)]"
            >
              Tên nhóm <span className="text-[var(--sc-danger)]">*</span>
            </label>
            <input
              id="group-name"
              type="text"
              required
              maxLength={100}
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="Ví dụ: Phòng 302, Chuyến đi Đà Lạt..."
              disabled={isSubmitting}
              className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3.5 py-2.5 text-sm text-[var(--sc-ink)] placeholder:text-[#a8a29e] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
              autoFocus
            />
          </div>

          <div>
            <label
              htmlFor="group-pin"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--sc-ink-subtle)]"
            >
              <Lock className="h-3.5 w-3.5 text-[var(--sc-ink-muted)]" />
              <span>Mã PIN bảo vệ (tùy chọn, 4 chữ số)</span>
            </label>
            <input
              id="group-pin"
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              value={newGroupPin}
              onChange={(e) =>
                setNewGroupPin(e.target.value.replace(/\D/g, '').slice(0, 4))
              }
              placeholder="Để trống nếu không đặt PIN"
              disabled={isSubmitting}
              className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3.5 py-2.5 text-sm tabular-nums tracking-[0.25em] text-[var(--sc-ink)] placeholder:tracking-normal placeholder:text-[#a8a29e] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <p className="mt-1.5 text-[11.5px] text-[var(--sc-ink-muted)]">
              Mã PIN được băm an toàn trên server trước khi lưu.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-[var(--sc-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--sc-danger)]"
            >
              {formError}
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCloseModal}
              disabled={isSubmitting}
              className="tactile-press flex-1 cursor-pointer rounded-xl bg-[var(--sc-muted-bg)] px-4 py-3 text-sm font-medium text-[var(--sc-ink-subtle)] hover:bg-[var(--sc-border)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="tactile-press flex-[1.5] cursor-pointer rounded-xl bg-[var(--sc-accent)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--sc-accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Đang tạo...' : 'Tạo nhóm'}
            </button>
          </div>
        </form>
      </BottomSheet>
    </main>
  )
}
