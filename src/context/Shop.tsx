import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react'
import { products } from '../data/products'
import { store } from '../config/store'
type Line = { id: string; size: string; qty: number }
const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d } catch { return d } }
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage blocked */ } }
const Ctx = createContext<any>(null)
export const useShop = () => useContext(Ctx)
export function ShopProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Line[]>(() => load('nk-cart', []))
  const [wish, setWish] = useState<string[]>(() => load('nk-wish', []))
  const [drawer, setDrawer] = useState(false)
  const [coupon, setCoupon] = useState('')
  const [toastMsg, setToastMsg] = useState(''); const [toastOn, setToastOn] = useState(false); const tRef = useRef<number>()
  useEffect(() => save('nk-cart', cart), [cart])
  useEffect(() => save('nk-wish', wish), [wish])
  const toast = useCallback((m: string) => { setToastMsg(m); setToastOn(true); window.clearTimeout(tRef.current); tRef.current = window.setTimeout(() => setToastOn(false), 1800) }, [])
  const add = (id: string, size: string, qty = 1, openDrawer = true) => {
    setCart(c => { const l = c.find(x => x.id === id && x.size === size); return l ? c.map(x => (x === l ? { ...x, qty: x.qty + qty } : x)) : [...c, { id, size, qty }] })
    if (openDrawer) setDrawer(true); else toast('Added to bag')
  }
  const setQty = (id: string, size: string, qty: number) => setCart(c => (qty < 1 ? c.filter(x => !(x.id === id && x.size === size)) : c.map(x => (x.id === id && x.size === size ? { ...x, qty } : x))))
  const setSize = (id: string, from: string, to: string) => setCart(c => c.map(x => (x.id === id && x.size === from ? { ...x, size: to } : x)))
  const toggleWish = (id: string) => setWish(w => { const on = w.includes(id); toast(on ? 'Removed from wishlist' : 'Saved to wishlist'); return on ? w.filter(x => x !== id) : [...w, id] })
  const lines = cart.map(l => ({ ...l, p: products.find(p => p.id === l.id)! })).filter(l => l.p)
  const subtotal = lines.reduce((s, l) => s + (l.p.salePrice ?? l.p.price) * l.qty, 0)
  // Display only — the server re-prices and validates coupons (create_order RPC).
  const discount = coupon.trim().toUpperCase() === 'WELCOME10' && subtotal >= 1000 ? Math.min(1500, Math.round(subtotal * 0.1)) : 0
  const shipping = subtotal === 0 || subtotal >= Number(store.freeShippingAbove) ? 0 : Number(store.shippingFee)
  const total = subtotal - discount + shipping
  const count = cart.reduce((s, l) => s + l.qty, 0)
  return <Ctx.Provider value={{ lines, wish, add, setQty, setSize, toggleWish, drawer, setDrawer, coupon, setCoupon, subtotal, discount, shipping, total, count, clear: () => setCart([]), toast }}>
    {children}
    <div className={`toast ${toastOn ? 'on' : ''}`} role="status" aria-live="polite">{toastMsg}</div>
  </Ctx.Provider>
}
