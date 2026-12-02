import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MessageCircle, FileText } from 'lucide-react'
import { ap } from './paths'
import { adb, STATUS, nice, stCls, fmtDate } from './db'
import { useAuth } from '../context/Auth'
import { inr } from '../config/store'

const GROUPS: [string, string[]][] = [['All', []], ['New', ['PAID', 'CONFIRMED']], ['To ship', ['PROCESSING', 'PACKED']], ['On the way', ['SHIPPED', 'OUT_FOR_DELIVERY']], ['Delivered', ['DELIVERED']], ['Unpaid', ['PAYMENT_PENDING', 'PENDING']], ['Cancelled & returns', ['CANCELLED', 'RETURN_REQUESTED', 'RETURNED', 'REFUNDED']]]

export default function Orders() {
  const { user } = useAuth(); const [sp, setSp] = useSearchParams()
  const [orders, setOrders] = useState<any[] | null>(null); const [g, setG] = useState('All'); const [track, setTrack] = useState<Record<string, string>>({}); const [saved, setSaved] = useState(''); const [badMsg, setBadMsg] = useState(false)
  const q = sp.get('q') ?? ''
  const reload = async () => { const { data, error } = await adb.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(300); if (error) flash('Could not load orders: ' + error.message, true); setOrders(data ?? []) }
  useEffect(() => { reload() }, [])
  const setStatus = async (o: any, status: string) => {
    const patch: any = { status }; if (o.payment_method === 'cod' && status === 'DELIVERED') patch.payment_status = 'paid'
    const u = await adb.from('orders').update(patch).eq('id', o.id); if (u.error) { flash('Could not update: ' + u.error.message, true); return reload() }
    await adb.from('order_status_history').insert({ order_id: o.id, status, changed_by: user?.id ?? null }); flash(`${o.order_number} → ${nice(status)}`); reload()
  }
  const saveTrack = async (o: any) => {
    const url = (track[o.id] ?? o.tracking_url ?? '').trim()
    if (url && !/^https?:\/\//i.test(url)) return flash('Tracking link must start with http:// or https://', true)
    const { error } = await adb.from('orders').update({ tracking_url: url || null }).eq('id', o.id); if (error) return flash(error.message, true)
    flash('Tracking link saved'); reload()
  }
  const flash = (m: string, bad = false) => { setSaved(m); setBadMsg(bad); setTimeout(() => setSaved(''), 3000) }
  const groupOf = GROUPS.find(x => x[0] === g)![1]
  const shown = (orders ?? []).filter(o => (!groupOf.length || groupOf.includes(o.status)) && (!q || [o.order_number, o.name, o.email, o.phone].join(' ').toLowerCase().includes(q.toLowerCase())))
  const count = (st: string[]) => (orders ?? []).filter(o => !st.length || st.includes(o.status)).length
  return <>
    <h1>Orders</h1><p className="text-sm opacity-70">Update a status and the customer sees it in their account.</p>
    <div className="mt-4 flex gap-2 overflow-x-auto pb-1">{GROUPS.map(([n, st]) => <button key={n} className={`chip ${g === n ? 'on' : ''}`} onClick={() => setG(n)}>{n} <span className="opacity-60">{count(st)}</span></button>)}</div>
    <input className="field mt-3" placeholder="Search order no., name, phone or email" aria-label="Search orders" value={q} onChange={e => setSp(e.target.value ? { q: e.target.value } : {}, { replace: true })} />
    {saved && <p role="status" className={`mt-3 text-sm ${badMsg ? 'err' : 'text-green-700'}`}>{badMsg ? '' : '✓ '}{saved}</p>}
    {!orders ? <p className="mt-4">Loading…</p> : !shown.length ? <div className="apanel text-sm opacity-80">No orders here yet.</div> :
      shown.map(o => { const a = o.shipping_address ?? {}; const wa = `https://wa.me/${String(o.phone).replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}?text=${encodeURIComponent(`Hello ${o.name}, this is NK. fashnina about your order ${o.order_number}.`)}`
        return <div key={o.id} className="apanel text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><b className="text-base font-medium">{o.order_number}</b> · {inr(o.total)} · <span className="opacity-70">{o.payment_method === 'cod' ? 'Cash on delivery' : 'Online'} ({o.payment_status})</span><br /><span className="text-xs opacity-60">{fmtDate(o.created_at, true)}</span></div>
            <div className="flex items-center gap-2"><span className={`st ${stCls(o.status)}`}>{nice(o.status)}</span>
              <select aria-label={`Change status of ${o.order_number}`} className="field !min-h-[38px] w-auto" value={o.status} onChange={e => setStatus(o, e.target.value)}>{STATUS.map(s => <option key={s} value={s}>{nice(s)}</option>)}</select></div>
          </div>
          {o.needs_review && <p className="mt-2 rounded bg-[#fbe0dc] p-2 text-[#8a2a1a]">Stock shortfall on this paid order: refund it or restock the item.</p>}
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div><p className="text-xs uppercase tracking-wider opacity-60">Customer</p><p>{o.name}<br />{o.phone}<br />{o.email}</p></div>
            <div><p className="text-xs uppercase tracking-wider opacity-60">Ship to</p><p>{a.line1}<br />{a.city}, {a.state} {a.pin}</p></div>
            <div><p className="text-xs uppercase tracking-wider opacity-60">Items</p><ul>{o.order_items.map((i: any) => <li key={i.id}>{i.name} · {i.size} × {i.qty}</li>)}</ul>{o.coupon_code && <p className="text-xs opacity-70">Coupon {o.coupon_code} (−{inr(o.discount)})</p>}</div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-black/10 pt-3">
            <input className="field !min-h-[38px] min-w-[220px] flex-1" placeholder="Courier tracking link (shows to customer)" aria-label="Tracking link" value={track[o.id] ?? o.tracking_url ?? ''} onChange={e => setTrack({ ...track, [o.id]: e.target.value })} />
            <button className="chip" onClick={() => saveTrack(o)}>Save link</button>
            <Link className="chip" to={ap(`/invoice/${o.id}`)}><FileText size={15} />Invoice</Link>
            <a className="chip" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={15} />WhatsApp</a>
          </div></div> })}
  </>
}
