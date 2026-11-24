import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, MessageCircle } from 'lucide-react'
import { ap } from './paths'
import { adb, isSale, fmtDate } from './db'
import { inr } from '../config/store'

type C = { key: string; name: string; email: string; phone: string; city: string; orders: number; spent: number; last: string; registered: boolean }

export default function Customers() {
  const [orders, setO] = useState<any[] | null>(null); const [profiles, setP] = useState<any[]>([]); const [q, setQ] = useState(''); const [sort, setSort] = useState<'spent' | 'last' | 'orders'>('spent')
  useEffect(() => {
    adb.from('orders').select('id,user_id,name,email,phone,shipping_address,total,status,created_at').order('created_at', { ascending: false }).limit(2000).then(({ data }: any) => setO(data ?? []))
    adb.from('profiles').select('id,full_name,phone,role,created_at').then(({ data }: any) => setP((data ?? []).filter((p: any) => p.role !== 'admin')))
  }, [])
  const list = useMemo(() => {
    const m = new Map<string, C>()
    for (const o of orders ?? []) {
      const key = String(o.email || o.phone).toLowerCase(); const c = m.get(key) ?? { key, name: o.name, email: o.email, phone: o.phone, city: o.shipping_address?.city ?? '', orders: 0, spent: 0, last: o.created_at, registered: !!o.user_id }
      if (isSale(o)) { c.orders++; c.spent += Number(o.total) } if (o.created_at > c.last) c.last = o.created_at; c.registered ||= !!o.user_id; m.set(key, c)
    }
    return [...m.values()].filter(c => !q || [c.name, c.email, c.phone, c.city].join(' ').toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => sort === 'spent' ? b.spent - a.spent : sort === 'orders' ? b.orders - a.orders : b.last.localeCompare(a.last))
  }, [orders, q, sort])
  const exportCsv = () => {
    const rows = [['Name', 'Email', 'Phone', 'City', 'Orders', 'Total spent (INR)', 'Last order', 'Has account'], ...list.map(c => [c.name, c.email, c.phone, c.city, c.orders, c.spent, new Date(c.last).toISOString().slice(0, 10), c.registered ? 'Yes' : 'No'])]
    const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = `nk-customers-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
  }
  const repeat = list.filter(c => c.orders > 1).length
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1>Customers</h1><p className="text-sm opacity-70">Everyone who has ordered, grouped by email.</p></div><button className="btn btn-o" onClick={exportCsv} disabled={!list.length}><Download size={16} />Export CSV</button></div>
    <div className="cards mt-4">
      <div className="sc"><small>Customers</small><b>{list.length}</b></div>
      <div className="sc"><small>Repeat buyers</small><b>{repeat}</b></div>
      <div className="sc"><small>Registered accounts</small><b>{profiles.length}</b></div>
      <div className="sc"><small>Avg. spend</small><b>{inr(list.length ? Math.round(list.reduce((s, c) => s + c.spent, 0) / list.length) : 0)}</b></div>
    </div>
    <div className="apanel">
      <div className="flex flex-wrap gap-2"><input className="field min-w-[220px] flex-1" placeholder="Search name, email, phone or city" aria-label="Search customers" value={q} onChange={e => setQ(e.target.value)} />
        <select className="field w-auto" aria-label="Sort customers" value={sort} onChange={e => setSort(e.target.value as any)}><option value="spent">Top spenders</option><option value="orders">Most orders</option><option value="last">Most recent</option></select></div>
      {!orders ? <p className="mt-3">Loading…</p> : !list.length ? <p className="mt-3 text-sm opacity-70">No customers yet.</p> :
        <div className="mt-3 overflow-x-auto"><table className="tbl"><thead><tr><th>Customer</th><th>Contact</th><th>City</th><th>Orders</th><th>Spent</th><th>Last order</th><th /></tr></thead><tbody>
          {list.map(c => <tr key={c.key}><td>{c.name}{c.registered && <span className="st ok ml-2">Account</span>}</td><td>{c.email}<br /><span className="opacity-70">{c.phone}</span></td><td>{c.city}</td><td>{c.orders}</td><td>{inr(c.spent)}</td><td>{fmtDate(c.last)}</td>
            <td className="whitespace-nowrap"><Link className="mr-3 underline" to={ap(`/orders?q=${encodeURIComponent(c.email)}`)}>Orders</Link><a className="inline-flex items-center gap-1 underline" target="_blank" rel="noreferrer" href={`https://wa.me/${String(c.phone).replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}`}><MessageCircle size={14} />Chat</a></td></tr>)}
        </tbody></table></div>}</div>
  </>
}
