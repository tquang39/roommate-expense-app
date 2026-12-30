'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Plus,
  QrCode,
  Receipt,
  RotateCcw,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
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

interface DemoExpense extends ExpenseCalculationInput {
  id: string
  title: string
  total_amount: number
  expense_date: string
}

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
    title: 'Tiền điện & nước tháng 12',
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
    title: 'Mua nước uống & cà phê',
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

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-md px-4 pb-20 pt-6">
        {/* Sandbox Banner & Header */}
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
              onClick={handleResetDemo}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-emerald-300 hover:text-emerald-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Khôi phục dữ liệu mẫu</span>
            </button>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {DEMO_GROUP_NAME}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {DEMO_MEMBERS.length} thành viên · Tổng chi{' '}
            <span className="font-semibold text-slate-700">
              {formatCurrency(totalSpent)}
            </span>
          </p>

          <button
            type="button"
            onClick={() => {
              setFormError(null)
              setIsAddOpen(true)
            }}
            className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm hóa đơn thử nghiệm</span>
          </button>
        </header>

        {/* Standard vs Optimal Transfer Comparison */}
        <section className="mb-6 rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              So sánh số lệnh chuyển khoản
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-medium text-slate-500">
                Cách chia thông thường
              </p>
              <p className="mt-0.5 text-xl font-bold text-slate-700">
                {greedyTransactions.length} lệnh
              </p>
              <ul className="mt-2 space-y-1 text-[11px] text-slate-600">
                {greedyTransactions.length === 0 ? (
                  <li>Đã cân bằng</li>
                ) : (
                  greedyTransactions.map((tx, idx) => (
                    <li key={`greedy-${idx}`} className="truncate">
                      {tx.from.name} → {tx.to.name}:{' '}
                      {formatCurrency(tx.amount)}
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-3">
              <p className="text-[11px] font-medium text-emerald-800">
                Rút gọn tối ưu
              </p>
              <p className="mt-0.5 text-xl font-bold text-emerald-800">
                {hybrid.transactions.length} lệnh
              </p>
              <ul className="mt-2 space-y-1 text-[11px] text-emerald-900">
                {hybrid.transactions.length === 0 ? (
                  <li>Đã cân bằng</li>
                ) : (
                  hybrid.transactions.map((tx, idx) => (
                    <li key={`opt-${idx}`} className="truncate">
                      {tx.from.name} → {tx.to.name}:{' '}
                      {formatCurrency(tx.amount)}
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>

          {hybrid.savedTransactions > 0 && (
            <p className="mt-3 rounded-lg bg-emerald-100 px-3 py-1.5 text-center text-xs font-semibold text-emerald-900">
              Tiết kiệm {hybrid.savedTransactions} lần chuyển khoản so với cách
              chia thông thường!
            </p>
          )}
        </section>

        {/* Actionable Optimal Transfers */}
        <section className="mb-6">
          <h2 className="mb-2.5 text-base font-semibold text-slate-900">
            Cần thanh toán
          </h2>

          {hybrid.transactions.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-6 text-center">
              <p className="text-sm font-semibold text-emerald-900">
                Cả nhóm đã sòng phẳng!
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                Bấm &ldquo;Khôi phục dữ liệu mẫu&rdquo; để thử lại kịch bản 5
                người.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {hybrid.transactions.map((tx, idx) => (
                <li
                  key={`${tx.from.id}-${tx.to.id}-${idx}`}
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
                      onClick={() => handleMarkPaid(tx)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Đã nhận</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Member Balances */}
        <section className="mb-6">
          <h2 className="mb-2.5 flex items-center gap-1.5 text-base font-semibold text-slate-900">
            <Users className="h-4 w-4 text-slate-500" />
            <span>Số dư thành viên (Net Balance)</span>
          </h2>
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
                        ? `${user.bank_code} · ${user.bank_account} (mẫu)`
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
        </section>

        {/* Sample Expenses */}
        <section>
          <h2 className="mb-2.5 flex items-center gap-1.5 text-base font-semibold text-slate-900">
            <Receipt className="h-4 w-4 text-slate-500" />
            <span>Hóa đơn mẫu ({expenses.length})</span>
          </h2>
          <ul className="space-y-2.5">
            {expenses.map((exp) => (
              <li
                key={exp.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {exp.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {MEMBER_NAME_BY_ID.get(exp.paid_by) ?? 'Thành viên'} trả ·{' '}
                    {formatDate(exp.expense_date)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-slate-900">
                    {formatCurrency(exp.total_amount)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {exp.splits.length} người chia
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Add Sample Expense Modal */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-add-expense-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2
                  id="demo-add-expense-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  Thêm hóa đơn thử nghiệm
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Chỉ lưu tạm trên trình duyệt để quan sát thuật toán cập nhật.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Đóng hộp thoại"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-3.5">
              <div>
                <label
                  htmlFor="demo-expense-title"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Tên khoản chi <span className="text-red-500">*</span>
                </label>
                <input
                  id="demo-expense-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Tiền trà sữa..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="demo-paid-by"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Người trả
                  </label>
                  <select
                    id="demo-paid-by"
                    value={paidBy}
                    onChange={(e) => setPaidBy(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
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
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Số tiền (VNĐ)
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
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-700">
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
                        className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                          selected
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-300'
                        }`}
                      >
                        {member.name}
                      </button>
                    )
                  })}
                </div>
              </div>

              {hasValidPreview && (
                <div className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  Mỗi người chịu{' '}
                  <span className="font-bold">
                    {formatCurrency(previewShare)}
                  </span>{' '}
                  (làm tròn lên 1.000đ)
                </div>
              )}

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
                  className="cursor-pointer rounded-xl px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700"
                >
                  Thêm hóa đơn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VietQR Modal */}
      <VietQrModal
        transaction={selectedQr}
        groupName={DEMO_GROUP_NAME}
        onClose={() => setSelectedQr(null)}
      />
    </main>
  )
}
