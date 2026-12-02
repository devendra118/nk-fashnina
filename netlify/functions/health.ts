// Open  https://YOUR-SITE/.netlify/functions/health  in a browser: it tells you what is set up and what is missing.
// It shows only yes/no answers, never any secret.
import { getStore } from '@netlify/blobs'
import { json, guard } from '../lib/guard'
const has = (k: string) => !!process.env[k]
export default guard('health', async () => {
  const problems: string[] = []; const out: any = { functions: 'working', time: new Date().toISOString() }
  const supaOn = has('SUPABASE_URL') && has('SUPABASE_SERVICE_ROLE_KEY')
  out.mode = supaOn ? 'supabase (database orders)' : 'basic (no database: orders saved in Netlify only)'
  if (has('SUPABASE_URL') !== has('SUPABASE_SERVICE_ROLE_KEY')) problems.push('Only one of SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY is set. Set both (Netlify → Site configuration → Environment variables).')
  if (supaOn) {
    const k = process.env.SUPABASE_SERVICE_ROLE_KEY!, u = String(process.env.SUPABASE_URL).replace(/\/+$/, '')
    out.supabase = { urlLooksRight: /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(u), reachable: false, orderFunctionInstalled: false, tablesFound: [] as string[] }
    if (!out.supabase.urlLooksRight) problems.push('SUPABASE_URL should look like https://abcdefgh.supabase.co (no /rest/v1 and no trailing slash).')
    try {
      const r = await fetch(`${u}/rest/v1/`, { headers: { apikey: k, authorization: `Bearer ${k}` } })
      if (r.status === 401 || r.status === 403) problems.push('Supabase rejected the key. SUPABASE_SERVICE_ROLE_KEY must be the "service_role" secret, not the "anon" key.')
      else if (!r.ok) problems.push(`Supabase answered with status ${r.status}. Check the project is not paused.`)
      else {
        out.supabase.reachable = true; const spec: any = await r.json().catch(() => ({})); const paths = Object.keys(spec.paths || {})
        out.supabase.orderFunctionInstalled = paths.includes('/rpc/create_order'); out.supabase.tablesFound = ['products', 'product_variants', 'orders', 'order_items', 'store_settings', 'profiles'].filter(t => paths.includes('/' + t))
        if (!out.supabase.orderFunctionInstalled) problems.push('The order function is missing in Supabase. Run supabase/schema.sql, then migration_002 → 005 in Supabase → SQL Editor, in order.')
        else if (out.supabase.tablesFound.length < 6) problems.push('Some Supabase tables are missing. Run supabase/schema.sql and the migrations in order.')
      }
    } catch { problems.push('Could not reach Supabase from the function. Check SUPABASE_URL for typos.') }
  } else {
    try { await getStore('orders').list(); out.orderStorage = 'working' } catch { out.orderStorage = 'NOT available'; problems.push('Netlify Blobs storage is not available, so orders cannot be saved. Connect Supabase (recommended) by setting SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.') }
  }
  out.onlinePayments = has('RAZORPAY_KEY_ID') && has('RAZORPAY_KEY_SECRET') ? 'keys present' : 'not set up (customers can still use Cash on Delivery)'
  out.webhookSecret = has('RAZORPAY_WEBHOOK_SECRET') ? 'present' : 'not set (needed only for online payments)'
  out.emails = has('RESEND_API_KEY') ? 'on' : 'off (orders still work, no email sent)'
  out.ownerEmail = has('OWNER_EMAIL') ? 'set' : 'not set (store email from the website settings is used)'
  out.problems = problems; out.verdict = problems.length ? 'FIX THE PROBLEMS ABOVE' : 'ALL GOOD: ordering should work'
  return json(out, 200)
})
