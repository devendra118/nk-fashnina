import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Heart, MessageCircle, Truck, RefreshCw, ShieldCheck } from 'lucide-react'
import { products } from '../data/products'
import { inr, store, waLink } from '../config/store'
import { useShop } from '../context/Shop'
import { useSeo } from '../lib/seo'
import { useStock } from '../lib/stock'
import ProductCard, { Price, off } from '../components/ProductCard'

export default function Product() {
  const { slug } = useParams(); const p = products.find(x => x.slug === slug); const { add, toggleWish, wish } = useShop(); const go = useNavigate(); const remaining = useStock()
  const [size, setSize] = useState(''); const [img, setImg] = useState(0); const [err, setErr] = useState(''); const [qty, setQty] = useState(1)
  useSeo(p?.name ?? 'Not found', p?.description, p && { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description, image: p.images[0]?.startsWith('http') ? p.images[0] : undefined, offers: { '@type': 'Offer', priceCurrency: store.currency, price: p.salePrice ?? p.price, availability: p.stock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' } })
  if (!p) return <div className="wrap py-32 text-center"><h1 className="h2">We couldn't find that piece</h1><Link to="/shop" className="btn btn-o mt-6">Back to shop</Link></div>
  const left = remaining(p); const pct = off(p); const liked = wish.includes(p.id)
  const need = () => { if (!size) { setErr('Choose a size to continue.'); document.getElementById('sizes')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return false } setErr(''); return true }
  const wa = waLink(`Hello NK. fashnina, I'd like to enquire about ${p.name}${size ? ` (size ${size})` : ''}: ${location.href}`)
  const related = products.filter(x => x.id !== p.id && (x.category === p.category || x.collection === p.collection)).slice(0, 4)
  return <>
    <div className="wrap grid gap-10 !pt-8 md:grid-cols-2">
      <div className="rv in">
        <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto md:hidden">{p.images.map((s, i) => <img key={i} src={s} alt={`${p.name}, photo ${i + 1}`} className="aspect-[4/5] w-[88%] shrink-0 snap-center rounded-md object-cover" />)}</div>
        <div className="ph hidden md:block">{pct > 0 && <span className="tag">{pct}% OFF</span>}<img src={p.images[img]} alt={p.name} /></div>
        <div className="mt-3 hidden gap-2 md:flex">{p.images.map((s, i) => <button key={i} onClick={() => setImg(i)} aria-label={`View photo ${i + 1}`} aria-pressed={i === img} className={`h-24 w-20 overflow-hidden rounded-md border-2 transition ${i === img ? 'border-terra' : 'border-transparent opacity-70 hover:opacity-100'}`}><img src={s} alt="" className="h-full w-full object-cover" /></button>)}</div>
      </div>
      <div className="max-w-lg">
        <nav className="text-xs text-muted" aria-label="Breadcrumb"><Link to="/shop" className="hover:text-terra">Shop</Link> / {p.category && <Link to={`/shop/${p.category.toLowerCase().replace(/ & /g, '-').replace(/ /g, '-')}`} className="hover:text-terra">{p.category}</Link>}</nav>
        <p className="kicker mt-4">{p.collection || p.category}</p>
        <h1 className="mt-2 text-[clamp(36px,5vw,52px)]">{p.name}</h1>
        <div className="mt-3"><Price p={p} big /></div>
        {pct > 0 && <p className="text-sm text-terra">You save {inr(p.price - (p.salePrice ?? p.price))}</p>}
        <p className="mt-1 text-sm">{left ? (left < 4 ? <span className="text-terra">Only {left} left</span> : 'In stock, ready to ship') : <span className="text-terra">Sold out. WhatsApp us to make one for you.</span>}</p>

        <fieldset id="sizes" className="mt-6"><legend className="mb-2 text-sm">Size {size && <b className="font-medium">: {size}</b>}</legend>
          <div className="sz">{p.sizes.map(s => <button key={s} aria-pressed={size === s} onClick={() => { setSize(s); setErr('') }} className={size === s ? 'on' : ''} disabled={!left}>{s}</button>)}</div>
          {err && <p role="alert" className="err">{err}</p>}</fieldset>
        <details className="mt-2 text-sm"><summary className="cursor-pointer underline">Size guide</summary>
          <table className="tbl mt-2"><thead><tr><th>Size</th><th>Bust (in)</th><th>Waist (in)</th><th>Hip (in)</th></tr></thead><tbody>{[['XS', 32, 26, 35], ['S', 34, 28, 37], ['M', 36, 30, 39], ['L', 38, 32, 41], ['XL', 40, 34, 43]].map(r => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table>
          <p className="mt-2 text-muted">Body measurements. Message us on WhatsApp for custom sizing.</p></details>

        <div className="mt-5 flex items-center gap-3 text-sm">Quantity <button aria-label="Decrease quantity" className="chip !px-3" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span aria-live="polite">{qty}</span><button aria-label="Increase quantity" className="chip !px-3" onClick={() => setQty(Math.min(10, qty + 1))}>+</button></div>
        <div className="mt-6 grid gap-2">
          <button disabled={left < 1} className="btn btn-t !min-h-[52px]" onClick={() => need() && add(p.id, size, qty)}>Add to bag</button>
          <div className="grid grid-cols-[1fr_auto] gap-2"><button disabled={left < 1} className="btn btn-o !min-h-[52px]" onClick={() => { if (need()) { add(p.id, size, qty, false); go('/checkout') } }}>Buy now</button>
            <button className={`btn btn-o !min-h-[52px] !px-4 ${liked ? '!text-terra' : ''}`} aria-pressed={liked} aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'} onClick={() => toggleWish(p.id)}><Heart size={18} fill={liked ? 'currentColor' : 'none'} /></button></div>
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="btn btn-o !min-h-[52px]"><MessageCircle size={16} />Enquire on WhatsApp</a>}
        </div>
        <ul className="mt-6 grid grid-cols-3 gap-2 text-center text-xs">
          <li className="panel !p-3"><Truck size={18} className="mx-auto mb-1 text-terra" />Free over {inr(Number(store.freeShippingAbove))}</li>
          <li className="panel !p-3"><RefreshCw size={18} className="mx-auto mb-1 text-terra" />{store.returnDays}-day exchange</li>
          <li className="panel !p-3"><ShieldCheck size={18} className="mx-auto mb-1 text-terra" />Secure payment</li></ul>
        <div className="mt-6 divide-y divide-line border-y border-line text-sm">
          <details open className="py-3"><summary className="cursor-pointer font-medium">Description</summary><p className="mt-2 leading-7">{p.description}</p></details>
          <details className="py-3"><summary className="cursor-pointer font-medium">Fabric &amp; care</summary><p className="mt-2">Fabric: {p.fabric || '—'}{p.colors.length ? ` · Colours: ${p.colors.join(', ')}` : ''}. Dry clean only.</p></details>
          <details className="py-3"><summary className="cursor-pointer font-medium">Shipping &amp; returns</summary><p className="mt-2">{store.shippingMessage} Dispatch in {store.dispatchTime}. <Link to="/returns" className="underline">Returns &amp; exchange policy</Link>.</p></details>
        </div>
      </div>
    </div>
    {related.length > 0 && <section className="wrap !pt-0"><h2 className="h2 rv">You may also like</h2><div className="pgrid mt-6">{related.map((r, i) => <ProductCard key={r.id} p={r} i={i} />)}</div></section>}
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line p-3 pr-20 md:hidden" style={{ background: 'var(--glass)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }}>
      <span className="text-sm">{inr(p.salePrice ?? p.price)}</span><button disabled={left < 1} className="btn btn-t flex-1 !min-h-[46px]" onClick={() => need() && add(p.id, size, qty)}>{size ? 'Add to bag' : 'Choose size'}</button></div>
  </>
}
