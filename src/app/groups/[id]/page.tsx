import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import {
  GROUP_PIN_COOKIE_PREFIX,
  verifyPinSessionToken,
} from '@/lib/pin'
import {
  calculateMemberBalances,
  solveDebtsHybrid,
  type ExpenseCalculationInput,
  type SettlementCalculationInput,
} from '@/modules/settlement/calculator'
import { PinGate } from '@/components/group/pin-gate'
import {
  GroupDashboardClient,
  type GroupDashboardData,
} from '@/components/group/group-dashboard-client'
import type {
  ExpenseItemDetail,
  ExpenseWithDetails,
  User,
} from '@/types'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface MemberRow {
  user_id: string
  users: User | User[] | null
}

interface ItemSplitRow {
  user_id: string
  amount_owed: number
}

interface ExpenseItemRow {
  id: string
  name: string
  amount: number
  item_splits: ItemSplitRow[] | null
}

interface ExpenseRow {
  id: string
  title: string
  total_amount: number
  expense_date: string
  paid_by: string
  expense_items: ExpenseItemRow[] | null
}

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!UUID_REGEX.test(id)) {
    notFound()
  }

  const supabase = await createClient()

  // fetch group metadata and detail tables in one parallel round-trip;
  // locked groups return <PinGate /> on the server so no member/expense pii is sent to the client
  const [groupRes, membersRes, expensesRes, settlementsRes] = await Promise.all([
    supabase
      .from('groups')
      .select('id, name, invite_code, pin_hash')
      .eq('id', id)
      .single(),
    supabase
      .from('group_members')
      .select('user_id, users(*)')
      .eq('group_id', id)
      .order('joined_at', { ascending: true }),
    supabase
      .from('expenses')
      .select(
        'id, title, total_amount, expense_date, paid_by, expense_items(id, name, amount, item_splits(user_id, amount_owed))'
      )
      .eq('group_id', id)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('settlements')
      .select('from_user, to_user, amount, is_paid')
      .eq('group_id', id),
  ])

  const { data: group, error: groupError } = groupRes
  if (groupError || !group) {
    notFound()
  }

  if (group.pin_hash) {
    const cookieStore = await cookies()
    const token = cookieStore.get(`${GROUP_PIN_COOKIE_PREFIX}${id}`)?.value
    const isUnlocked = verifyPinSessionToken(id, group.pin_hash, token)
    if (!isUnlocked) {
      return <PinGate groupId={group.id} groupName={group.name} />
    }
  }

  const memberRows = (membersRes.data ?? []) as unknown as MemberRow[]
  const members: User[] = memberRows
    .map((row) => (Array.isArray(row.users) ? row.users[0] : row.users))
    .filter((user): user is User => Boolean(user))

  const userNameById = new Map<string, string>()
  for (const member of members) {
    userNameById.set(member.id, member.name)
  }

  const expenseRows = (expensesRes.data ?? []) as unknown as ExpenseRow[]
  const expenseInputs: ExpenseCalculationInput[] = expenseRows.map((exp) => ({
    paid_by: exp.paid_by,
    splits: (exp.expense_items ?? []).flatMap((item) =>
      (item.item_splits ?? []).map((split) => ({
        user_id: split.user_id,
        amount_owed: Number(split.amount_owed),
      }))
    ),
  }))

  const settlements = (settlementsRes.data ?? []) as SettlementCalculationInput[]
  const balances = calculateMemberBalances(members, expenseInputs, settlements)
  const settlement = solveDebtsHybrid(balances)

  const expenses: ExpenseWithDetails[] = expenseRows.map((exp) => {
    const items: ExpenseItemDetail[] = (exp.expense_items ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      amount: Number(item.amount),
      splits: (item.item_splits ?? []).map((split) => ({
        user_id: split.user_id,
        user_name: userNameById.get(split.user_id) ?? 'Thành viên',
        amount_owed: Number(split.amount_owed),
      })),
    }))

    return {
      id: exp.id,
      title: exp.title,
      total_amount: Number(exp.total_amount),
      expense_date: exp.expense_date,
      paid_by: exp.paid_by,
      payer_name: userNameById.get(exp.paid_by) ?? 'Thành viên',
      item_count: items.length,
      items,
    }
  })

  const confirmedSettlementCount = settlements.filter((s) => s.is_paid).length

  const dashboardData: GroupDashboardData = {
    group: {
      id: group.id,
      name: group.name,
      hasPin: Boolean(group.pin_hash),
      inviteCode: group.invite_code,
    },
    members,
    balances,
    settlement,
    expenses,
    confirmedSettlementCount,
  }

  return <GroupDashboardClient initialData={dashboardData} />
}
