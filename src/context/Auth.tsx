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
  const logout = () => sb!.auth.signOut()
  return <Ctx.Provider value={{ user, role, isAdmin: role === 'admin', loading, login, signup, logout, configured: !!sb }}>{children}</Ctx.Provider>
}
