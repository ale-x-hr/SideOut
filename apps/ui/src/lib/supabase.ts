import { createClient, SupabaseClient } from '@supabase/supabase-js'

export function create_supabase_client(): SupabaseClient {
  const remember = localStorage.getItem('sb-remember') !== '0'

  return createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_ANON_KEY,
    {
      auth: {
        storage: remember ? localStorage : sessionStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    }
  )
}
