// Admin data access.
// - Supabase configured  → `adb` is the real Supabase client (RLS: admin only).
// - Not configured yet   → `adb` is an in-memory DEMO database with sample rows, so the
//   owner dashboard can be previewed. Demo changes live only in this browser tab.
import { sb } from '../lib/supabase'
import { products as sample } from '../data/products'
import { categories as sampleCats } from '../data/categories'
import { store } from '../config/store'

export const isDemo = !sb
type Row = Record<string, any>
const uid = () => (crypto as any).randomUUID?.() ?? 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36)

// ---------------------------------------------------------------- demo data
const SIZES = ['XS', 'S', 'M', 'L', 'XL']
function seed() {
  const categories: Row[] = sampleCats.map((c, i) => ({ id: uid(), slug: c.slug, name: c.name, sort_order: i + 1, active: true, image_url: null }))
  const catId = (n: string) => categories.find(c => c.name === n)?.id ?? null
  const products: Row[] = []; const variants: Row[] = []; const images: Row[] = []
  sample.forEach((p, i) => {
    const id = uid(); const sku = 'NK-' + String(i + 1).padStart(3, '0')
    products.push({ id, slug: p.slug, sku, name: p.name, category_id: catId(p.category), price: p.price, sale_price: p.salePrice, fabric: p.fabric, collection: p.collection, occasion: p.occasion, description: p.description, featured: p.featured, new_arrival: p.newArrival, best_seller: p.bestSeller, active: true, created_at: new Date(Date.now() - i * 864e5).toISOString() })
    const per = [0, 1, 1, 1, 0].map((x, k) => (p.stock === 0 ? 0 : x + ((i + k) % 3)))
    SIZES.forEach((s, k) => variants.push({ id: uid(), product_id: id, sku: `${sku}-${s}`, size: s, color: 'Ivory', stock: per[k], active: true }))
    p.images.forEach((url, k) => images.push({ id: uid(), product_id: id, url, sort_order: k, is_main: k === 0 }))
  })
  const people = [['Anjali Sharma', 'Jaipur', 'Rajasthan', '302017'], ['Ritu Mehta', 'Ahmedabad', 'Gujarat', '380015'], ['Pooja Kumawat', 'Jaipur', 'Rajasthan', '302021'], ['Neha Rathore', 'Udaipur', 'Rajasthan', '313001'], ['Simran Kaur', 'Delhi', 'Delhi', '110024'], ['Aditi Joshi', 'Pune', 'Maharashtra', '411004'], ['Kavya Iyer', 'Bengaluru', 'Karnataka', '560038'], ['Meera Agarwal', 'Kolkata', 'West Bengal', '700019']]
  const profiles: Row[] = people.slice(0, 6).map(([n], i) => ({ id: uid(), full_name: n, phone: null, role: 'customer', created_at: new Date(Date.now() - (40 - i * 5) * 864e5).toISOString() }))
  const flow = ['DELIVERED', 'DELIVERED', 'SHIPPED', 'PACKED', 'CONFIRMED', 'PAID', 'PROCESSING', 'DELIVERED', 'CANCELLED', 'OUT_FOR_DELIVERY', 'PAID', 'CONFIRMED', 'DELIVERED', 'PAYMENT_PENDING']
  const orders: Row[] = []; const items: Row[] = []
  flow.forEach((status, i) => {
    const [name, city, state, pin] = people[i % people.length]; const p1 = products[i % products.length], p2 = products[(i * 3 + 1) % products.length]
    const lines: [Row, number][] = i % 3 === 0 ? [[p1, 1], [p2, 1]] : [[p1, 1 + (i % 2)]]
    const id = uid(); const sub = lines.reduce((s, [p, q]) => s + Number(p.sale_price ?? p.price) * q, 0)
    const ship = sub >= Number(store.freeShippingAbove) ? 0 : Number(store.shippingFee); const disc = i === 4 ? Math.min(1500, Math.round(sub * 0.1)) : 0
    const cod = i % 4 === 1; const email = name.split(' ')[0].toLowerCase() + '@example.com'
    orders.push({ id, order_number: 'NK-' + (1040 - i), user_id: i % people.length < 6 ? profiles[i % people.length]?.id ?? null : null, name, email, phone: '98' + String(10000000 + i * 7919).slice(0, 8), shipping_address: { line1: `${12 + i}, Example Colony`, city, state, pin, country: 'India' }, subtotal: sub, discount: disc, shipping_fee: ship, total: sub - disc + ship, coupon_code: disc ? 'WELCOME10' : null, status, payment_method: cod ? 'cod' : 'razorpay', payment_status: cod ? (status === 'DELIVERED' ? 'paid' : 'unpaid') : status === 'PAYMENT_PENDING' || status === 'CANCELLED' ? 'unpaid' : 'paid', needs_review: false, tracking_url: ['SHIPPED', 'OUT_FOR_DELIVERY'].includes(status) ? 'https://www.indiapost.gov.in/' : null, created_at: new Date(Date.now() - (i * 0.8 + 0.2) * 864e5).toISOString() })
    lines.forEach(([p, q]) => items.push({ id: uid(), order_id: id, product_id: p.id, name: p.name, sku: p.sku + '-M', size: 'M', color: 'Ivory', qty: q, unit_price: Number(p.sale_price ?? p.price) }))
  })
  const coupons: Row[] = [{ id: uid(), code: 'WELCOME10', type: 'percent', value: 10, min_order: 1000, max_discount: 1500, expires_at: null, usage_limit: null, active: true }, { id: uid(), code: 'FESTIVE500', type: 'fixed', value: 500, min_order: 5000, max_discount: null, expires_at: null, usage_limit: 100, active: true }]
  const store_settings: Row[] = [['store_name', store.brandName], ['hero_kicker', store.heroKicker], ['hero_title', store.heroTitle], ['tagline', store.tagline], ['announcement', ''], ['contact_email', store.email], ['phone', store.phone], ['whatsapp', store.whatsapp], ['instagram', store.instagram], ['shipping_fee', store.shippingFee], ['free_shipping_above', store.freeShippingAbove], ['cod_enabled', true], ['business_address', store.businessAddress], ['gstin', store.gstin], ['home_banners', []]].map(([key, value]) => ({ key, value, is_public: true }))
  return { categories, products, product_variants: variants, product_images: images, profiles, orders, order_items: items, order_status_history: [] as Row[], coupons, store_settings } as Record<string, Row[]>
}
let T: Record<string, Row[]> | null = null
const tables = () => (T ??= seed())
const JOINS: Record<string, Record<string, [string, string]>> = {
  products: { product_variants: ['product_variants', 'product_id'], product_images: ['product_images', 'product_id'] },
  orders: { order_items: ['order_items', 'order_id'] },
}
const KEYS: Record<string, string> = { store_settings: 'key' }

