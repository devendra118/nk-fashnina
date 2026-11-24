import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { inr, store } from '../config/store'
import { useShop } from '../context/Shop'
import { useSeo } from '../lib/seo'
export default function Cart() {
  useSeo('Your bag'); const { lines, setQty, setSize, subtotal, discount, shipping, total, coupon, setCoupon } = useShop()
  if (!lines.length) return <div className="wrap py-32 text-center"><h1 className="h2">Your bag is empty</h1><p className="sub">Find something you love in the new collection.</p><Link to="/shop" className="btn btn-t">Start shopping</Link></div>
  const left = Math.max(0, Number(store.freeShippingAbove) - subtotal)
  return <div className="wrap grid gap-10 !pt-10 md:grid-cols-[1.4fr_1fr]">
    <div><h1 className="h2">Your bag</h1>
      <div className="mt-3 h-1.5 overflow-hidden rounded bg-line" aria-hidden="true"><div className="h-full rounded" style={{ width: `${Math.min(100, (subtotal / Number(store.freeShippingAbove)) * 100)}%`, background: 'linear-gradient(90deg,var(--terra),var(--terra2))', transition: 'width .6s' }} /></div>
      <p className="mt-2 text-sm text-muted">{left > 0 ? `Add ${inr(left)} more for free shipping` : 'You get free shipping'}</p>
      {lines.map((l: any) => <div key={l.id + l.size} className="flex gap-4 border-b border-line py-5"><Link to={`/product/${l.p.slug}`}><img src={l.p.images[0]} alt={l.p.name} className="h-32 w-24 rounded-md object-cover" /></Link>
        <div className="flex-1 text-sm"><Link to={`/product/${l.p.slug}`} className="text-base hover:text-terra">{l.p.name}</Link>
          <label className="mt-2 flex items-center gap-2">Size <select value={l.size} onChange={e => setSize(l.id, l.size, e.target.value)} className="field !min-h-[38px] w-24">{l.p.sizes.map((s: string) => <option key={s}>{s}</option>)}</select></label>
          <div className="mt-3 flex items-center gap-3"><button aria-label="Decrease quantity" className="chip !px-3" onClick={() => setQty(l.id, l.size, l.qty - 1)}><Minus size={14} /></button>{l.qty}<button aria-label="Increase quantity" className="chip !px-3" onClick={() => setQty(l.id, l.size, l.qty + 1)}><Plus size={14} /></button>
            <button className="ic ml-2" aria-label={`Remove ${l.p.name}`} onClick={() => setQty(l.id, l.size, 0)}><Trash2 size={16} /></button></div></div>
        <p className="text-sm">{inr((l.p.salePrice ?? l.p.price) * l.qty)}</p></div>)}</div>
    <aside className="panel h-fit text-sm md:sticky md:top-24"><h2 className="text-3xl">Summary</h2>
      <label className="lbl mt-4">Coupon code<input className="field uppercase" value={coupon} onChange={e => setCoupon(e.target.value)} placeholder="e.g. WELCOME10" /></label>
      <p className="mt-4 flex justify-between"><span>Subtotal</span>{inr(subtotal)}</p>{discount > 0 && <p className="flex justify-between text-terra"><span>Discount</span>−{inr(discount)}</p>}
      <p className="flex justify-between"><span>Shipping</span>{shipping ? inr(shipping) : 'Free'}</p><p className="mt-3 flex justify-between border-t border-line pt-3 text-lg"><span>Total</span>{inr(total)}</p>
      <p className="mt-1 text-xs text-muted">Final price and coupon are confirmed at checkout.</p>
      <Link to="/checkout" className="btn btn-t mt-5 w-full">Checkout</Link><Link to="/shop" className="mt-3 block text-center underline">Continue shopping</Link></aside></div>
}
