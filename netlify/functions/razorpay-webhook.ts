import { getStore } from '@netlify/blobs'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { guard } from '../lib/guard'
import { useSupabase, rpc, sb } from '../lib/supabase'
import { finalize, notifyPaid } from '../lib/orders'
// Razorpay Dashboard > Webhooks: URL https://YOUR-SITE/.netlify/functions/razorpay-webhook, event "order.paid", set a secret.
export default guard('razorpay-webhook', async (req: Request) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET; const raw = await req.text()
  const sig = req.headers.get('x-razorpay-signature') ?? ''
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  if (!secret) return new Response('Not configured', { status: 503 })
  const exp = createHmac('sha256', secret).update(raw).digest('hex')
  if (sig.length !== exp.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(exp))) return new Response('Bad signature', { status: 400 })
  let ev: any; try { ev = JSON.parse(raw) } catch { return new Response('Bad payload', { status: 400 }) }
  if (ev.event === 'order.paid' && useSupabase()) {
    const rz = ev.payload?.order?.entity; const pay = ev.payload?.payment?.entity; const rows = rz ? await sb(`orders?razorpay_order_id=eq.${encodeURIComponent(rz.id)}&select=id,order_number,total,name,email`) : []
    if (rows?.length && pay?.id && rz.amount_paid === Math.round(rows[0].total * 100)) {
      try { const res = await rpc('confirm_order_payment', { p_order: rows[0].id, p_payment: pay.id, p_amount: rows[0].total }); if (res === 'ok' || res === 'paid_stock_shortfall') await notifyPaid(rows[0], res) }
      catch { return new Response('retry', { status: 500 }) }   // a non-2xx makes Razorpay retry the webhook
    }
    return new Response('ok')
  }
  if (ev.event === 'order.paid') {
    const rz = ev.payload?.order?.entity; const db = getStore('orders'); const order: any = rz?.receipt ? await db.get(rz.receipt, { type: 'json' }) : null
    if (order && order.razorpayOrderId === rz.id && rz.amount_paid === order.total * 100) { order.status = 'paid'; await db.setJSON(order.orderId, order); await finalize(order) }
  }
  return new Response('ok')
})
