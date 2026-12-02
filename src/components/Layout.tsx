import { useState, useLayoutEffect, useEffect, ReactNode } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { User, Heart, Menu, MessageCircle, Search, ShoppingBag, X, Minus, Plus, Instagram, ArrowUp } from 'lucide-react'
import { store, waLink, inr, announcement } from '../config/store'
import { categories } from '../data/categories'
import { useShop } from '../context/Shop'
import { useAuth } from '../context/Auth'

const more = [['Collections', '/collections'], ['Wedding', '/wedding'], ['Designer', '/designer'], ['Craft', '/craft'], ['About', '/about']]

/** Adds the scroll-reveal animation to every `.rv` element on the current page. */
export function useReveal(dep: unknown) {
  useLayoutEffect(() => {
    if (!('IntersectionObserver' in window)) { document.querySelectorAll('.rv').forEach(el => el.classList.add('in')); return }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.12 })
    const scan = () => document.querySelectorAll('.rv:not(.in)').forEach(el => io.observe(el))
    scan(); const t = window.setTimeout(scan, 400)
    return () => { io.disconnect(); window.clearTimeout(t) }
  }, [dep])
}

/** Thin gradient progress bar under the header + a back-to-top button that appears after scrolling. */
function ScrollUi() {
  const [pct, setPct] = useState(0); const [top, setTop] = useState(false)
  useEffect(() => {
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const h = document.documentElement.scrollHeight - innerHeight; setPct(h > 0 ? Math.min(100, (scrollY / h) * 100) : 0); setTop(scrollY > 700) }) }
    on(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', on); removeEventListener('resize', on) }
  }, [])
  return <>
    <div className="scroll-bar" aria-hidden="true"><i style={{ width: pct + '%' }} /></div>
    <button className={`to-top ${top ? 'on' : ''}`} aria-label="Back to top" tabIndex={top ? 0 : -1} onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}><ArrowUp size={20} /></button>
  </>
}

function CartDrawer() {
  const { drawer, setDrawer, lines, setQty, subtotal } = useShop()
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false); if (drawer) addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [drawer, setDrawer])
  if (!drawer) return null
  const left = Math.max(0, Number(store.freeShippingAbove) - subtotal)
  return <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping bag">
    <div className="drawer-bg" onClick={() => setDrawer(false)} />
    <aside className="drawer">
      <div className="flex items-center justify-between"><h2 className="text-3xl">Your bag</h2><button className="ic" aria-label="Close bag" onClick={() => setDrawer(false)}><X /></button></div>
      {lines.length > 0 && <p className="mt-2 text-sm text-muted">{left > 0 ? <>Add {inr(left)} more for <b className="font-medium text-terra">free shipping</b></> : <>You get <b className="font-medium text-terra">free shipping</b> 🎉</>}</p>}
      <div className="mt-5 flex-1 space-y-5 overflow-y-auto">
        {lines.length === 0 && <p>Your bag is empty. <Link className="underline" to="/shop" onClick={() => setDrawer(false)}>Browse the shop</Link></p>}
        {lines.map((l: any) => <div key={l.id + l.size} className="flex gap-4"><img src={l.p.images[0]} alt={l.p.name} className="h-28 w-[90px] rounded-md object-cover" />
          <div className="flex-1 text-sm"><p>{l.p.name}</p><p className="text-muted">Size {l.size}</p>
            <div className="mt-2 flex items-center gap-3"><button className="chip !min-h-[34px] !px-2.5" aria-label="Decrease quantity" onClick={() => setQty(l.id, l.size, l.qty - 1)}><Minus size={14} /></button>{l.qty}<button className="chip !min-h-[34px] !px-2.5" aria-label="Increase quantity" onClick={() => setQty(l.id, l.size, l.qty + 1)}><Plus size={14} /></button></div></div>
          <p className="text-sm">{inr((l.p.salePrice ?? l.p.price) * l.qty)}</p></div>)}
      </div>
      <p className="flex justify-between border-t border-line py-4"><span>Subtotal</span><span>{inr(subtotal)}</span></p>
      <Link to="/cart" onClick={() => setDrawer(false)} className="btn btn-o">View bag</Link>
      <Link to="/checkout" onClick={() => setDrawer(false)} className="btn btn-t mt-2">Checkout</Link>
    </aside></div>
}

