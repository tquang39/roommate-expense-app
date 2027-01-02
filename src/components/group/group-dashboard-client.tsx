'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  Hash,
  Lock,
  Plus,
  QrCode,
  Receipt,
  Smartphone,
  UserPlus,
  Users,
  WifiOff,
  X,
} from 'lucide-react'
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import { useGSAP } from '@gsap/react'
import { addGroupMember } from '@/app/actions/group'
import { confirmSettlement } from '@/app/actions/expense'
import { useOfflineSnapshot } from '@/hooks/use-offline-snapshot'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { LinkPendingIcon } from '@/components/ui/link-pending-icon'
import { formatInviteCode } from '@/lib/group-invite'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { HybridSettlementResult } from '@/modules/settlement/calculator'
import type {
  DebtTransaction,
  ExpenseWithDetails,
  MemberBalance,
  RecentGroup,
  User,
} from '@/types'

export type { ExpenseWithDetails }

gsap.registerPlugin(Flip, useGSAP)

const VietQrModal = dynamic(
  () =>
    import('@/components/group/vietqr-modal').then((mod) => mod.VietQrModal),
  { ssr: false }
)

const ExpenseDetailModal = dynamic(
  () =>
    import('@/components/group/expense-detail-modal').then(
      (mod) => mod.ExpenseDetailModal
    ),
  { ssr: false }
)

export interface GroupDashboardData {
  group: { id: string; name: string; hasPin: boolean; inviteCode?: string }
  members: User[]
  balances: MemberBalance[]
  settlement: HybridSettlementResult
  expenses: ExpenseWithDetails[]
  confirmedSettlementCount: number
}

interface GroupDashboardClientProps {
  initialData: GroupDashboardData
}

type DashboardTab = 'payments' | 'members' | 'expenses'

const TABS: { id: DashboardTab; label: string }[] = [
  { id: 'payments', label: 'Cần thanh toán' },
  { id: 'members', label: 'Thành viên' },
  { id: 'expenses', label: 'Hóa đơn' },
]

const RECENT_GROUPS_KEY = 'roommate_recent_groups'
const RECENT_GROUPS_EVENT = 'roommate-recent-groups-updated'
const IOS_SAFARI_HINT_DISMISSED_KEY = 'roommate_ios_safari_hint_dismissed'
const IOS_SAFARI_HINT_EVENT = 'roommate-ios-safari-hint-updated'

// subscribes to in-tab dismissal events for the iOS Safari -> PWA hint
function subscribeIosSafariHint(onStoreChange: () => void) {
  window.addEventListener(IOS_SAFARI_HINT_EVENT, onStoreChange)
  return () => {
    window.removeEventListener(IOS_SAFARI_HINT_EVENT, onStoreChange)
  }
}

// returns true only on iOS browsers (non-standalone PWA) when the hint has not been dismissed
function getIosSafariHintSnapshot(): boolean {
  try {
    if (sessionStorage.getItem(IOS_SAFARI_HINT_DISMISSED_KEY) === '1') {
      return false
    }
  } catch {
    // ignore storage errors on restricted browsers
  }

  const isIos =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const isStandalone =
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone) ||
    window.matchMedia('(display-mode: standalone)').matches

  return isIos && !isStandalone
}

// returns false during ssr to avoid hydration mismatch
function getServerIosSafariHintSnapshot(): boolean {
  return false
}

const BANK_OPTIONS = [
  'MB',
  'VCB',
  'TCB',
  'BIDV',
  'ICB',
  'ACB',
  'TPB',
  'VPB',
  'STB',
  'VIB',
  'SHB',
  'OCB',
  'MSB',
  'HDB',
  'LPB',
  'CAKE',
  'TIMO',
] as const

