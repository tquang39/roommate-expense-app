'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState, useSyncExternalStore } from 'react'
import {
  ArrowRight,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { createGroup } from '@/app/actions/group'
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
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-md px-4 pb-16 pt-8">
        {/* Header */}
        <header className="mb-6">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
            <Users className="h-3.5 w-3.5" />
            <span>Chia tiền phòng trọ &amp; nhóm bạn</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Chia Tiền Phòng
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Tối ưu giao dịch chuyển khoản bằng Bitmask DP, tạo mã VietQR nhanh
            và không cần đăng ký tài khoản.
          </p>
        </header>

        {/* 1-Click Sandbox Card */}
        <section className="mb-8">
          <Link
            href="/demo"
            className="group relative block overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-md transition hover:shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>1-Click Sandbox</span>
                </div>
                <h2 className="text-lg font-semibold leading-snug">
                  Trải nghiệm Phòng Trọ Mẫu
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-emerald-50/90">
                  Xem so sánh Greedy vs. Bitmask DP trên kịch bản nợ chéo 5
                  người và quét thử VietQR mẫu. Dữ liệu cô lập trên trình duyệt.
                </p>
              </div>
              <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20 transition group-hover:translate-x-0.5 group-hover:bg-white/30">
                <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </Link>
        </section>

        {/* Recent Groups Section */}
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              Nhóm đã mở trên thiết bị này
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormError(null)
                setIsModalOpen(true)
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tạo nhóm mới</span>
            </button>
          </div>

          <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <p className="leading-relaxed">
              Mỗi nhóm có đường link bí mật (UUID) riêng và tùy chọn mã PIN 4
              số. Chỉ các nhóm bạn đã tạo hoặc mở trên thiết bị này mới hiển thị
              ở đây.
            </p>
          </div>

          {!isLoaded ? (
            <div className="space-y-3" aria-label="Đang tải danh sách nhóm">
              <div className="h-[74px] animate-pulse rounded-2xl border border-slate-200 bg-white" />
              <div className="h-[74px] animate-pulse rounded-2xl border border-slate-200 bg-white" />
            </div>
          ) : recentGroups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-slate-800">
                Chưa có nhóm nào trên thiết bị này
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Tạo nhóm mới hoặc mở đường link mời từ bạn cùng phòng để bắt đầu
                theo dõi chi tiêu.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {recentGroups.map((group) => (
                <li
                  key={group.id}
                  className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm transition hover:border-emerald-200 hover:shadow-md"
                >
                  <Link
                    href={`/groups/${group.id}`}
                    className="group flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl p-2"
                  >
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-slate-900 transition group-hover:text-emerald-700">
                        {group.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Bấm để xem sổ chi tiêu &amp; gợi ý trả nợ
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleRemoveRecentGroup(group.id)}
                    aria-label={`Xóa nhóm ${group.name} khỏi thiết bị`}
                    title="Xóa khỏi danh sách gần đây"
                    className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Create Group Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-group-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2
                  id="create-group-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  Tạo nhóm chi tiêu mới
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Nhóm sẽ được tạo với đường link bí mật riêng để gửi cho bạn
                  cùng phòng.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={isSubmitting}
                aria-label="Đóng hộp thoại"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label
                  htmlFor="group-name"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  Tên nhóm <span className="text-red-500">*</span>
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
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
                  autoFocus
                />
              </div>

              <div>
                <label
                  htmlFor="group-pin"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-700"
                >
                  <Lock className="h-3.5 w-3.5 text-slate-400" />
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
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tracking-[0.25em] text-slate-900 placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Mã PIN được băm an toàn bằng scrypt trên Server, không lưu
                  dạng văn bản thường.
                </p>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={isSubmitting}
                  className="cursor-pointer rounded-xl px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? 'Đang tạo...' : 'Tạo nhóm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
