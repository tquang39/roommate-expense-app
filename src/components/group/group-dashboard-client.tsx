'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Lock,
  Plus,
  QrCode,
  Receipt,
  Sparkles,
  UserPlus,
  Users,
  WifiOff,
  X,
} from 'lucide-react'
import { addGroupMember } from '@/app/actions/group'
import { confirmSettlement } from '@/app/actions/expense'
import { useOfflineSnapshot } from '@/hooks/use-offline-snapshot'
import { VietQrModal } from '@/components/group/vietqr-modal'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { HybridSettlementResult } from '@/modules/settlement/calculator'
import type { DebtTransaction, MemberBalance, RecentGroup, User } from '@/types'

export interface ExpenseWithDetails {
  id: string
  title: string
  total_amount: number
  expense_date: string
  paid_by: string
  payer_name: string
  item_count: number
}

export interface GroupDashboardData {
  group: { id: string; name: string; hasPin: boolean }
  members: User[]
  balances: MemberBalance[]
  settlement: HybridSettlementResult
  expenses: ExpenseWithDetails[]
  confirmedSettlementCount: number
}

interface GroupDashboardClientProps {
  initialData: GroupDashboardData
}

const RECENT_GROUPS_KEY = 'roommate_recent_groups'
const RECENT_GROUPS_EVENT = 'roommate-recent-groups-updated'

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

  const [copiedLink, setCopiedLink] = useState(false)
  const [selectedQr, setSelectedQr] = useState<DebtTransaction | null>(null)
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false)
  const [memberName, setMemberName] = useState('')
  const [bankCode, setBankCode] = useState('')
  const [bankAccount, setBankAccount] = useState('')
  const [bankHolderName, setBankHolderName] = useState('')
  const [memberError, setMemberError] = useState<string | null>(null)
  const [isSubmittingMember, setIsSubmittingMember] = useState(false)
  const [settlingKey, setSettlingKey] = useState<string | null>(null)
  const [settlementError, setSettlementError] = useState<string | null>(null)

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

  // copies the current capability url to clipboard with temporary confirmation feedback
  const handleCopyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      // ignore clipboard failures on restricted contexts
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
      // reset form fields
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
      <main className="mx-auto max-w-md px-4 py-16 text-center text-slate-600">
        Không thể tải dữ liệu nhóm.
      </main>
    )
  }

  const { group, members, balances, settlement, expenses } = data
  const totalSpent = expenses.reduce((sum, exp) => sum + exp.total_amount, 0)

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-md px-4 pb-20 pt-6">
        {/* Top bar */}
        <header className="mb-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Trang chủ</span>
            </Link>
            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-emerald-300 hover:text-emerald-700"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Đã copy link!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy link mời</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-2xl font-bold tracking-tight text-slate-900">
                  {group.name}
                </h1>
                {group.hasPin && (
                  <span
                    title="Nhóm có khóa mã PIN"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800"
                  >
                    <Lock className="h-3 w-3" />
                    <span>PIN</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {members.length} thành viên · Tổng chi{' '}
                <span className="font-semibold text-slate-700">
                  {formatCurrency(totalSpent)}
                </span>
              </p>
            </div>
          </div>

          <div className="mt-4">
            <Link
              href={`/groups/${group.id}/expenses/new`}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm khoản chi mới</span>
            </Link>
          </div>
        </header>

        {/* Offline Banner */}
        {(!isOnline || isUsingSnapshot) && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-medium">
                Đang hiển thị bản chụp ngoại tuyến (offline)
              </p>
              {savedAt && (
                <p className="mt-0.5 text-[11px] text-amber-700">
                  Cập nhật lần cuối:{' '}
                  {new Date(savedAt).toLocaleString('vi-VN')}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Simplified Settlements Section */}
        <section className="mb-6">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              Gợi ý trả nợ tối ưu
            </h2>
          </div>

          {settlement.transactions.length > 0 && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>
                {settlement.algorithm === 'optimal' &&
                settlement.savedTransactions > 0
                  ? `Bitmask DP: rút gọn còn ${settlement.transactions.length} lệnh (tiết kiệm hơn Greedy ${settlement.savedTransactions} giao dịch)`
                  : settlement.algorithm === 'optimal'
                    ? `Bitmask DP tối ưu: ${settlement.transactions.length} lệnh chuyển khoản`
                    : `Greedy fallback: ${settlement.transactions.length} lệnh chuyển khoản`}
              </span>
            </div>
          )}

          {settlementError && (
            <div
              role="alert"
              className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {settlementError}
            </div>
          )}

          {settlement.transactions.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-6 text-center">
              <p className="text-sm font-semibold text-emerald-900">
                Cả nhóm đã sòng phẳng!
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                Hiện không có khoản nợ nào cần chuyển khoản.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {settlement.transactions.map((tx, idx) => {
                const txKey = `${tx.from.id}-${tx.to.id}-${idx}`
                const isThisSettling = settlingKey === txKey
                return (
                  <li
                    key={txKey}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-slate-900">
                        <span className="truncate">{tx.from.name}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate text-emerald-700">
                          {tx.to.name}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm font-bold text-slate-900">
                        {formatCurrency(tx.amount)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedQr(tx)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>VietQR</span>
                      </button>
                      <button
                        type="button"
                        disabled={settlingKey !== null}
                        title="Xác nhận đã nhận đủ tiền để trừ công nợ"
                        onClick={() => handleConfirmSettlement(tx, txKey)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isThisSettling ? 'Đang lưu...' : 'Đã nhận'}</span>
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Member Balances Section */}
        <section className="mb-6">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-base font-semibold text-slate-900">
              <Users className="h-4 w-4 text-slate-500" />
              <span>Số dư thành viên</span>
            </h2>
            <button
              type="button"
              onClick={() => {
                setMemberError(null)
                setIsAddMemberOpen(true)
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Thêm thành viên</span>
            </button>
          </div>

          {balances.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center">
              <p className="text-sm font-medium text-slate-700">
                Chưa có thành viên nào
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Thêm ít nhất 2 thành viên để bắt đầu ghi hóa đơn chia tiền.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-xs">
              {balances.map(({ user, balance }) => {
                const isCreditor = balance > 0
                const isDebtor = balance < 0
                return (
                  <li
                    key={user.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {user.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {user.bank_code && user.bank_account
                          ? `${user.bank_code} · ${user.bank_account}`
                          : 'Chưa gắn STK VietQR'}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`text-sm font-bold ${
                          isCreditor
                            ? 'text-emerald-700'
                            : isDebtor
                              ? 'text-rose-600'
                              : 'text-slate-500'
                        }`}
                      >
                        {isCreditor ? '+' : ''}
                        {formatCurrency(balance)}
                      </p>
                      <p className="text-[11px] text-slate-500">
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
        </section>

        {/* Recent Expenses Section */}
        <section>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-base font-semibold text-slate-900">
              <Receipt className="h-4 w-4 text-slate-500" />
              <span>Hóa đơn gần đây</span>
            </h2>
          </div>

          {expenses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                Chưa có khoản chi nào
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Ghi hóa đơn đầu tiên để hệ thống tự tính số dư và tối ưu trả nợ.
              </p>
              <Link
                href={`/groups/${group.id}/expenses/new`}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tạo khoản chi đầu tiên</span>
              </Link>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {expenses.map((expense) => (
                <li
                  key={expense.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {expense.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {expense.payer_name} trả · {formatDate(expense.expense_date)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-slate-900">
                      {formatCurrency(expense.total_amount)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {expense.item_count} mục
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Add Member Modal */}
      {isAddMemberOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-member-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2
                  id="add-member-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  Thêm thành viên
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Thông tin ngân hàng là tùy chọn, dùng để tạo mã VietQR khi
                  thanh toán.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseAddMember}
                disabled={isSubmittingMember}
                aria-label="Đóng hộp thoại"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-3.5">
              <div>
                <label
                  htmlFor="member-name"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Tên hiển thị <span className="text-red-500">*</span>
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
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="bank-code"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Ngân hàng (tùy chọn)
                </label>
                <select
                  id="bank-code"
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                  disabled={isSubmittingMember}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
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
                  className="mb-1 block text-xs font-medium text-slate-700"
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
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="bank-holder-name"
                  className="mb-1 block text-xs font-medium text-slate-700"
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
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
                />
              </div>

              {memberError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {memberError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCloseAddMember}
                  disabled={isSubmittingMember}
                  className="cursor-pointer rounded-xl px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingMember}
                  className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmittingMember ? 'Đang lưu...' : 'Thêm vào nhóm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VietQR Modal */}
      <VietQrModal
        transaction={selectedQr}
        groupName={group.name}
        onClose={() => setSelectedQr(null)}
      />
    </main>
  )
}
