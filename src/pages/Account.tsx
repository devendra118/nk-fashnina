import { useEffect, useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { useAuth } from '../context/Auth'
import { sb } from '../lib/supabase'
import { inr } from '../config/store'
import { useSeo } from '../lib/seo'
import { adminHref } from '../admin/paths'
const steps = ['CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED']
const nice = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^./, c => c.toUpperCase())
export default function Account() {
  useSeo('My account'); const { user, loading, logout, isAdmin } = useAuth(); const [orders, setO] = useState<any[] | null>(null)
  useEffect(() => { if (user && sb) sb.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).then(({ data }) => setO(data ?? [])) }, [user])
  if (loading) return <p className="wrap py-32 text-center">Loading…</p>
  if (!user) return <Navigate to="/login?next=/account" replace />
  return <div className="wrap max-w-[860px] !pt-10"><p className="kicker">Hello{user.user_metadata?.full_name ? `, ${user.user_metadata.full_name}` : ''}</p>
    <div className="flex flex-wrap items-end justify-between gap-3"><h1 className="h2 mt-1">My account</h1><button className="btn btn-o" onClick={logout}>Log out</button></div>
    <p className="sub">{user.email}</p>{isAdmin && (adminHref() ? <a href={adminHref()} className="btn btn-t">Open owner dashboard</a> : <Link to="/admin" className="btn btn-t">Open owner dashboard</Link>)}
    <h2 className="mt-10 text-3xl">My orders</h2>
    {orders === null ? <p className="mt-3 text-muted">Loading orders…</p> : !orders.length && <div className="panel mt-4"><p>No orders yet.</p><Link className="btn btn-t mt-3" to="/shop">Start shopping</Link></div>}
    {(orders ?? []).map(o => { const at = steps.indexOf(o.status); return <div key={o.id} className="panel mt-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2"><b className="font-medium">{o.order_number} · {inr(o.total)}</b><span className={`st ${['DELIVERED', 'SHIPPED', 'OUT_FOR_DELIVERY'].includes(o.status) ? 'ok' : ['CANCELLED', 'REFUNDED', 'RETURNED'].includes(o.status) ? 'bad' : 'wait'}`}>{nice(o.status)}</span></div>
      <p className="mt-1 text-muted">{new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · {o.payment_method === 'cod' ? 'Cash on delivery' : 'Paid online'}</p>
      <p className="mt-2">{o.order_items.map((i: any) => `${i.name} (${i.size}) ×${i.qty}`).join(', ')}</p>
      {at >= 0 && <div className="prog mt-3" aria-label={`Progress: ${nice(o.status)}`}>{steps.map((s, i) => <i key={s} title={nice(s)} className={i <= at ? 'on' : ''} />)}</div>}
      {o.tracking_url && <a className="mt-3 inline-block underline" href={o.tracking_url} target="_blank" rel="noreferrer">Track parcel</a>}</div> })}</div>
}