export function GroupDashboardClient({
  initialData,
}: GroupDashboardClientProps) {
  const router = useRouter()
  const { data, isOnline, isUsingSnapshot, savedAt } = useOfflineSnapshot(
    initialData.group.id,
    initialData
  )

  const [activeTab, setActiveTab] = useState<DashboardTab>('payments')
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const showIosSafariHint = useSyncExternalStore(
    subscribeIosSafariHint,
    getIosSafariHintSnapshot,
    getServerIosSafariHintSnapshot
  )
  const [selectedQr, setSelectedQr] = useState<{
    tx: DebtTransaction
    key: string
  } | null>(null)
  const [selectedExpense, setSelectedExpense] =
    useState<ExpenseWithDetails | null>(null)
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false)
  const [memberName, setMemberName] = useState('')
  const [bankCode, setBankCode] = useState('')
  const [bankAccount, setBankAccount] = useState('')
  const [bankHolderName, setBankHolderName] = useState('')
  const [memberError, setMemberError] = useState<string | null>(null)
  const [isSubmittingMember, setIsSubmittingMember] = useState(false)
  const [settlingKey, setSettlingKey] = useState<string | null>(null)
  const [settlementError, setSettlementError] = useState<string | null>(null)

  const tabBarRef = useRef<HTMLDivElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const flipStateRef = useRef<Flip.FlipState | null>(null)

  // switches tabs smoothly using gsap flip for the active segmented pill
  const handleSelectTab = (nextTab: DashboardTab) => {
    if (nextTab === activeTab) return
    if (indicatorRef.current) {
      flipStateRef.current = Flip.getState(indicatorRef.current)
    }
    setActiveTab(nextTab)
  }

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      const flipState = flipStateRef.current

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (flipState) {
          Flip.from(flipState, {
            duration: 0.22,
            ease: 'power3.out',
            targets: indicatorRef.current,
          })
          flipStateRef.current = null
        }
        if (panelRef.current) {
          gsap.fromTo(
            panelRef.current,
            { y: 6, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.18, ease: 'power2.out' }
          )
        }
      })

      mm.add('(prefers-reduced-motion: reduce)', () => {
        flipStateRef.current = null
      })

      return () => mm.revert()
    },
    { scope: tabBarRef, dependencies: [activeTab] }
  )

  // confirms a debt repayment via server action and refreshes group balances
  const handleConfirmSettlement = async (tx: DebtTransaction, key: string) => {
    if (settlingKey) return
    setSettlementError(null)
    setSettlingKey(key)
    try {
      const result = await confirmSettlement({
        groupId: initialData.group.id,
        fromUserId: tx.from.id,
        toUserId: tx.to.id,
        amount: tx.amount,
      })
      if (!result.success) {
        setSettlementError(result.error)
        return
      }
      setSelectedQr(null)
      router.refresh()
    } catch {
      setSettlementError('Đã xảy ra lỗi kết nối. Vui lòng thử lại.')
    } finally {
      setSettlingKey(null)
    }
  }

  // records this group in device-local recent history when opened via shared url
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_GROUPS_KEY)
      const parsed: unknown = raw ? JSON.parse(raw) : []
      const existing = Array.isArray(parsed) ? (parsed as RecentGroup[]) : []
      const entry: RecentGroup = {
        id: initialData.group.id,
        name: initialData.group.name,
        visited_at: new Date().toISOString(),
      }
      const updated = [
        entry,
        ...existing.filter((item) => item.id !== initialData.group.id),
      ].slice(0, 20)
      localStorage.setItem(RECENT_GROUPS_KEY, JSON.stringify(updated))
      window.dispatchEvent(new Event(RECENT_GROUPS_EVENT))
    } catch {
      // ignore storage errors on restricted browsers
    }
  }, [initialData.group.id, initialData.group.name])

  // copies the current capability url to clipboard with zero-shift feedback
  const handleCopyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      // ignore clipboard failures on restricted contexts
    }
  }

  // copies the formatted 8-character invite code (XXXX-XXXX) to clipboard
  const handleCopyInviteCode = async () => {
    if (!initialData.group.inviteCode) return
    try {
      await navigator.clipboard.writeText(formatInviteCode(initialData.group.inviteCode))
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2000)
    } catch {
      // ignore clipboard failures on restricted contexts
    }
  }

  // dismisses the iOS Safari -> PWA hint for the current browser session
  const handleDismissIosHint = () => {
    try {
      sessionStorage.setItem(IOS_SAFARI_HINT_DISMISSED_KEY, '1')
      window.dispatchEvent(new Event(IOS_SAFARI_HINT_EVENT))
    } catch {
      // ignore storage errors on restricted browsers
    }
  }

  // resets member form fields and closes the modal unless a request is in flight
  const handleCloseAddMember = () => {
    if (isSubmittingMember) return
    setIsAddMemberOpen(false)
    setMemberError(null)
    setMemberName('')
    setBankCode('')
    setBankAccount('')
    setBankHolderName('')
  }

  // creates a new member via server action and refreshes the dashboard
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmittingMember) return
    setMemberError(null)
    setIsSubmittingMember(true)

    try {
      const result = await addGroupMember({
        groupId: initialData.group.id,
        name: memberName,
        bankCode,
        bankAccount,
        bankHolderName,
      })
      if (!result.success) {
        setMemberError(result.error)
        return
      }
      setMemberName('')
      setBankCode('')
      setBankAccount('')
      setBankHolderName('')
      setIsAddMemberOpen(false)
      router.refresh()
    } catch {
      setMemberError('Đã xảy ra lỗi kết nối. Vui lòng thử lại.')
    } finally {
      setIsSubmittingMember(false)
    }
  }

  if (!data) {
    return (
      <main className="mx-auto max-w-md px-5 py-16 text-center text-[var(--sc-ink-muted)]">
        Không thể tải dữ liệu nhóm.
      </main>
    )
  }

  const { group, members, balances, settlement, expenses } = data
  const totalSpent = expenses.reduce((sum, exp) => sum + exp.total_amount, 0)
  const activeTabIndex = TABS.findIndex((tab) => tab.id === activeTab)

  return (
    <main className="min-h-screen bg-[var(--sc-bg)] text-[var(--sc-ink)]">
      <div className="mx-auto max-w-md px-5 pb-32 pt-6">
        {/* Minimal top bar */}
        <header className="mb-6">
          <div className="mb-5 flex items-center justify-between gap-2">
            <Link
              href="/groups"
              aria-label="Quay về danh sách nhóm"
              className="tactile-press flex h-9 w-9 items-center justify-center rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)] text-[var(--sc-ink)] hover:border-[#d6d3d1]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <div className="flex items-center gap-2">
              {group.inviteCode && (
                <button
                  type="button"
                  onClick={handleCopyInviteCode}
                  aria-label={`Copy mã nhóm ${formatInviteCode(group.inviteCode)}`}
                  title="Bấm để copy mã nhóm 8 ký tự"
                  className="tactile-press inline-flex h-9 min-w-[114px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)] px-3 text-xs font-medium text-[var(--sc-ink)] hover:border-[#d6d3d1]"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--sc-accent)]" />
                      <span className="text-[var(--sc-accent)]">Đã copy</span>
                    </>
                  ) : (
                    <>
                      <Hash className="h-3.5 w-3.5 text-[var(--sc-accent)]" />
                      <span className="font-mono font-semibold tabular-nums tracking-tight">
                        {formatInviteCode(group.inviteCode)}
                      </span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="tactile-press inline-flex h-9 w-[106px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)] px-3 text-xs font-medium text-[var(--sc-ink)] hover:border-[#d6d3d1]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--sc-accent)]" />
                    <span className="text-[var(--sc-accent)]">Đã copy</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[var(--sc-ink-muted)]" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <h1 className="truncate text-2xl font-bold tracking-[-0.025em] text-[var(--sc-ink)]">
              {group.name}
            </h1>
            {group.hasPin && (
              <span
                title="Nhóm có khóa mã PIN"
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--sc-warn-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--sc-warn-ink)]"
              >
                <Lock className="h-3 w-3" />
                <span>PIN</span>
              </span>
            )}
          </div>

          <p className="mt-2.5 text-[34px] font-bold leading-none tracking-[-0.03em] text-[var(--sc-ink)] tabular-nums">
            {formatCurrency(totalSpent)}
          </p>
          <p className="mt-1.5 text-xs text-[var(--sc-ink-muted)]">
            Tổng chi nhóm ({members.length} thành viên)
          </p>
        </header>

        {/* iOS Safari -> Home Screen PWA bridge hint */}
        {showIosSafariHint && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-3.5 text-xs text-[var(--sc-ink-subtle)] shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--sc-accent-soft)] text-[var(--sc-accent)]">
              <Smartphone className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[var(--sc-ink)]">
                Đang mở bằng Safari
              </p>
              <p className="mt-0.5 leading-relaxed">
                Nếu đã thêm Sổ Chung vào màn hình chính, mở app → bấm{' '}
                <span className="font-semibold text-[var(--sc-ink)]">Vào nhóm</span>
                {group.inviteCode ? (
                  <>
                    {' '}và nhập mã{' '}
                    <span className="font-mono font-semibold text-[var(--sc-accent)]">
                      {formatInviteCode(group.inviteCode)}
                    </span>
                    .
                  </>
                ) : (
                  ' rồi dán link nhóm.'
                )}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {group.inviteCode && (
                  <button
                    type="button"
                    onClick={handleCopyInviteCode}
                    className="tactile-press inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--sc-accent-soft)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--sc-accent)] hover:bg-[#d1fae5]"
                  >
                    {copiedCode ? 'Đã copy mã' : 'Copy mã nhóm'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="tactile-press inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--sc-muted-bg)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--sc-ink-subtle)] hover:bg-[var(--sc-border)]"
                >
                  {copiedLink ? 'Đã copy link' : 'Copy link'}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissIosHint}
              aria-label="Đóng hướng dẫn mở trong ứng dụng"
              className="tactile-press flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#a8a29e] hover:bg-[var(--sc-muted-bg)] hover:text-[var(--sc-ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Offline Banner */}
        {(!isOnline || isUsingSnapshot) && (
          <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-[var(--sc-warn-border)] bg-[var(--sc-warn-bg)] px-3.5 py-2.5 text-xs text-[var(--sc-warn-ink)]">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Đang xem bản lưu ngoại tuyến</p>
              {savedAt && (
                <p className="mt-0.5 text-[11px] opacity-80">
                  Cập nhật lần cuối:{' '}
                  {new Date(savedAt).toLocaleString('vi-VN')}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Segmented Tab Control with GSAP Flip pill */}
        <div
          ref={tabBarRef}
          className="relative mb-5 grid grid-cols-3 rounded-[14px] bg-[var(--sc-muted-bg)] p-1"
          role="tablist"
          aria-label="Nội dung nhóm"
        >
          <span
            ref={indicatorRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1 rounded-[10px] bg-[var(--sc-surface)] shadow-[0_2px_6px_rgba(28,25,23,0.08)]"
            style={{
              width: 'calc((100% - 8px) / 3)',
              left: `calc(4px + ${activeTabIndex} * ((100% - 8px) / 3))`,
            }}
          />
          {TABS.map((tab) => {
            const isActive = tab.id === activeTab
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab.id)}
                className={`relative z-10 cursor-pointer rounded-[10px] px-2 py-2 text-[12.5px] transition-colors duration-150 ${
                  isActive
                    ? 'font-semibold text-[var(--sc-ink)]'
                    : 'font-medium text-[var(--sc-ink-muted)] hover:text-[var(--sc-ink)]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Active Tab Panel */}
        <div ref={panelRef} role="tabpanel">
          {activeTab === 'payments' && (
            <section>
              {settlement.transactions.length === 0 ? (
                <div className="rounded-2xl border border-[#a7f3d0] bg-[var(--sc-accent-soft)] px-5 py-8 text-center">
                  <p className="text-sm font-semibold text-[#065f46]">
                    Cả nhóm đã sòng phẳng
                  </p>
                  <p className="mt-1 text-xs text-[#047857]">
                    Hiện không có khoản nào cần thanh toán.
                  </p>
                </div>
              ) : (
                <>
                  <ul className="divide-y divide-[var(--sc-border)] overflow-hidden rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)]">
                    {settlement.transactions.map((tx, idx) => {
                      const txKey = `${tx.from.id}-${tx.to.id}-${idx}`
                      return (
                        <li
                          key={txKey}
                          className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-[#faf9f7]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[14px] text-[var(--sc-ink-subtle)]">
                              <span>{tx.from.name}</span>
                              <span className="mx-1.5 text-[#a8a29e]">→</span>
                              <span className="font-semibold text-[var(--sc-ink)]">
                                {tx.to.name}
                              </span>
                            </p>
                            <p className="mt-0.5 text-[17px] font-bold text-[var(--sc-ink)] tabular-nums">
                              {formatCurrency(tx.amount)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSettlementError(null)
                              setSelectedQr({ tx, key: txKey })
                            }}
                            className="tactile-press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--sc-accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--sc-accent)] hover:bg-[#d1fae5]"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            <span>VietQR</span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="mt-3 text-center text-xs text-[var(--sc-ink-muted)]">
                    Chạm VietQR để quét mã hoặc trượt xác nhận đã nhận
                  </p>
                </>
              )}
            </section>
          )}

          {activeTab === 'members' && (
            <section>
              {balances.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d6d3d1] bg-[var(--sc-surface)] px-5 py-8 text-center">
                  <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--sc-muted-bg)] text-[var(--sc-ink-muted)]">
                    <Users className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-semibold text-[var(--sc-ink)]">
                    Chưa có thành viên nào
                  </p>
                  <p className="mt-1 text-xs text-[var(--sc-ink-muted)]">
                    Thêm ít nhất 2 thành viên để bắt đầu ghi hóa đơn chia tiền.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--sc-border)] overflow-hidden rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)]">
                  {balances.map(({ user, balance }) => {
                    const isCreditor = balance > 0
                    const isDebtor = balance < 0
                    return (
                      <li
                        key={user.id}
                        className="flex items-center justify-between gap-3 px-4 py-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[14.5px] font-semibold text-[var(--sc-ink)]">
                            {user.name}
                          </p>
                          <p className="mt-0.5 truncate text-[12px] text-[var(--sc-ink-muted)] tabular-nums">
                            {user.bank_code && user.bank_account
                              ? `${user.bank_code} · ${user.bank_account}`
                              : 'Chưa gắn STK VietQR'}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p
                            className={`text-[15px] font-bold tabular-nums ${
                              isCreditor
                                ? 'text-[var(--sc-accent)]'
                                : isDebtor
                                  ? 'text-[var(--sc-danger)]'
                                  : 'text-[var(--sc-ink-muted)]'
                            }`}
                          >
                            {isCreditor ? '+' : ''}
                            {formatCurrency(balance)}
                          </p>
                          <p className="text-[11px] text-[var(--sc-ink-muted)]">
                            {isCreditor
                              ? 'Được nhận'
                              : isDebtor
                                ? 'Cần trả'
                                : 'Đã cân bằng'}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}

              <button
                type="button"
                onClick={() => {
                  setMemberError(null)
                  setIsAddMemberOpen(true)
                }}
                className="tactile-press mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] px-4 py-3 text-xs font-semibold text-[var(--sc-ink)] hover:border-[#d6d3d1]"
              >
                <UserPlus className="h-3.5 w-3.5 text-[var(--sc-accent)]" />
                <span>Thêm thành viên</span>
              </button>
            </section>
          )}

          {activeTab === 'expenses' && (
            <section>
              {expenses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d6d3d1] bg-[var(--sc-surface)] px-5 py-10 text-center">
                  <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--sc-muted-bg)] text-[var(--sc-ink-muted)]">
                    <Receipt className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-semibold text-[var(--sc-ink)]">
                    Chưa có khoản chi nào
                  </p>
                  <p className="mt-1 text-xs text-[var(--sc-ink-muted)]">
                    Ghi hóa đơn đầu tiên để tự tính số dư và khoản cần thanh
                    toán.
                  </p>
                </div>
              ) : (
                <>
                  <ul className="divide-y divide-[var(--sc-border)] overflow-hidden rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)]">
                    {expenses.map((expense) => (
                      <li key={expense.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedExpense(expense)}
                          className="tactile-press group flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-[#faf9f7]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[14.5px] font-semibold text-[var(--sc-ink)]">
                              {expense.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--sc-ink-muted)]">
                              {expense.payer_name} trả,{' '}
                              {formatDate(expense.expense_date)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <div className="text-right">
                              <p className="text-[15px] font-bold text-[var(--sc-ink)] tabular-nums">
                                {formatCurrency(expense.total_amount)}
                              </p>
                              <p className="text-[11px] text-[var(--sc-ink-muted)]">
                                {expense.item_count} mục
                              </p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-[#a8a29e] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--sc-accent)]" />
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-center text-xs text-[var(--sc-ink-muted)]">
                    Chạm vào hóa đơn để xem chi tiết từng mục
                  </p>
                </>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Restrained liquid-glass floating bottom dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-5">
        <div className="liquid-glass-surface pointer-events-auto w-full max-w-[390px] rounded-full p-2">
          <Link
            href={`/groups/${group.id}/expenses/new`}
            className="tactile-press flex w-full items-center justify-center gap-2 rounded-full bg-[var(--sc-accent)] px-5 py-3 text-[14.5px] font-semibold text-white hover:bg-[var(--sc-accent-hover)]"
          >
            <LinkPendingIcon
              fallback={<Plus className="h-4 w-4" />}
              spinnerClassName="h-4 w-4"
            />
            <span>Thêm khoản chi</span>
          </Link>
        </div>
      </div>

      {/* Add member bottom sheet */}
      <BottomSheet
        isOpen={isAddMemberOpen}
        onClose={handleCloseAddMember}
        disabled={isSubmittingMember}
        title="Thêm thành viên"
        subtitle="Thông tin ngân hàng tùy chọn để tạo mã VietQR."
      >
        <form onSubmit={handleAddMember} className="space-y-3.5">
          <div>
            <label
              htmlFor="member-name"
              className="mb-1 block text-xs font-medium text-[var(--sc-ink-subtle)]"
            >
              Tên hiển thị <span className="text-[var(--sc-danger)]">*</span>
            </label>
            <input
              id="member-name"
              type="text"
              required
              maxLength={100}
              autoFocus
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="Ví dụ: Minh, Lan, Hoàng..."
              disabled={isSubmittingMember}
              className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3.5 py-2.5 text-sm text-[var(--sc-ink)] placeholder:text-[#a8a29e] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="bank-code"
              className="mb-1 block text-xs font-medium text-[var(--sc-ink-subtle)]"
            >
              Ngân hàng (tùy chọn)
            </label>
            <select
              id="bank-code"
              value={bankCode}
              onChange={(e) => setBankCode(e.target.value)}
              disabled={isSubmittingMember}
              className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3.5 py-2.5 text-sm text-[var(--sc-ink)] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
            >
              <option value="">-- Không chọn --</option>
              {BANK_OPTIONS.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="bank-account"
              className="mb-1 block text-xs font-medium text-[var(--sc-ink-subtle)]"
            >
              Số tài khoản (tùy chọn)
            </label>
            <input
              id="bank-account"
              type="text"
              maxLength={50}
              value={bankAccount}
              onChange={(e) => setBankAccount(e.target.value)}
              placeholder="Nhập STK để nhận VietQR"
              disabled={isSubmittingMember}
              className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3.5 py-2.5 text-sm tabular-nums text-[var(--sc-ink)] placeholder:text-[#a8a29e] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="bank-holder-name"
              className="mb-1 block text-xs font-medium text-[var(--sc-ink-subtle)]"
            >
              Tên chủ tài khoản (tùy chọn)
            </label>
            <input
              id="bank-holder-name"
              type="text"
              maxLength={100}
              value={bankHolderName}
              onChange={(e) => setBankHolderName(e.target.value)}
              placeholder="Ví dụ: NGUYEN VAN MINH"
              disabled={isSubmittingMember}
              className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3.5 py-2.5 text-sm uppercase text-[var(--sc-ink)] placeholder:normal-case placeholder:text-[#a8a29e] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>

          {memberError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-[var(--sc-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--sc-danger)]"
            >
              {memberError}
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCloseAddMember}
              disabled={isSubmittingMember}
              className="tactile-press flex-1 cursor-pointer rounded-xl bg-[var(--sc-muted-bg)] px-4 py-3 text-sm font-medium text-[var(--sc-ink-subtle)] hover:bg-[var(--sc-border)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmittingMember}
              className="tactile-press flex-[1.5] cursor-pointer rounded-xl bg-[var(--sc-accent)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--sc-accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmittingMember ? 'Đang lưu...' : 'Thêm vào nhóm'}
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* VietQR + Slide-to-Confirm bottom sheet (lazy-loaded on first open) */}
      {selectedQr && (
        <VietQrModal
          transaction={selectedQr.tx}
          groupName={group.name}
          isConfirming={settlingKey === selectedQr.key}
          confirmError={settlementError}
          onConfirmPaid={() =>
            handleConfirmSettlement(selectedQr.tx, selectedQr.key)
          }
          onClose={() => {
            if (settlingKey) return
            setSettlementError(null)
            setSelectedQr(null)
          }}
        />
      )}

      {/* Expense detail bottom sheet (lazy-loaded on first open) */}
      {selectedExpense && (
        <ExpenseDetailModal
          expense={selectedExpense}
          onClose={() => setSelectedExpense(null)}
        />
      )}
    </main>
  )
}
