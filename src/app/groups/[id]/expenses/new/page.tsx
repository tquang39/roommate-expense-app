import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import {
  GROUP_PIN_COOKIE_PREFIX,
  verifyPinSessionToken,
} from '@/lib/pin'
import { NewExpenseForm } from '@/components/expense/new-expense-form'
import type { User } from '@/types'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface MemberRow {
  user_id: string
  users: User | User[] | null
}

export default async function NewExpensePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!UUID_REGEX.test(id)) {
    notFound()
  }

  const supabase = await createClient()

  // fetch group metadata and members in parallel; locked groups redirect on the server before exposing member list
  const [groupRes, membersRes] = await Promise.all([
    supabase
      .from('groups')
      .select('id, name, pin_hash')
      .eq('id', id)
      .single(),
    supabase
      .from('group_members')
      .select('user_id, users(*)')
      .eq('group_id', id)
      .order('joined_at', { ascending: true }),
  ])

  const { data: group, error: groupError } = groupRes
  if (groupError || !group) {
    notFound()
  }

  // redirect locked groups back to dashboard pin gate before exposing member list
  if (group.pin_hash) {
    const cookieStore = await cookies()
    const token = cookieStore.get(`${GROUP_PIN_COOKIE_PREFIX}${id}`)?.value
    if (!verifyPinSessionToken(id, group.pin_hash, token)) {
      redirect(`/groups/${id}`)
    }
  }

  const members: User[] = ((membersRes.data ?? []) as unknown as MemberRow[])
    .map((row) => (Array.isArray(row.users) ? row.users[0] : row.users))
    .filter((user): user is User => Boolean(user))

  return (
    <NewExpenseForm
      groupId={group.id}
      groupName={group.name}
      members={members}
    />
  )
}
