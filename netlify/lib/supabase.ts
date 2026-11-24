// Server-only. Uses the service-role key (never sent to the browser).
export const useSupabase = () => !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
export async function sb(path: string, init: RequestInit = {}) {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY!
  const r = await fetch(`${process.env.SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { apikey: k, authorization: `Bearer ${k}`, 'content-type': 'application/json', prefer: 'return=representation', ...(init.headers as object) } })
  const t = await r.text(); const d = t ? JSON.parse(t) : null
  if (!r.ok) throw new Error(d?.message || 'db_error')
  return d
}
export const rpc = (fn: string, args: object) => sb('rpc/' + fn, { method: 'POST', body: JSON.stringify(args) })
