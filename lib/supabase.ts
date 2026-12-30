import { createClient, SupabaseClient } from '@supabase/supabase-js'

const fallbackUrl = ''
const fallbackKey = ''

const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || fallbackUrl).trim()
const rawKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || fallbackKey).trim()

function initSupabase(): SupabaseClient | null {
  if (!rawUrl || !rawKey) return null
  try {
    return createClient(rawUrl, rawKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      realtime: { params: { eventsPerSecond: 10 } },
    })
  } catch (e) {
    console.warn('Supabase initialization warning:', e)
    return null
  }
}

export const supabase = initSupabase()
export const isSupabaseConfigured = Boolean(supabase)
