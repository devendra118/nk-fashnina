import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Lock } from 'lucide-react'
import { inr, store, waLink } from '../config/store'
import { useShop } from '../context/Shop'
import { useAuth } from '../context/Auth'
import { placeOrder, PaymentMethod } from '../services/payment'
import { useSeo } from '../lib/seo'

const fields: [string, string, string, string][] = [['name', 'Full name', 'text', 'name'], ['phone', 'Mobile number', 'tel', 'tel'], ['email', 'Email', 'email', 'email'], ['address', 'House no., street, area', 'text', 'street-address'], ['city', 'City', 'text', 'address-level2'], ['state', 'State', 'text', 'address-level1'], ['pin', 'PIN code', 'text', 'postal-code'], ['country', 'Country', 'text', 'country-name']]

export default function Checkout() {
  useSeo('Checkout'); const { lines, total, subtotal, discount, shipping, clear, coupon } = useShop(); const { user } = useAuth()
  const [busy, setBusy] = useState(false); const [srvErr, setSrvErr] = useState(''); const [f, setF] = useState<any>({ country: 'India', email: user?.email ?? '' })
  const [pay, setPay] = useState<PaymentMethod>(store.codEnabled ? 'cod' : 'upi'); const [errs, setErrs] = useState<any>({}); const [done, setDone] = useState('')
  if (done) return <div className="wrap max-w-xl py-24 text-center"><CheckCircle2 size={56} className="mx-auto text-terra" /><h1 className="h2 mt-4">Thank you!</h1><p className="mt-3">Your order <b className="font-medium">{done}</b> has been received. We'll confirm it shortly by email or WhatsApp.</p>
    <div className="mt-6 flex flex-wrap justify-center gap-2"><Link to="/shop" className="btn btn-t">Continue shopping</Link>{user && <Link to="/account" className="btn btn-o">View my orders</Link>}</div></div>
  if (!lines.length) return <div className="wrap py-32 text-center"><h1 className="h2">Nothing to check out</h1><Link to="/shop" className="btn btn-t mt-6">Browse the shop</Link></div>
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); const er: any = {}
    fields.forEach(([k, l]) => { if (!String(f[k] ?? '').trim()) er[k] = `Enter ${l.toLowerCase()}.` })
    if (f.pin && !/^\d{6}$/.test(f.pin.trim())) er.pin = 'PIN code must be 6 digits.'
    if (f.phone && !/^(\+?91[\s-]?)?[6-9]\d{9}$/.test(f.phone.replace(/\s/g, ''))) er.phone = 'Enter a valid 10-digit mobile number.'
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email.'
    setErrs(er); if (Object.keys(er).length) { document.querySelector<HTMLInputElement>(`[name="${Object.keys(er)[0]}"]`)?.focus(); return }
    setSrvErr(''); setBusy(true); const r = await placeOrder({ customer: f, items: lines.map((l: any) => ({ id: l.id, size: l.size, qty: l.qty })), coupon, method: pay }); setBusy(false)
    if (r.ok) { clear(); setDone(r.orderId!); window.scrollTo(0, 0) } else setSrvErr(r.error || 'Could not place order')
  }
  const methods: [PaymentMethod, string, string][] = [['upi', 'UPI', 'GPay, PhonePe, Paytm'], ['card', 'Card', 'Credit / debit'], ['netbanking', 'Net banking', 'All major banks'], ...(store.codEnabled ? [['cod', 'Cash on delivery', 'Pay when it arrives'] as [PaymentMethod, string, string]] : [])]
  const wa = waLink(`Hello NK. fashnina, I need help with checkout.`)
  return <form onSubmit={submit} noValidate className="wrap grid gap-10 !pt-10 md:grid-cols-[1.4fr_1fr]">
    <div><p className="kicker">Secure checkout</p><h1 className="h2 mt-1">Delivery details</h1>
      {!user && <p className="sub">Checking out as a guest. <Link to="/login?next=/checkout" className="underline">Log in</Link> to track this order in your account.</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{fields.map(([k, l, t, ac]) => <label key={k} className={`lbl ${k === 'address' ? 'sm:col-span-2' : ''}`}>{l}<input name={k} type={t} autoComplete={ac} inputMode={k === 'pin' || k === 'phone' ? 'numeric' : undefined} className="field" value={f[k] ?? ''} onChange={e => setF({ ...f, [k]: e.target.value })} aria-invalid={!!errs[k]} />{errs[k] && <span role="alert" className="err">{errs[k]}</span>}</label>)}</div>
      <fieldset className="mt-8"><legend className="text-3xl font-serif">Payment</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">{methods.map(([v, l, d]) => <label key={v} className={`panel flex cursor-pointer items-center gap-3 !p-4 transition ${pay === v ? '!border-terra' : ''}`}><input type="radio" name="pay" checked={pay === v} onChange={() => setPay(v)} style={{ accentColor: 'var(--terra)' }} /><span><b className="block font-medium">{l}</b><small className="text-muted">{d}</small></span></label>)}</div>
        <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Lock size={14} />Online payments are processed securely by Razorpay.</p></fieldset>
      <p className="mt-4 text-xs text-muted">By placing your order you agree to our <Link to="/terms" className="underline">Terms</Link>, <Link to="/privacy" className="underline">Privacy Policy</Link>, <Link to="/shipping" className="underline">Shipping</Link> and <Link to="/returns" className="underline">Returns</Link> policies.</p></div>
    <aside className="panel h-fit text-sm md:sticky md:top-24"><h2 className="text-3xl">Order summary</h2>
      {lines.map((l: any) => <div key={l.id + l.size} className="mt-3 flex gap-3"><img src={l.p.images[0]} alt="" className="h-16 w-12 rounded object-cover" /><span className="flex-1">{l.p.name}<br /><small className="text-muted">Size {l.size} × {l.qty}</small></span><span>{inr((l.p.salePrice ?? l.p.price) * l.qty)}</span></div>)}
      <p className="mt-4 flex justify-between border-t border-line pt-3"><span>Subtotal</span>{inr(subtotal)}</p>{discount > 0 && <p className="flex justify-between text-terra"><span>Discount ({coupon.toUpperCase()})</span>−{inr(discount)}</p>}
      <p className="flex justify-between"><span>Shipping</span>{shipping ? inr(shipping) : 'Free'}</p><p className="mt-2 flex justify-between border-t border-line pt-3 text-lg"><span>Total</span>{inr(total)}</p>
      {srvErr && <p role="alert" className="err mt-3">{srvErr}</p>}
      <button disabled={busy} className="btn btn-t mt-5 w-full">{busy ? 'Please wait…' : pay === 'cod' ? 'Place order' : `Pay ${inr(total)}`}</button>
      {wa && <a href={wa} target="_blank" rel="noreferrer" className="mt-3 block text-center underline">Need help? WhatsApp us</a>}</aside></form>
}
