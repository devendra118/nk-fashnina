import { useEffect, useState, ReactNode } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Package, ShoppingCart, Users, FileText, Image, Tags, TicketPercent, Settings, Store, LogOut } from 'lucide-react'
import { useAuth } from '../context/Auth'
import { isDemo, DEMO_KEY } from './db'
import { store } from '../config/store'
import { ap, storeUrl, onAdminSite } from './paths'
import Dashboard from './Dashboard'
import Products from './Products'
import Orders from './Orders'
import Customers from './Customers'
import Invoices, { Invoice } from './Invoices'
import Banners from './Banners'
import { Categories, Coupons, StoreSettings } from './Extra'

const demoOn = () => { try { return sessionStorage.getItem(DEMO_KEY) === '1' } catch { return false } }
const nav: [string, string, any][] = ([['', 'Dashboard', LayoutDashboard], ['/products', 'Products', Package], ['/orders', 'Orders', ShoppingCart], ['/customers', 'Customers', Users], ['/invoices', 'Invoices', FileText], ['/banners', 'Homepage banners', Image], ['/categories', 'Categories', Tags], ['/coupons', 'Coupons', TicketPercent], ['/settings', 'Settings', Settings]] as [string, string, any][]).map(([p, n, i]) => [ap(p), n, i])

function useAdminTitle() { const { pathname } = useLocation(); useEffect(() => { const n = nav.find(([to]) => to === pathname)?.[1] ?? 'Owner'; document.title = `${n} · NK. Admin`; let m = document.querySelector('meta[name=robots]'); if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'robots'); document.head.appendChild(m) } m.setAttribute('content', 'noindex,nofollow') }, [pathname]) }

function Login() {
  const { login, user, isAdmin, loading, logout } = useAuth(); const go = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from; const next = from && !from.endsWith('/login') ? from : ap()
  const [f, setF] = useState({ email: '', password: '' }); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  useAdminTitle()
  if (!isDemo && !loading && user && isAdmin) return <Navigate to={next} replace />
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setMsg(''); setBusy(true); const err = await login(f.email, f.password); setBusy(false); if (err) setMsg(err === 'Invalid login credentials' ? 'Email or password is incorrect.' : err) }
  const enterDemo = () => { try { sessionStorage.setItem(DEMO_KEY, '1') } catch { /* ignore */ } go(next, { replace: true }) }
  return <div className="al"><form className="glass pg" onSubmit={submit}>
    <h1 className="text-[40px]">NK<i style={{ color: '#F0A27F', fontStyle: 'normal' }}>.</i> Admin</h1><p className="opacity-80">Owner login · {store.brandName}</p>
    {isDemo ? <>
      <p className="mt-5 rounded-lg bg-white/10 p-3 text-sm">The store database (Supabase) is not connected yet, so owner login is off. You can open a <b className="font-medium">demo</b> with sample data to see how the dashboard works.</p>
      <button type="button" className="btn btn-t mt-5 w-full" onClick={enterDemo}>Open demo dashboard</button></> : <>
      {user && !loading && !isAdmin && <p className="mt-4 rounded-lg bg-white/10 p-3 text-sm">You're logged in as {user.email}, which is not an owner account. <button type="button" className="underline" onClick={logout}>Log out</button></p>}
      <label className="lbl mt-5">Email<input className="field" type="email" required autoComplete="username" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
      <label className="lbl mt-3">Password<input className="field" type="password" required autoComplete="current-password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></label>
      {msg && <p role="alert" className="mt-3 text-sm text-[#FFB59A]">{msg}</p>}
      <button disabled={busy} className="btn btn-t mt-5 w-full">{busy ? 'Checking…' : 'Log in'}</button></>}
    <p className="mt-4 text-sm">{onAdminSite ? <a href={storeUrl} className="opacity-80 hover:opacity-100">← Back to store</a> : <Link to="/" className="opacity-80 hover:opacity-100">← Back to store</Link>}</p></form></div>
}

function Shell({ children }: { children: ReactNode }) {
  const { logout, user } = useAuth(); const go = useNavigate(); useAdminTitle()
  const out = async () => { if (isDemo) { try { sessionStorage.removeItem(DEMO_KEY) } catch { /* ignore */ } } else await logout(); go(ap('/login')) }
  return <div className="adm">
    {isDemo && <div className="demo-note">Demo mode: sample data only, nothing is saved. Connect Supabase to use the real dashboard.</div>}
    <div className="ash">
      <aside className="sb" aria-label="Admin navigation">
        <div className="lg">NK<i>.</i> Admin</div>
        {nav.map(([to, n, Ic]) => <NavLink key={to} to={to} end={to === ap()}><Ic size={18} />{n}</NavLink>)}
        <div className="hidden flex-1 md:block" />
        <a href={onAdminSite ? storeUrl : '/'} target="_blank" rel="noreferrer"><Store size={18} />View store</a>
        <button onClick={out}><LogOut size={18} />Log out</button>
      </aside>
      <section className="am pg" key={useLocation().pathname}>{children}</section>
    </div></div>
}

function Gate({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading } = useAuth(); const l = useLocation(); const st = { from: l.pathname + l.search }
  if (isDemo) return demoOn() ? <Shell>{children}</Shell> : <Navigate to={ap('/login')} state={st} replace />
  if (loading) return <div className="al"><p className="text-white/80">Loading…</p></div>
  if (!user || !isAdmin) return <Navigate to={ap('/login')} state={st} replace />
  return <Shell>{children}</Shell>
}

export default function AdminApp() {
  return <Routes>
    <Route path="login" element={<Login />} />
    <Route path="" element={<Gate><Dashboard /></Gate>} />
    <Route path="products" element={<Gate><Products /></Gate>} />
    <Route path="orders" element={<Gate><Orders /></Gate>} />
    <Route path="customers" element={<Gate><Customers /></Gate>} />
    <Route path="invoices" element={<Gate><Invoices /></Gate>} />
    <Route path="invoice/:id" element={<Gate><Invoice /></Gate>} />
    <Route path="banners" element={<Gate><Banners /></Gate>} />
    <Route path="categories" element={<Gate><Categories /></Gate>} />
    <Route path="coupons" element={<Gate><Coupons /></Gate>} />
    <Route path="settings" element={<Gate><StoreSettings /></Gate>} />
    <Route path="*" element={<Navigate to={ap()} replace />} />
  </Routes>
}
