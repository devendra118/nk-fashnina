import { getStore } from '@netlify/blobs'
import { products } from '../../src/data/products'
import { useSupabase, rpc, sb } from '../lib/supabase'
import { soldMap, finalize, mail } from '../lib/orders'
import { store as cfg } from '../../src/config/store'
import { json, guard, classify } from '../lib/guard'
const legacy = async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  let b: any; try { b = await req.json() } catch { return json({ error: 'Invalid request' }, 400) }
  const c = b.customer ?? {}
  for (const k of ['name', 'email', 'phone', 'address', 'city', 'state', 'pin', 'country']) if (!String(c[k] ?? '').trim()) return json({ error: `Missing ${k}` }, 400)
  if (!/^\d{6}$/.test(c.pin) || !/^\+?\d[\d\s-]{8,14}$/.test(c.phone) || !/^\S+@\S+\.\S+$/.test(c.email)) return json({ error: 'Check email, phone and PIN' }, 400)
  const method = ['upi', 'card', 'netbanking', 'cod'].includes(b.method) ? b.method : null
  if (!method || !Array.isArray(b.items) || !b.items.length || b.items.length > 30) return json({ error: 'Invalid order' }, 400)
  const sold = await soldMap(); let subtotal = 0; const items: any[] = []
  for (const it of b.items) {
    const p = products.find(x => x.id === it.id); const qty = Number(it.qty)
    if (!p || !p.sizes.includes(it.size) || !Number.isInteger(qty) || qty < 1 || qty > 10) return json({ error: 'Invalid item' }, 400)
    if (p.stock - (sold[p.id] ?? 0) < qty) return json({ error: `${p.name} is out of stock` }, 409)
    const price = p.salePrice ?? p.price; subtotal += price * qty; items.push({ id: p.id, name: p.name, size: it.size, qty, price })
  }
  const discount = String(b.coupon ?? '').toUpperCase() === 'WELCOME10' ? Math.round(subtotal * 0.1) : 0
  const shipping = subtotal >= cfg.freeShippingAbove ? 0 : cfg.shippingFee
  const total = subtotal - discount + shipping
  const orderId = 'NK-' + Date.now().toString(36).toUpperCase()
  const order: any = { orderId, createdAt: new Date().toISOString(), customer: c, items, subtotal, discount, shipping, total, method, status: method === 'cod' ? 'cod-placed' : 'payment-pending' }
  const db = getStore('orders')
  if (method === 'cod') { await db.setJSON(orderId, order); await finalize(order); return json({ orderId, cod: true }) }
  const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET
  if (!id || !secret) return json({ error: 'Online payment is not set up yet. Please choose Cash on Delivery or WhatsApp us.' }, 503)
  const r = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Basic ' + btoa(`${id}:${secret}`) }, body: JSON.stringify({ amount: total * 100, currency: 'INR', receipt: orderId }) })
  if (!r.ok) return json({ error: 'Payment provider error. Please try again.' }, 502)
  order.razorpayOrderId = (await r.json()).id; await db.setJSON(orderId, order)
  return json({ orderId, razorpayOrderId: order.razorpayOrderId, amount: total * 100, keyId: id })
}

const supa = async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  const b: any = await req.json().catch(() => null); if (!b) return json({ error: 'Invalid request' }, 400); const c = b.customer ?? {}
  for (const k of ['name', 'email', 'phone', 'address', 'city', 'state', 'pin', 'country']) if (!String(c[k] ?? '').trim()) return json({ error: `Missing ${k}` }, 400)
  if (!/^\d{6}$/.test(c.pin) || !/^\+?\d[\d\s-]{8,14}$/.test(c.phone) || !/^\S+@\S+\.\S+$/.test(c.email)) return json({ error: 'Check email, phone and PIN' }, 400)
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 30).map((i: any) => ({ product_id: i.id, size: i.size, qty: Number(i.qty) }))
  let uid: string | null = null; const tok = req.headers.get('authorization')?.replace('Bearer ', '')
  if (tok) { try { const u = await fetch(`${process.env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY!, authorization: 'Bearer ' + tok } }); if (u.ok) uid = (await u.json()).id } catch { /* could not check the login: order continues as a guest order */ } }
  let o: any
  try { o = await rpc('create_order', { p_cust: { name: c.name, email: c.email, phone: c.phone, address: { line1: c.address, city: c.city, state: c.state, pin: c.pin, country: c.country } }, p_items: items, p_coupon: b.coupon ?? '', p_method: b.method === 'cod' ? 'cod' : 'razorpay', p_user: uid }) }
  catch (e: any) { return json({ error: /unavailable|out_of_stock/.test(e.message) ? 'An item is no longer available in that size.' : e.message === 'cod_disabled' ? 'Cash on delivery is not available.' : 'Could not create order.', code: ['db_not_migrated', 'db_key', 'db_url', 'db_bad_response', 'db_unavailable'].includes(classify(e)) ? classify(e) : undefined }, ['db_not_migrated', 'db_key', 'db_url', 'db_bad_response', 'db_unavailable'].includes(classify(e)) ? 500 : 409) }
  const owner = process.env.OWNER_EMAIL || cfg.email
  if (b.method === 'cod') {
    try { await rpc('place_cod_order', { p_order: o.order_id }) } catch { return json({ error: 'An item just sold out. Please review your cart.' }, 409) }
    const esc = (v: unknown) => String(v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]!))
    await mail(owner, `New COD order ${o.order_number}`, `<p>${esc(o.order_number)}: Rs ${esc(o.total)}, ${esc(c.name)}, ${esc(c.phone)}</p>`)
    await mail(c.email, `Your NK. fashnina order ${o.order_number}`, `<p>Thank you, ${esc(c.name)}. We have received your cash-on-delivery order ${esc(o.order_number)} (Rs ${esc(o.total)}).</p><p>Questions? WhatsApp ${esc(cfg.phone)}.</p>`)
    return json({ orderId: o.order_number, cod: true })
  }
  const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET
  if (!id || !secret) return json({ error: 'Online payment is not set up yet. Please choose Cash on Delivery or WhatsApp us.' }, 503)
  const r = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Basic ' + btoa(`${id}:${secret}`) }, body: JSON.stringify({ amount: Math.round(o.total * 100), currency: 'INR', receipt: o.order_number }) })
  if (!r.ok) return json({ error: 'Payment provider error. Please try again.' }, 502)
  const rz = await r.json(); await sb(`orders?id=eq.${o.order_id}`, { method: 'PATCH', body: JSON.stringify({ razorpay_order_id: rz.id }) })
  return json({ orderId: o.order_number, razorpayOrderId: rz.id, amount: Math.round(o.total * 100), keyId: id })
}
export default guard('create-order', (req: Request) => (useSupabase() ? supa(req) : legacy(req)))
