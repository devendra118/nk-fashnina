import { getStore } from '@netlify/blobs'
import { useSupabase, rpc, sb } from '../lib/supabase'
import { finalize, notifyPaid } from '../lib/orders'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { guard } from '../lib/guard'
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json' } })
const legacy = async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  const b: any = await req.json().catch(() => ({})); const secret = process.env.RAZORPAY_KEY_SECRET
  if (!secret || !b.orderId) return json({ error: 'Invalid request' }, 400)
  const db = getStore('orders'); const order: any = await db.get(b.orderId, { type: 'json' })
  if (!order || order.razorpayOrderId !== b.razorpay_order_id) return json({ error: 'Order mismatch' }, 400)
  const expected = createHmac('sha256', secret).update(`${b.razorpay_order_id}|${b.razorpay_payment_id}`).digest('hex')
  const given = String(b.razorpay_signature ?? '')
  if (given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) return json({ error: 'Payment verification failed' }, 400)
  order.status = 'paid'; order.paymentId = b.razorpay_payment_id; await db.setJSON(b.orderId, order); await finalize(order)
  return json({ ok: true, orderId: b.orderId })
}

const supa = async (req: Request) => {
  const b: any = await req.json().catch(() => ({})); const secret = process.env.RAZORPAY_KEY_SECRET
  if (req.method !== 'POST' || !secret || !b.razorpay_order_id) return json({ error: 'Invalid request' }, 400)
  const exp = createHmac('sha256', secret).update(`${b.razorpay_order_id}|${b.razorpay_payment_id}`).digest('hex'); const given = String(b.razorpay_signature ?? '')
  if (given.length !== exp.length || !timingSafeEqual(Buffer.from(given), Buffer.from(exp))) return json({ error: 'Payment verification failed' }, 400)
  const rows = await sb(`orders?razorpay_order_id=eq.${encodeURIComponent(b.razorpay_order_id)}&select=id,order_number,total,name,email`)
  if (!rows?.length) return json({ error: 'Order not found' }, 404)
  let res: string; try { res = await rpc('confirm_order_payment', { p_order: rows[0].id, p_payment: b.razorpay_payment_id, p_amount: rows[0].total }) } catch { return json({ error: 'Could not confirm the payment' }, 500) }
  if (res === 'ok' || res === 'paid_stock_shortfall') await notifyPaid(rows[0], res)
  else if (res !== 'already_paid') return json({ error: 'Could not confirm the payment' }, 409)   // not_found / amount_mismatch: never tell the customer it worked
  return json({ ok: true, orderId: rows[0].order_number })
}
export default guard('verify-payment', (req: Request) => (useSupabase() ? supa(req) : legacy(req)))
