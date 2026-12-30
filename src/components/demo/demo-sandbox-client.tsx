'use client'

import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, Plus, QrCode, RotateCcw } from 'lucide-react'
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import { useGSAP } from '@gsap/react'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { VietQrModal } from '@/components/group/vietqr-modal'
import {
  calculateMemberBalances,
  calculateSplitAmount,
  simplifyDebts,
  solveDebtsHybrid,
  type ExpenseCalculationInput,
  type SettlementCalculationInput,
} from '@/modules/settlement/calculator'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { DebtTransaction, User } from '@/types'

gsap.registerPlugin(Flip, useGSAP)

interface DemoExpense extends ExpenseCalculationInput {
  id: string
  title: string
  total_amount: number
  expense_date: string
}

type DemoTab = 'payments' | 'members' | 'expenses'

const DEMO_TABS: { id: DemoTab; label: string }[] = [
  { id: 'payments', label: 'Cần thanh toán' },
  { id: 'members', label: 'Thành viên' },
  { id: 'expenses', label: 'Hóa đơn' },
]

const DEMO_GROUP_NAME = 'Phòng 302 (Mẫu)'

const DEMO_MEMBERS: User[] = [
  {
    id: 'demo-an',
    name: 'An',
    bank_code: 'TCB',
    bank_account: '190368680001',
    bank_holder_name: 'NGUYEN VAN AN',
    created_at: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'demo-binh',
    name: 'Bình',
    bank_code: 'ACB',
    bank_account: '123456780002',
    bank_holder_name: 'TRAN VAN BINH',
    created_at: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'demo-chi',
    name: 'Chi',
    bank_code: null,
    bank_account: null,
    bank_holder_name: null,
    created_at: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'demo-dung',
    name: 'Dũng',
    bank_code: 'MB',
    bank_account: '098765432100',
    bank_holder_name: 'LE MINH DUNG',
    created_at: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'demo-hung',
    name: 'Hùng',
    bank_code: 'VCB',
    bank_account: '0011004567890',
    bank_holder_name: 'PHAM QUOC HUNG',
    created_at: '2026-12-25T00:00:00.000Z',
  },
]

// seeded bills produce exact counterexample balances: [-50k, -40k, -40k, +80k, +50k]
const INITIAL_DEMO_EXPENSES: DemoExpense[] = [
  {
    id: 'demo-exp-1',
    title: 'Tiền điện và nước tháng 12',
    paid_by: 'demo-dung',
    total_amount: 200000,
    expense_date: '2026-12-26',
    splits: [
      { user_id: 'demo-an', amount_owed: 40000 },
      { user_id: 'demo-binh', amount_owed: 40000 },
      { user_id: 'demo-chi', amount_owed: 40000 },
      { user_id: 'demo-dung', amount_owed: 40000 },
      { user_id: 'demo-hung', amount_owed: 40000 },
    ],
  },
  {
    id: 'demo-exp-2',
    title: 'Ăn trưa bún chả',
    paid_by: 'demo-hung',
    total_amount: 120000,
    expense_date: '2026-12-27',
    splits: [
      { user_id: 'demo-dung', amount_owed: 60000 },
      { user_id: 'demo-hung', amount_owed: 60000 },
    ],
  },
  {
    id: 'demo-exp-3',
    title: 'Mua nước uống và cà phê',
    paid_by: 'demo-hung',
    total_amount: 40000,
    expense_date: '2026-12-28',
    splits: [
      { user_id: 'demo-an', amount_owed: 10000 },
      { user_id: 'demo-dung', amount_owed: 20000 },
      { user_id: 'demo-hung', amount_owed: 10000 },
    ],
  },
]

const ALL_DEMO_MEMBER_IDS = DEMO_MEMBERS.map((member) => member.id)
const MEMBER_NAME_BY_ID = new Map(
  DEMO_MEMBERS.map((member) => [member.id, member.name])
)

