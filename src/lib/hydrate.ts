import { products, Product } from '../data/products'
import { ph, setStock } from './img'
import { categories } from '../data/categories'
import { store } from '../config/store'
/** Store-settings keys (Supabase `store_settings`) → fields on `store`. Shared with the admin. */
export const SETTING_MAP: Record<string, string> = { store_name: 'brandName', hero_kicker: 'heroKicker', hero_title: 'heroTitle', tagline: 'tagline', announcement: 'announcement', contact_email: 'email', phone: 'phone', whatsapp: 'whatsapp', instagram: 'instagram', shipping_fee: 'shippingFee', free_shipping_above: 'freeShippingAbove', cod_enabled: 'codEnabled', business_address: 'businessAddress', gstin: 'gstin', home_banners: 'banners' }
export function applySettings(rows: { key: string; value: any }[]) {
  for (const x of rows ?? []) {
    const k = SETTING_MAP[x.key]; if (!k || x.value === null || x.value === undefined) continue
    if (x.key === 'home_banners') { if (Array.isArray(x.value)) (store as any).banners = x.value; continue }
    if (x.key === 'cod_enabled') { store.codEnabled = x.value === true || x.value === 'true'; continue }
    if (x.value === '' && !['announcement', 'gstin'].includes(x.key)) continue
    ;(store as any)[k] = ['shipping_fee', 'free_shipping_above'].includes(x.key) ? Number(x.value) : x.value
  }
}
// If Supabase env vars are set, replace the sample products with live database rows. Otherwise keep the samples.
export async function hydrateProducts() {
  try { const s = await fetch('/stock/index.json').then(r => (r.ok ? r.json() : [])); if (Array.isArray(s) && s.length) { setStock(s); products.forEach((p, i) => { p.images = [ph('', i * 2), ph('', i * 2 + 1)] }); categories.forEach((c, i) => { c.image = ph('', i * 3) }) } } catch { /* no stock photos */ }
  const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) return
  try {
    const st = await fetch(`${url}/rest/v1/store_settings?select=key,value`, { headers: { apikey: key, authorization: 'Bearer ' + key } }).then(r => (r.ok ? r.json() : [])).catch(() => [])
    applySettings(st)
    const ctl = new AbortController(); setTimeout(() => ctl.abort(), 4000)
    const r = await fetch(`${url}/rest/v1/products?active=eq.true&select=*,categories(name),product_images(url,sort_order),product_variants(size,color,stock,active)&order=created_at.desc`, { headers: { apikey: key, authorization: 'Bearer ' + key }, signal: ctl.signal })
    if (!r.ok) return; const rows = await r.json(); if (!rows.length) return
    const uniq = (a: any[]) => [...new Set(a.filter(Boolean))] as string[]
    const mapped: Product[] = rows.map((x: any, i: number) => {
      const vs = x.product_variants.filter((v: any) => v.active); const imgs = [...x.product_images].sort((a: any, b: any) => a.sort_order - b.sort_order).map((m: any) => m.url)
      return { id: x.id, slug: x.slug, name: x.name, description: x.description || x.short_description || '', price: Number(x.price), salePrice: x.sale_price ? Number(x.sale_price) : null, category: x.categories?.name || '', collection: x.collection || '', occasion: x.occasion || '', fabric: x.fabric || '',
        colors: uniq(vs.map((v: any) => v.color)), sizes: uniq(vs.map((v: any) => v.size)), images: imgs.length ? imgs : [ph('', i), ph('', i + 1)], stock: vs.reduce((s: number, v: any) => s + v.stock, 0), featured: x.featured, newArrival: x.new_arrival, bestSeller: !!x.best_seller }
    })
    products.splice(0, products.length, ...mapped)   // components read this same array
  } catch { /* keep sample products */ }
}
