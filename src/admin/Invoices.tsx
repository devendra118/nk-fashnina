import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Printer, MessageCircle } from 'lucide-react'
import { ap } from './paths'
import { adb, isSale, nice, stCls, fmtDate } from './db'
import { inr, store } from '../config/store'

export const invoiceNo = (o: any) => 'INV-' + String(o.order_number).replace(/^NK-?/, '')

export default function Invoices() {
  const [orders, setO] = useState<any[] | null>(null); const [q, setQ] = useState('')
  useEffect(() => { adb.from('orders').select('id,order_number,name,email,total,status,payment_method,payment_status,created_at').order('created_at', { ascending: false }).limit(500).then(({ data }: any) => setO((data ?? []).filter(isSale))) }, [])
  const shown = (orders ?? []).filter(o => !q || [o.order_number, o.name, o.email, invoiceNo(o)].join(' ').toLowerCase().includes(q.toLowerCase()))
  return <>
    <h1>Invoices</h1><p className="text-sm opacity-70">One invoice per confirmed order. Open one to print it or save it as a PDF.</p>
    <div className="apanel"><input className="field" placeholder="Search invoice no., order no. or customer" aria-label="Search invoices" value={q} onChange={e => setQ(e.target.value)} />
      {!orders ? <p className="mt-3">Loading…</p> : !shown.length ? <p className="mt-3 text-sm opacity-70">No invoices yet. They appear once an order is paid or a COD order is confirmed.</p> :
        <div className="mt-3 overflow-x-auto"><table className="tbl"><thead><tr><th>Invoice</th><th>Order</th><th>Date</th><th>Customer</th><th>Amount</th><th>Status</th><th /></tr></thead><tbody>
          {shown.map(o => <tr key={o.id}><td>{invoiceNo(o)}</td><td>{o.order_number}</td><td>{fmtDate(o.created_at)}</td><td>{o.name}</td><td>{inr(o.total)}</td><td><span className={`st ${stCls(o.status)}`}>{nice(o.status)}</span></td>
            <td><Link className="underline" to={ap(`/invoice/${o.id}`)}>View / print</Link></td></tr>)}</tbody></table></div>}</div>
  </>
}

export function Invoice() {
  const { id } = useParams(); const [o, setO] = useState<any>(undefined)
  useEffect(() => { adb.from('orders').select('*, order_items(*)').eq('id', id).single().then(({ data }: any) => setO(data ?? null)) }, [id])
  if (o === undefined) return <p>Loading invoice…</p>
  if (!o) return <div className="apanel">Invoice not found. <Link className="underline" to={ap('/invoices')}>All invoices</Link></div>
  const a = o.shipping_address ?? {}; const paid = o.payment_status === 'paid'
  const wa = `https://wa.me/${String(o.phone).replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}?text=${encodeURIComponent(`Hello ${o.name}, here is the invoice ${invoiceNo(o)} for your NK. fashnina order ${o.order_number}. Total ${inr(o.total)}. Thank you for shopping with us!`)}`
  return <>
    <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2"><Link className="text-sm underline" to={ap('/invoices')}>← All invoices</Link>
      <div className="flex gap-2"><a className="btn btn-o" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={16} />Send on WhatsApp</a><button className="btn btn-t" onClick={() => window.print()}><Printer size={16} />Print / Save PDF</button></div></div>
    <article className="invoice" aria-label={`Invoice ${invoiceNo(o)}`}>
      <header className="flex flex-wrap justify-between gap-6 border-b border-[#e7dfd2] pb-6">
        <div><p className="logo !text-[32px]">NK<i>.</i> fashnina</p><p className="mt-1 whitespace-pre-line text-[13px] text-[#6b5d52]">{store.businessAddress}{'\n'}{store.email} · {store.phone}</p>{store.gstin && <p className="mt-1 text-[13px]">{store.tradeName} ({store.legalName})<br />GSTIN: <b className="font-medium">{store.gstin}</b></p>}</div>
        <div className="text-right"><h1 className="!text-[34px]">Invoice</h1><p className="text-[13px]">No. <b className="font-medium">{invoiceNo(o)}</b><br />Order {o.order_number}<br />Date {fmtDate(o.created_at)}</p>
          <span className={`st mt-2 ${paid ? 'ok' : 'wait'}`}>{paid ? 'Paid' : o.payment_method === 'cod' ? 'Cash on delivery: due' : 'Payment due'}</span></div>
      </header>
      <section className="grid gap-6 py-6 sm:grid-cols-2"><div><p className="text-xs uppercase tracking-wider text-[#8a7b6f]">Bill to / Ship to</p><p className="mt-1">{o.name}<br />{a.line1}<br />{a.city}, {a.state} {a.pin}<br />{a.country || 'India'}</p><p className="mt-1 text-[13px] text-[#6b5d52]">{o.phone} · {o.email}</p></div>
        <div className="sm:text-right"><p className="text-xs uppercase tracking-wider text-[#8a7b6f]">Payment</p><p className="mt-1">{o.payment_method === 'cod' ? 'Cash on delivery' : 'Online (Razorpay)'}</p></div></section>
      <table className="tbl"><thead><tr><th>#</th><th>Item</th><th>Size</th><th className="!text-right">Qty</th><th className="!text-right">Rate</th><th className="!text-right">Amount</th></tr></thead><tbody>
        {o.order_items.map((i: any, k: number) => <tr key={i.id}><td>{k + 1}</td><td>{i.name}{i.sku && <><br /><span className="text-xs text-[#8a7b6f]">{i.sku}</span></>}</td><td>{i.size}</td><td className="!text-right">{i.qty}</td><td className="!text-right">{inr(i.unit_price)}</td><td className="!text-right">{inr(Number(i.unit_price) * i.qty)}</td></tr>)}</tbody></table>
      <div className="ml-auto mt-4 max-w-[300px] space-y-1 text-[14px]">
        <p className="flex justify-between"><span>Subtotal</span>{inr(o.subtotal)}</p>
        {Number(o.discount) > 0 && <p className="flex justify-between"><span>Discount{o.coupon_code ? ` (${o.coupon_code})` : ''}</span>−{inr(o.discount)}</p>}
        <p className="flex justify-between"><span>Shipping</span>{Number(o.shipping_fee) ? inr(o.shipping_fee) : 'Free'}</p>
        <p className="flex justify-between border-t border-[#e7dfd2] pt-2 text-lg font-medium"><span>Total</span>{inr(o.total)}</p></div>
      <footer className="mt-10 border-t border-[#e7dfd2] pt-4 text-[12px] text-[#8a7b6f]"><p>Prices include applicable taxes. Thank you for shopping with {store.brandName}. Returns and exchanges as per our policy at {location.origin}/returns.</p><p className="mt-1">This is a computer-generated invoice.</p></footer>
    </article></>
}
