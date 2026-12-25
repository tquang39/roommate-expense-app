import { createBrowserClient } from '@supabase/ssr'

/**
 * Browser Supabase client for Client Components ("use client").
 * Use when querying Supabase directly from the browser.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
