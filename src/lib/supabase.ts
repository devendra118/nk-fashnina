import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
// null when Supabase is not configured yet; the UI then shows "not set up" instead of faking anything.
export const sb = url && key ? createClient(url, key) : null
