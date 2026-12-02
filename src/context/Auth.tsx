import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { sb } from '../lib/supabase'
const Ctx = createContext<any>(null)
export const useAuth = () => useContext(Ctx)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any>(null); const [role, setRole] = useState('customer'); const [loading, setLoading] = useState(!!sb)
  useEffect(() => {
    if (!sb) return
    const load = async (u: any) => { let r = 'customer'; if (u) { const { data } = await sb!.from('profiles').select('role').eq('id', u.id).single(); r = data?.role ?? 'customer' } setRole(r); setUser(u); setLoading(false) }
    sb.auth.getSession().then(({ data }) => load(data.session?.user ?? null))
    const { data: l } = sb.auth.onAuthStateChange((_e, s) => { setTimeout(() => load(s?.user ?? null), 0) })
    return () => l.subscription.unsubscribe()
  }, [])
  const login = async (email: string, password: string) => (await sb!.auth.signInWithPassword({ email, password })).error?.message
  const signup = async (name: string, email: string, password: string) => { const r = await sb!.auth.signUp({ email, password, options: { data: { full_name: name } } }); return { error: r.error?.message, needsConfirm: !r.data.session } }
  /** Google sign-in. Leaves the site for Google, then comes back to `next` (an on-site path only). Returns an error message if it could not start. */
  const loginWithGoogle = async (next = '/account') => {
    const path = next.startsWith('/') && !next.startsWith('//') ? next : '/account'
    const { error } = await sb!.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + path, queryParams: { prompt: 'select_account' } } })
    return error?.message
  }
  const logout = () => sb!.auth.signOut()
  return <Ctx.Provider value={{ user, role, isAdmin: role === 'admin', loading, login, signup, loginWithGoogle, logout, configured: !!sb }}>{children}</Ctx.Provider>
}
