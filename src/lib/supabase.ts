import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl =
  (import.meta.env.SUPABASE_URL as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  ''

const supabaseAnonKey =
  (import.meta.env.SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  ''

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabaseConfig = {
  url: supabaseUrl.replace(/\/+$/, ''),
  anonKey: supabaseAnonKey,
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseConfig.url, supabaseConfig.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
