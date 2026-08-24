import { createBrowserClient } from '@supabase/ssr'

/**
 * Supabase Client danh cho Client Components ("use client")
 * Dung khi can truy van DB tu phia trinh duyet.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