export default function Layout({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false); const [q, setQ] = useState(''); const [searching, setSearching] = useState(false)
  const { wish, count } = useShop(); const { user } = useAuth(); const { pathname } = useLocation(); const go = useNavigate()
  const wa = waLink('Hello NK. fashnina, I would like help choosing an outfit.')
  useLayoutEffect(() => { window.scrollTo(0, 0); setMenu(false); setSearching(false) }, [pathname])
  useReveal(pathname)
  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [menu])
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (!q.trim()) return; go('/search?q=' + encodeURIComponent(q.trim())); setSearching(false); setMenu(false) }
  const [brand, dotRest] = [store.brandName.split('.')[0], store.brandName.includes('.') ? store.brandName.slice(store.brandName.indexOf('.') + 1) : '']
  const Logo = () => <Link to="/" className="logo logo-lock" aria-label={`${store.brandName} home`}><span className="logo-mark" role="img" aria-label="NK fashnina logo" /><span>{brand}{store.brandName.includes('.') && <i>.</i>}{dotRest}</span></Link>
  return <>
    <a href="#main" onClick={e => { e.preventDefault(); const m = document.getElementById('main'); m?.focus(); m?.scrollIntoView() }} className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[80] focus:rounded focus:bg-ivory focus:p-3">Skip to content</a>
    <div className="bar">{announcement()}</div>
    <header className="site-header">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-2 px-3 py-1.5 md:px-5">
        <div className="flex items-center gap-1"><button className="ic md:hidden" aria-label="Open menu" onClick={() => setMenu(true)}><Menu size={22} /></button><Logo /></div>
        <nav aria-label="Categories" className="hidden md:flex">
          <NavLink to="/shop" end className={({ isActive }) => `nav-a ${isActive ? 'active' : ''}`}>New in</NavLink>
          {categories.map(c => <NavLink key={c.id} to={`/shop/${c.slug}`} className={({ isActive }) => `nav-a ${c.slug === 'sale' ? 'sale' : ''} ${isActive ? 'active' : ''}`}>{c.name}</NavLink>)}
        </nav>
        <div className="flex items-center">
          <button className="ic" aria-label="Search" aria-expanded={searching} onClick={() => setSearching(s => !s)}><Search size={20} /></button>
          {user
            ? <Link to="/account" aria-label="My account" className="ic"><User size={20} /></Link>
            : <><Link to="/login" aria-label="Log in" className="ic md:hidden"><User size={20} /></Link>
              <Link to="/login" className="nav-a hidden !px-3 md:inline-block">Log in</Link>
              <Link to="/signup" className="btn btn-t btn-sm hidden md:inline-flex">Sign up</Link></>}
          <Link to="/wishlist" aria-label={`Wishlist (${wish.length})`} className="ic"><Heart size={20} />{wish.length > 0 && <span className="badge">{wish.length}</span>}</Link>
          <Link to="/cart" aria-label={`Bag (${count})`} className="ic"><ShoppingBag size={20} />{count > 0 && <span className="badge">{count}</span>}</Link>
        </div>
      </div>
      {searching && <form onSubmit={submit} role="search" className="pg border-t border-line px-4 py-3 md:px-8"><div className="mx-auto max-w-[1360px]"><input autoFocus className="field" value={q} onChange={e => setQ(e.target.value)} placeholder="Search lehengas, sarees, suits…" aria-label="Search products" /></div></form>}
    </header>

    {menu && <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="drawer-bg" onClick={() => setMenu(false)} />
      <aside className="drawer !left-0 !right-auto" style={{ animationName: 'slideL' }}>
        <div className="flex items-center justify-between"><Logo /><button className="ic" aria-label="Close menu" onClick={() => setMenu(false)}><X /></button></div>
        <form onSubmit={submit} role="search" className="mt-5"><input className="field" value={q} onChange={e => setQ(e.target.value)} placeholder="Search" aria-label="Search products" /></form>
        <nav className="mt-6 space-y-1 font-serif text-3xl" aria-label="Categories">
          <Link to="/shop" className="block py-1.5">New in</Link>
          {categories.map(c => <Link key={c.id} to={`/shop/${c.slug}`} className={`block py-1.5 ${c.slug === 'sale' ? 'text-terra' : ''}`}>{c.name}</Link>)}
        </nav>
        <nav className="mt-6 grid grid-cols-2 gap-2 text-sm" aria-label="More">{more.map(([n, to]) => <Link key={to} to={to} className="py-2">{n}</Link>)}<Link to={user ? '/account' : '/login'} className="py-2">{user ? 'My account' : 'Log in / Sign up'}</Link></nav>
      </aside></div>}
    <style>{'@keyframes slideL{from{transform:translateX(-100%)}}'}</style>
    <CartDrawer />
    <ScrollUi />
    <main id="main" tabIndex={-1} key={pathname} className="pg outline-none">{children}</main>
    <footer className="site-footer">
      <div className="mx-auto grid max-w-[1360px] gap-10 px-5 py-14 md:grid-cols-4">
        <div><img src="/logo-white.png" alt="NK fashnina: style in every thread" className="footer-logo" width="120" height="120" loading="lazy" /><p className="logo mt-3 text-[30px]">{brand}<i style={{ color: '#F0A27F', fontStyle: 'normal' }}>.</i>{dotRest}</p><p className="mt-2 text-sm opacity-70">{store.location}</p>
          {store.email && <a className="mt-1 block text-sm" href={`mailto:${store.email}`}>{store.email}</a>}{store.phone && <a className="block text-sm" href={`tel:${store.phone.replace(/\s/g, '')}`}>{store.phone}</a>}</div>
        <div className="space-y-2 text-sm"><p className="font-serif text-xl">Shop</p>{categories.map(c => <Link key={c.id} className="block" to={`/shop/${c.slug}`}>{c.name}</Link>)}</div>
        <div className="space-y-2 text-sm"><p className="font-serif text-xl">Customer care</p><Link className="block" to="/contact">Contact</Link><Link className="block" to="/faq">FAQ</Link><Link className="block" to="/shipping">Shipping</Link><Link className="block" to="/returns">Returns &amp; exchange</Link><Link className="block" to="/privacy">Privacy</Link><Link className="block" to="/terms">Terms</Link></div>
        <div className="space-y-2 text-sm"><p className="font-serif text-xl">The label</p>{more.map(([n, to]) => <Link key={to} className="block" to={to}>{n}</Link>)}
          <a className="mt-3 inline-flex items-center gap-2" href={store.instagram} target="_blank" rel="noreferrer"><Instagram size={16} />{store.instagramHandle}</a></div>
      </div>
      <div className="foot-bar border-t border-white/10 px-5 py-5 text-center text-xs opacity-70">© {new Date().getFullYear()} {store.brandName} · Designed &amp; handcrafted in Jaipur{store.gstin && <span className="mt-1 block">{store.tradeName} ({store.legalName}) · GSTIN {store.gstin}</span>}</div>
    </footer>
    {wa && <a href={wa} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" className="fixed bottom-5 right-5 z-30 grid h-14 w-14 place-items-center rounded-full text-white shadow-lg transition-transform hover:scale-110" style={{ background: 'linear-gradient(135deg,#25D366,#128C7E)' }}><MessageCircle /></a>}
  </>
}
