import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ap } from './paths'
import { adb, isSale, nice, stCls, fmtDate } from './db'
import { inr } from '../config/store'

function Count({ value, money = false }: { value: number; money?: boolean }) {
  const [n, setN] = useState(0); const raf = useRef(0)
  useEffect(() => { const st = performance.now(); const f = (now: number) => { const k = Math.min(1, (now - st) / 900); setN(Math.round(value * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf.current = requestAnimationFrame(f) }; raf.current = requestAnimationFrame(f); return () => cancelAnimationFrame(raf.current) }, [value])
  return <b>{money ? inr(n) : n.toLocaleString('en-IN')}</b>
}

export default function Dashboard() {
  const [orders, setO] = useState<any[] | null>(null); const [low, setLow] = useState<any[]>([]); const [grow, setGrow] = useState(false)
  useEffect(() => {
    adb.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(500).then(({ data }: any) => setO(data ?? []))
    adb.from('products').select('id,name,sku,product_variants(size,stock)').then(({ data }: any) => setLow((data ?? []).flatMap((p: any) => p.product_variants.filter((v: any) => v.stock <= 1).map((v: any) => ({ ...v, name: p.name }))).slice(0, 8)))
  }, [])
  useEffect(() => { if (orders) { const t = setTimeout(() => setGrow(true), 80); return () => clearTimeout(t) } }, [orders])
  if (!orders) return <p>Loading dashboard…</p>
  const sales = orders.filter(isSale)
  const revenue = sales.reduce((s, o) => s + Number(o.total), 0)
  const customers = new Set(sales.map(o => String(o.email).toLowerCase())).size
  const toShip = orders.filter(o => ['PAID', 'CONFIRMED', 'PROCESSING', 'PACKED'].includes(o.status)).length
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); return d })
  const perDay = days.map(d => sales.filter(o => { const c = new Date(o.created_at); return c >= d && c < new Date(d.getTime() + 864e5) }).reduce((s, o) => s + Number(o.total), 0))
  const peak = Math.max(1, ...perDay)
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="kicker">Welcome back</p><h1>Dashboard</h1></div><Link to={ap('/products')} className="btn btn-t">+ Add product</Link></div>
    <div className="cards mt-5">
      <div className="sc"><small>Total sales</small><Count value={revenue} money /></div>
      <div className="sc"><small>Orders</small><Count value={sales.length} /></div>
      <div className="sc"><small>Customers</small><Count value={customers} /></div>
      <Link to={ap('/orders')} className="sc"><small>To pack &amp; ship</small><Count value={toShip} /></Link>
    </div>
    <div className="grid gap-[14px] lg:grid-cols-[1.4fr_1fr]">
      <div className="apanel"><b className="font-medium">Sales in the last 7 days</b><p className="text-xs opacity-70">{inr(perDay.reduce((a, b) => a + b, 0))} total</p>
        <div className="chart" role="img" aria-label={`Daily sales: ${perDay.map(inr).join(', ')}`}>{perDay.map((v, i) => <div key={i} title={inr(v)}><i style={{ height: grow ? `${(v / peak) * 100}%` : 0 }} /><span>{days[i].toLocaleDateString('en-IN', { weekday: 'short' })}</span></div>)}</div></div>
      <div className="apanel"><b className="font-medium">Low stock</b>{!low.length ? <p className="mt-2 text-sm opacity-70">All sizes are stocked.</p> :
        <ul className="mt-2 space-y-2 text-sm">{low.map((v, i) => <li key={i} className="flex justify-between gap-2"><span>{v.name} · {v.size}</span><span className={`st ${v.stock === 0 ? 'bad' : 'wait'}`}>{v.stock === 0 ? 'Sold out' : `${v.stock} left`}</span></li>)}</ul>}
        <Link to={ap('/products')} className="mt-3 inline-block text-sm underline">Update stock</Link></div>
    </div>
    <div className="apanel"><div className="flex items-center justify-between"><b className="font-medium">Recent orders</b><Link to={ap('/orders')} className="text-sm underline">All orders</Link></div>
      {!orders.length ? <p className="mt-2 text-sm opacity-70">No orders yet. They will appear here as soon as customers check out.</p> :
        <div className="mt-2 overflow-x-auto"><table className="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody>
          {orders.slice(0, 6).map(o => <tr key={o.id}><td><Link className="underline" to={ap(`/orders?q=${o.order_number}`)}>{o.order_number}</Link></td><td>{o.name}</td><td>{fmtDate(o.created_at)}</td><td>{inr(o.total)}</td><td><span className={`st ${stCls(o.status)}`}>{nice(o.status)}</span></td></tr>)}</tbody></table></div>}</div>
  </>
}
