'use server'

import { createClient } from '@/lib/supabase/server'
import { hashPin, PIN_REGEX } from '@/lib/pin'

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
