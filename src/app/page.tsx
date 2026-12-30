'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState, useSyncExternalStore } from 'react'
import { ArrowRight, ChevronRight, Lock, Plus, Trash2, Users } from 'lucide-react'
import { createGroup } from '@/app/actions/group'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { LinkPendingIcon } from '@/components/ui/link-pending-icon'
import type { RecentGroup } from '@/types'

const RECENT_GROUPS_KEY = 'roommate_recent_groups'
const RECENT_GROUPS_EVENT = 'roommate-recent-groups-updated'

// subscribes to cross-tab and in-tab localStorage updates for recent groups
function subscribeRecentGroups(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange)
  window.addEventListener(RECENT_GROUPS_EVENT, onStoreChange)
  return () => {
    window.removeEventListener('storage', onStoreChange)
    window.removeEventListener(RECENT_GROUPS_EVENT, onStoreChange)
  }
}

// reads the raw recent groups json string from browser localStorage
function getRecentGroupsSnapshot(): string {
  try {
    return localStorage.getItem(RECENT_GROUPS_KEY) ?? '[]'
  } catch {
    return '[]'
  }
}

// returns null during ssr so client hydration waits before reading localStorage
function getServerRecentGroupsSnapshot(): null {
  return null
}

export default function HomePage() {
  const router = useRouter()

  const rawRecentGroups = useSyncExternalStore(
    subscribeRecentGroups,
    getRecentGroupsSnapshot,
    getServerRecentGroupsSnapshot
  )
  const isLoaded = rawRecentGroups !== null

  const recentGroups = useMemo<RecentGroup[]>(() => {
    if (!rawRecentGroups) return []
    try {
      const parsed: unknown = JSON.parse(rawRecentGroups)
      return Array.isArray(parsed) ? (parsed as RecentGroup[]) : []
    } catch {
      return []
    }
  }, [rawRecentGroups])

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const [newGroupPin, setNewGroupPin] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // prepends a group to the device-local recent list (deduplicated, max 20 entries)
  const saveRecentGroup = (group: { id: string; name: string }) => {
    const newEntry: RecentGroup = {
      id: group.id,
      name: group.name,
      visited_at: new Date().toISOString(),
    }
    const updated = [newEntry, ...recentGroups.filter((g) => g.id !== group.id)].slice(0, 20)
    try {
      localStorage.setItem(RECENT_GROUPS_KEY, JSON.stringify(updated))
      window.dispatchEvent(new Event(RECENT_GROUPS_EVENT))
    } catch {
      // Ignore storage errors (e.g., quota exceeded, private mode)
    }
  }

  // removes a group from this device's recent history without affecting database records
  const handleRemoveRecentGroup = (groupId: string) => {
    const updated = recentGroups.filter((g) => g.id !== groupId)
    try {
      localStorage.setItem(RECENT_GROUPS_KEY, JSON.stringify(updated))
      window.dispatchEvent(new Event(RECENT_GROUPS_EVENT))
    } catch {
      // Ignore storage errors (e.g., quota exceeded, private mode)
    }
  }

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

  return (
    <main className="min-h-screen bg-[var(--sc-bg)] text-[var(--sc-ink)]">
      <div className="mx-auto max-w-md px-5 pb-32 pt-12">
        {/* Minimal header without eyebrow pill */}
        <header className="mb-8">
          <h1 className="text-[32px] font-bold leading-tight tracking-[-0.03em] text-[var(--sc-ink)]">
            Sổ Chung
          </h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--sc-ink-muted)]">
            Cùng chia sẻ, cùng thoải mái.
          </p>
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
                Bấm nút Tạo nhóm bên dưới hoặc mở link mời từ bạn cùng phòng.
              </p>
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
                    onClick={() => handleRemoveRecentGroup(group.id)}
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

      {/* Restrained liquid-glass floating pill CTA */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-5">
        <button
          type="button"
          onClick={() => {
            setFormError(null)
            setIsModalOpen(true)
          }}
          className="liquid-glass-surface tactile-press pointer-events-auto inline-flex cursor-pointer items-center gap-3 rounded-full py-2.5 pl-2.5 pr-6 text-[15px] font-semibold text-[var(--sc-ink)]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--sc-accent)] text-white">
            <Plus className="h-4 w-4" />
          </span>
          <span>Tạo nhóm</span>
        </button>
      </div>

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
