'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import {
  createPinSessionToken,
  GROUP_PIN_COOKIE_PREFIX,
  hashPin,
  PIN_REGEX,
  verifyPin,
} from '@/lib/pin'
import { parseGroupInvite } from '@/lib/group-invite'
import type { User } from '@/types'

export interface CreateGroupInput {
  name: string
  pin?: string
}

export type CreateGroupResult =
  | { success: true; group: { id: string; name: string } }
  | { success: false; error: string }

/**
 * Creates a new expense group with an optional 4-digit PIN lock.
 * Never returns `pin_hash` to the client.
 */
export async function createGroup(
  input: CreateGroupInput
): Promise<CreateGroupResult> {
  const trimmedName = input.name.trim()
  if (!trimmedName) {
    return { success: false, error: 'Tên nhóm không được để trống.' }
  }
  if (trimmedName.length > 100) {
    return { success: false, error: 'Tên nhóm tối đa 100 ký tự.' }
  }

  const trimmedPin = (input.pin ?? '').trim()
  let pinHash: string | null = null
  if (trimmedPin) {
    if (!PIN_REGEX.test(trimmedPin)) {
      return {success: false, error: 'Mã PIN phải gồm đúng 4 chữ số.'}
    }
    pinHash = hashPin(trimmedPin)
  }

  const supabase = await createClient()
  const {data, error} = await supabase 
    .from('groups')
    .insert({name: trimmedName, pin_hash: pinHash})
    .select('id, name')
    .single()

  if (error || !data) {
    console.error('Failed to create group:', error?.message)
    return { success: false, error: 'Không thể tạo nhóm. Vui lòng thử lại.' }
  }
  return { success: true, group: { id: data.id, name: data.name } }
}

export type VerifyPinResult =
  | { success: true }
  | { success: false; error: string }

export interface AddGroupMemberInput {
  groupId: string
  name: string
  bankCode?: string
  bankAccount?: string
  bankHolderName?: string
}

export type AddGroupMemberResult =
  | { success: true; member: User }
  | { success: false; error: string }

/**
 * Verifies a group's 4-digit PIN and sets an httpOnly session cookie on success.
 */
export async function verifyGroupPin(
  groupId: string,
  pin: string
): Promise<VerifyPinResult> {
  const trimmedPin = pin.trim()
  if (!PIN_REGEX.test(trimmedPin)) {
    return { success: false, error: 'Mã PIN phải gồm đúng 4 chữ số.' }
  }

  const supabase = await createClient()
  const {data, error} = await supabase
    .from('groups')
    .select('pin_hash')
    .eq('id', groupId)
    .single()
  if (error || !data) {
    return { success: false, error: 'Không tìm thấy nhóm.' }
  }
  if (!data.pin_hash) {
    return { success: true }
  }

  if (!verifyPin(trimmedPin, data.pin_hash)) {
    return { success: false, error: 'Mã PIN không đúng.' }
  }

  const cookieStore = await cookies()
  cookieStore.set(`${GROUP_PIN_COOKIE_PREFIX}${groupId}`, createPinSessionToken(groupId, data.pin_hash), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
  revalidatePath(`/groups/${groupId}`)
  return { success: true }
}

/**
 * Adds a new member to a group without requiring an Auth account.
 */
export async function addGroupMember(
  input: AddGroupMemberInput
): Promise<AddGroupMemberResult> {
  const trimmedName = input.name.trim()
  if (!trimmedName) {
    return { success: false, error: 'Tên thành viên không được để trống.' }
  }
  if (trimmedName.length > 100) {
    return { success: false, error: 'Tên thành viên tối đa 100 ký tự.' }
  }
  const bankCode = input.bankCode?.trim().toUpperCase() || null
  const bankAccount = input.bankAccount?.trim() || null
  const bankHolderName = input.bankHolderName?.trim().toUpperCase() || null

  const supabase = await createClient()
  const { data: user, error: userError } = await supabase
    .from('users')
    .insert({
      name: trimmedName,
      bank_code: bankCode,
      bank_account: bankAccount,
      bank_holder_name: bankHolderName,
    })
    .select('*')
    .single()
  if (userError || !user) {
    console.error('Failed to create user:', userError?.message)
    return { success: false, error: 'Không thể tạo thành viên mới.' }
  }


  const { error: memberError } = await supabase
    .from('group_members')
    .insert({
      group_id: input.groupId,
      user_id: user.id,
      role: 'MEMBER',
    })
  if (memberError) {
    console.error('Failed to add member to group:', memberError?.message)
    return { success: false, error: 'Không thể thêm thành viên vào nhóm.' }
  }

  revalidatePath(`/groups/${input.groupId}`)
  return { success: true, member: user as User }
}

export type ResolveGroupInviteResult =
  | { success: true; group: { id: string; name: string; hasPin: boolean } }
  | { success: false; error: string }

/**
 * Resolves a shared group URL, UUID, or 8-character invite code against Supabase.
 * Never returns `pin_hash` to the client.
 */
export async function resolveGroupInvite(
  rawInput: string
): Promise<ResolveGroupInviteResult> {
  const parsed = parseGroupInvite(rawInput)
  if (!parsed) {
    return {
      success: false,
      error: 'Đường link hoặc mã nhóm không hợp lệ. Vui lòng kiểm tra lại.',
    }
  }

  const supabase = await createClient()
  const baseQuery = supabase.from('groups').select('id, name, pin_hash')
  const { data, error } =
    parsed.type === 'id'
      ? await baseQuery.eq('id', parsed.value).maybeSingle()
      : await baseQuery.eq('invite_code', parsed.value).maybeSingle()

  if (error) {
    console.error('Failed to resolve group invite:', error.message)
    return {
      success: false,
      error: 'Không tìm thấy nhóm này. Vui lòng kiểm tra lại link hoặc mã nhóm.',
    }
  }
  if (!data) {
    return {
      success: false,
      error: 'Không tìm thấy nhóm này. Vui lòng kiểm tra lại link hoặc mã nhóm.',
    }
  }

  return {
    success: true,
    group: {
      id: data.id,
      name: data.name,
      hasPin: Boolean(data.pin_hash),
    },
  }
}