export function DemoSandboxClient() {
  const [activeTab, setActiveTab] = useState<DemoTab>('payments')
  const [expenses, setExpenses] = useState<DemoExpense[]>(INITIAL_DEMO_EXPENSES)
  const [settlements, setSettlements] = useState<SettlementCalculationInput[]>(
    []
  )
  const [selectedQr, setSelectedQr] = useState<DebtTransaction | null>(null)
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [paidBy, setPaidBy] = useState(DEMO_MEMBERS[0].id)
  const [amount, setAmount] = useState('')
  const [participantIds, setParticipantIds] =
    useState<string[]>(ALL_DEMO_MEMBER_IDS)
  const [formError, setFormError] = useState<string | null>(null)

  const tabBarRef = useRef<HTMLDivElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const flipStateRef = useRef<Flip.FlipState | null>(null)

  const balances = useMemo(
    () => calculateMemberBalances(DEMO_MEMBERS, expenses, settlements),
    [expenses, settlements]
  )
  const greedyTransactions = useMemo(() => simplifyDebts(balances), [balances])
  const hybrid = useMemo(() => solveDebtsHybrid(balances), [balances])
  const totalSpent = useMemo(
    () => expenses.reduce((sum, exp) => sum + exp.total_amount, 0),
    [expenses]
  )

  const parsedAmount = Number(amount)
  const hasValidPreview =
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0 &&
    participantIds.length > 0
  const previewShare = hasValidPreview
    ? calculateSplitAmount(parsedAmount, participantIds.length)
    : 0

  // switches tabs smoothly using gsap flip for the active segmented pill
  const handleSelectTab = (nextTab: DemoTab) => {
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

  // restores initial counterexample dataset and clears temporary repayments
  const handleResetDemo = () => {
    setExpenses(INITIAL_DEMO_EXPENSES)
    setSettlements([])
    setSelectedQr(null)
    setFormError(null)
  }

  // appends an in-memory confirmed settlement without touching any database
  const handleMarkPaid = (tx: DebtTransaction) => {
    setSettlements((prev) => [
      ...prev,
      {
        from_user: tx.from.id,
        to_user: tx.to.id,
        amount: tx.amount,
        is_paid: true,
      },
    ])
    setSelectedQr(null)
  }

  // toggles a roommate inside the sample expense split form
  const handleToggleParticipant = (userId: string) => {
    setParticipantIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    )
  }

  // closes the sample expense modal and clears draft inputs
  const handleCloseModal = () => {
    setIsAddOpen(false)
    setFormError(null)
    setTitle('')
    setAmount('')
    setPaidBy(DEMO_MEMBERS[0].id)
    setParticipantIds(ALL_DEMO_MEMBER_IDS)
  }

  // records a new in-memory expense using the shared 1,000 vnd ceiling rule
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setFormError('Vui lòng nhập tên khoản chi.')
      return
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Số tiền phải lớn hơn 0.')
      return
    }
    if (participantIds.length === 0) {
      setFormError('Vui lòng chọn ít nhất 1 người chia.')
      return
    }

    const share = calculateSplitAmount(parsedAmount, participantIds.length)
    const newExpense: DemoExpense = {
      id: `demo-exp-${Date.now()}`,
      title: trimmedTitle,
      paid_by: paidBy,
      total_amount: Math.round(parsedAmount),
      expense_date: new Date().toISOString().slice(0, 10),
      splits: participantIds.map((userId) => ({
        user_id: userId,
        amount_owed: share,
      })),
    }

    setExpenses((prev) => [newExpense, ...prev])
    handleCloseModal()
  }

  const activeTabIndex = DEMO_TABS.findIndex((tab) => tab.id === activeTab)

  return (
    <main className="min-h-screen bg-[var(--sc-bg)] text-[var(--sc-ink)]">
      <div className="mx-auto max-w-md px-5 pb-32 pt-6">
        {/* Header */}
        <header className="mb-6">
          <div className="mb-5 flex items-center justify-between gap-2">
            <Link
              href="/groups"
              aria-label="Quay về danh sách nhóm"
              className="tactile-press flex h-9 w-9 items-center justify-center rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)] text-[var(--sc-ink)] hover:border-[#d6d3d1]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleResetDemo}
              className="tactile-press inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)] px-3.5 text-xs font-medium text-[var(--sc-ink)] hover:border-[#d6d3d1]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[var(--sc-ink-muted)]" />
              <span>Khôi phục mẫu</span>
            </button>
          </div>

          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[var(--sc-ink)]">
            {DEMO_GROUP_NAME}
          </h1>
          <p className="mt-2.5 text-[34px] font-bold leading-none tracking-[-0.03em] text-[var(--sc-ink)] tabular-nums">
            {formatCurrency(totalSpent)}
          </p>
          <p className="mt-1.5 text-xs text-[var(--sc-ink-muted)]">
            Tổng chi nhóm ({DEMO_MEMBERS.length} thành viên)
          </p>
        </header>

        {/* Segmented Tab Control */}
        <div
          ref={tabBarRef}
          className="relative mb-5 grid grid-cols-3 rounded-[14px] bg-[var(--sc-muted-bg)] p-1"
          role="tablist"
          aria-label="Nội dung nhóm mẫu"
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
          {DEMO_TABS.map((tab) => {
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
            <section className="space-y-4">
              {hybrid.transactions.length === 0 ? (
                <div className="rounded-2xl border border-[#a7f3d0] bg-[var(--sc-accent-soft)] px-5 py-8 text-center">
                  <p className="text-sm font-semibold text-[#065f46]">
                    Cả nhóm đã sòng phẳng
                  </p>
                  <p className="mt-1 text-xs text-[#047857]">
                    Bấm Khôi phục mẫu để thử lại kịch bản 5 người.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--sc-border)] overflow-hidden rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)]">
                  {hybrid.transactions.map((tx, idx) => (
                    <li
                      key={`${tx.from.id}-${tx.to.id}-${idx}`}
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
                        onClick={() => setSelectedQr(tx)}
                        className="tactile-press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--sc-accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--sc-accent)] hover:bg-[#d1fae5]"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>VietQR</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {/* Quiet transfer count comparison */}
              <div className="rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-4">
                <h2 className="mb-2.5 text-xs font-semibold text-[var(--sc-ink-muted)]">
                  So sánh số lệnh chuyển khoản
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[var(--sc-bg)] p-3">
                    <p className="text-[11px] text-[var(--sc-ink-muted)]">
                      Cách chia thông thường
                    </p>
                    <p className="mt-1 text-lg font-bold text-[var(--sc-ink-subtle)] tabular-nums">
                      {greedyTransactions.length} lệnh
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--sc-accent-soft)] p-3">
                    <p className="text-[11px] text-[#047857]">Rút gọn tối ưu</p>
                    <p className="mt-1 text-lg font-bold text-[var(--sc-accent)] tabular-nums">
                      {hybrid.transactions.length} lệnh
                    </p>
                  </div>
                </div>
                {hybrid.savedTransactions > 0 && (
                  <p className="mt-2.5 text-xs font-medium text-[#047857]">
                    Tiết kiệm {hybrid.savedTransactions} lần chuyển khoản so với
                    cách chia thông thường.
                  </p>
                )}
              </div>
            </section>
          )}

          {activeTab === 'members' && (
            <section>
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
            </section>
          )}

          {activeTab === 'expenses' && (
            <section>
              <ul className="divide-y divide-[var(--sc-border)] overflow-hidden rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)]">
                {expenses.map((exp) => (
                  <li
                    key={exp.id}
                    className="flex items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-semibold text-[var(--sc-ink)]">
                        {exp.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--sc-ink-muted)]">
                        {MEMBER_NAME_BY_ID.get(exp.paid_by) ?? 'Thành viên'} trả,{' '}
                        {formatDate(exp.expense_date)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[15px] font-bold text-[var(--sc-ink)] tabular-nums">
                        {formatCurrency(exp.total_amount)}
                      </p>
                      <p className="text-[11px] text-[var(--sc-ink-muted)]">
                        {exp.splits.length} người chia
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {/* Floating liquid-glass bottom dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-5">
        <div className="liquid-glass-surface pointer-events-auto w-full max-w-[390px] rounded-full p-2">
          <button
            type="button"
            onClick={() => {
              setFormError(null)
              setIsAddOpen(true)
            }}
            className="tactile-press flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--sc-accent)] px-5 py-3 text-[14.5px] font-semibold text-white hover:bg-[var(--sc-accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm hóa đơn thử</span>
          </button>
        </div>
      </div>

      {/* Add sample expense bottom sheet */}
      <BottomSheet
        isOpen={isAddOpen}
        onClose={handleCloseModal}
        title="Thêm hóa đơn thử"
        subtitle="Lưu tạm trên trình duyệt để xem số dư cập nhật ngay."
      >
        <form onSubmit={handleAddExpense} className="space-y-3.5">
          <div>
            <label
              htmlFor="demo-expense-title"
              className="mb-1 block text-xs font-medium text-[var(--sc-ink-subtle)]"
            >
              Tên khoản chi <span className="text-[var(--sc-danger)]">*</span>
            </label>
            <input
              id="demo-expense-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Tiền trà sữa..."
              className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3.5 py-2.5 text-sm text-[var(--sc-ink)] placeholder:text-[#a8a29e] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="demo-paid-by"
                className="mb-1 block text-xs font-medium text-[var(--sc-ink-subtle)]"
              >
                Người trả
              </label>
              <select
                id="demo-paid-by"
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3 py-2.5 text-sm text-[var(--sc-ink)] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none"
              >
                {DEMO_MEMBERS.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="demo-amount"
                className="mb-1 block text-xs font-medium text-[var(--sc-ink-subtle)]"
              >
                Số tiền (₫)
              </label>
              <input
                id="demo-amount"
                type="number"
                min={1}
                step="1"
                inputMode="numeric"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="100000"
                className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] px-3 py-2.5 text-sm tabular-nums text-[var(--sc-ink)] placeholder:text-[#a8a29e] focus:border-[var(--sc-accent)] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-[var(--sc-ink-subtle)]">
              Chia cho ({participantIds.length}/{DEMO_MEMBERS.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_MEMBERS.map((member) => {
                const selected = participantIds.includes(member.id)
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => handleToggleParticipant(member.id)}
                    className={`tactile-press cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium ${
                      selected
                        ? 'border-[var(--sc-accent)] bg-[var(--sc-accent)] text-white'
                        : 'border-[var(--sc-border)] bg-[var(--sc-bg)] text-[var(--sc-ink-subtle)] hover:border-[#d6d3d1]'
                    }`}
                  >
                    {member.name}
                  </button>
                )
              })}
            </div>
          </div>

          {hasValidPreview && (
            <div className="rounded-xl bg-[var(--sc-accent-soft)] px-3.5 py-2.5 text-xs text-[#047857]">
              Mỗi người chịu{' '}
              <span className="font-bold tabular-nums">
                {formatCurrency(previewShare)}
              </span>
            </div>
          )}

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
              className="tactile-press flex-1 cursor-pointer rounded-xl bg-[var(--sc-muted-bg)] px-4 py-3 text-sm font-medium text-[var(--sc-ink-subtle)] hover:bg-[var(--sc-border)]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="tactile-press flex-[1.5] cursor-pointer rounded-xl bg-[var(--sc-accent)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--sc-accent-hover)]"
            >
              Thêm hóa đơn
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* VietQR + Slide-to-Confirm bottom sheet */}
      <VietQrModal
        transaction={selectedQr}
        groupName={DEMO_GROUP_NAME}
        onConfirmPaid={selectedQr ? () => handleMarkPaid(selectedQr) : undefined}
        onClose={() => setSelectedQr(null)}
      />
    </main>
  )
}