class Q implements PromiseLike<{ data: any; error: any }> {
  private op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select'; private payload: any; private conflict = 'id'
  private filters: [string, any][] = []; private one = false; private lim = 0; private ord: [string, boolean] | null = null
  constructor(private t: string) {}
  select(_c?: string) { return this }
  insert(v: any) { this.op = 'insert'; this.payload = v; return this }
  update(v: any) { this.op = 'update'; this.payload = v; return this }
  upsert(v: any, o?: { onConflict?: string }) { this.op = 'upsert'; this.payload = v; this.conflict = o?.onConflict ?? KEYS[this.t] ?? 'id'; return this }
  delete() { this.op = 'delete'; return this }
  eq(c: string, v: any) { this.filters.push([c, v]); return this }
  order(c: string, o?: { ascending?: boolean }) { this.ord = [c, o?.ascending !== false]; return this }
  limit(n: number) { this.lim = n; return this }
  single() { this.one = true; return this }
  private join(r: Row) { const j = JOINS[this.t]; if (!j) return { ...r }; const o: Row = { ...r }; for (const [k, [tb, fk]] of Object.entries(j)) o[k] = tables()[tb].filter(x => x[fk] === r.id).map(x => ({ ...x })); return o }
  private run() {
    const rows = (tables()[this.t] ??= []); const match = (r: Row) => this.filters.every(([c, v]) => r[c] === v)
    let out: Row[] = []
    if (this.op === 'select') out = rows.filter(match)
    if (this.op === 'insert') { const list = (Array.isArray(this.payload) ? this.payload : [this.payload]).map((r: Row) => ({ id: uid(), created_at: new Date().toISOString(), ...r })); rows.push(...list); out = list }
    if (this.op === 'update') { rows.filter(match).forEach(r => Object.assign(r, this.payload)); out = rows.filter(match) }
    if (this.op === 'upsert') { for (const r of Array.isArray(this.payload) ? this.payload : [this.payload]) { const ex = rows.find(x => x[this.conflict] === r[this.conflict]); if (ex) Object.assign(ex, r); else rows.push({ id: uid(), ...r }); out.push(ex ?? rows[rows.length - 1]) } }
    if (this.op === 'delete') { out = rows.filter(match); tables()[this.t] = rows.filter(r => !match(r)) }
    if (this.ord) { const [c, asc] = this.ord; out = [...out].sort((a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * (asc ? 1 : -1)) }
    if (this.lim) out = out.slice(0, this.lim)
    const data = out.map(r => this.join(r))
    return { data: this.one ? data[0] ?? null : data, error: this.one && !data.length && this.op === 'select' ? { message: 'Not found' } : null }
  }
  then<A = any, B = never>(ok?: ((v: { data: any; error: any }) => A | PromiseLike<A>) | null, bad?: ((e: any) => B | PromiseLike<B>) | null) {
    return new Promise<{ data: any; error: any }>(res => setTimeout(() => res(this.run()), 120)).then(ok, bad)
  }
}
const objectUrls: Record<string, string> = {}
const demo = {
  from: (t: string) => new Q(t),
  storage: { from: (_b: string) => ({
    upload: async (path: string, file: File) => { objectUrls[path] = URL.createObjectURL(file); return { data: { path }, error: null } },
    getPublicUrl: (path: string) => ({ data: { publicUrl: objectUrls[path] ?? '' } }),
  }) },
}
/** Use exactly like the Supabase client: `adb.from('orders').select('*')...` */
export const adb: any = sb ?? demo

// ---------------------------------------------------------------- shared helpers
export const STATUS = ['PAYMENT_PENDING', 'PAID', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED', 'REFUNDED']
export const nice = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^./, c => c.toUpperCase())
export const stCls = (s: string) => (['DELIVERED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'PAID'].includes(s) ? 'ok' : ['CANCELLED', 'REFUNDED', 'RETURNED', 'RETURN_REQUESTED'].includes(s) ? 'bad' : 'wait')
/** Orders that count as real sales (not abandoned / cancelled). */
export const isSale = (o: Row) => !['PAYMENT_PENDING', 'PENDING', 'CANCELLED', 'REFUNDED', 'RETURNED'].includes(o.status)
export const fmtDate = (d: string, time = false) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...(time ? { hour: 'numeric', minute: '2-digit' } : {}) })
export const DEMO_KEY = 'nk-admin-demo'
