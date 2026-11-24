import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { products } from '../data/products'
import { categories, occasions } from '../data/categories'
import ProductCard from '../components/ProductCard'
import { useSeo } from '../lib/seo'
import { inr } from '../config/store'
import { useReveal } from '../components/Layout'

export default function Shop({ collection }: { collection?: string }) {
  const { category } = useParams(); const [sp, setSp] = useSearchParams(); const [open, setOpen] = useState(false)
  const cat = categories.find(c => c.slug === category)
  const q = sp.get('q')?.toLowerCase().trim() ?? ''; const occ = sp.get('occasion') ?? ''; const sort = sp.get('sort') ?? 'featured'
  const size = sp.get('size') ?? '', color = sp.get('color') ?? '', fabric = sp.get('fabric') ?? '', col = sp.get('col') ?? ''
  const priceOf = (p: typeof products[0]) => p.salePrice ?? p.price
  const ceiling = Math.max(5000, Math.ceil(Math.max(0, ...products.map(priceOf)) / 1000) * 1000)
  const maxPrice = Number(sp.get('max') ?? 0); const inStock = sp.get('stock') === '1'
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }) }
  const isSale = cat?.slug === 'sale'
  const list = useMemo(() => {
    let l = products.filter(p => (!cat || (isSale ? !!p.salePrice : p.category === cat.name)) && (!collection || p.collection === collection) && (!occ || p.occasion === occ) && (!size || p.sizes.includes(size)) && (!color || p.colors.includes(color)) && (!fabric || p.fabric === fabric) && (!col || p.collection === col) && (!maxPrice || priceOf(p) <= maxPrice) && (!inStock || p.stock > 0) && (!q || [p.name, p.category, p.fabric, p.collection, p.occasion].join(' ').toLowerCase().includes(q)))
    if (sort === 'low') l = [...l].sort((a, b) => priceOf(a) - priceOf(b)); if (sort === 'high') l = [...l].sort((a, b) => priceOf(b) - priceOf(a))
    if (sort === 'newest') l = [...l].sort((a, b) => +b.newArrival - +a.newArrival); if (sort === 'best') l = [...l].sort((a, b) => +b.bestSeller - +a.bestSeller)
    return l
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, collection, occ, size, color, fabric, col, maxPrice, inStock, q, sort])
  const title = q ? `Results for “${sp.get('q')}”` : cat?.name ?? collection ?? 'New in'
  useSeo(q ? 'Search' : title, `Shop ${title} by NK. fashnina, designer Indian wear from Jaipur.`)
  useReveal(list.length + sp.toString())
  const uniq = (f: (p: typeof products[0]) => string[]) => [...new Set(products.flatMap(f))].filter(Boolean)
  const active = [occ && ['occasion', occ], size && ['size', `Size ${size}`], color && ['color', color], fabric && ['fabric', fabric], col && ['col', col], maxPrice && ['max', `Under ${inr(maxPrice)}`], inStock && ['stock', 'In stock']].filter(Boolean) as [string, string][]
  const Chips = ({ k, v, opts }: { k: string; v: string; opts: string[] }) => <div className="flex flex-wrap gap-2">{opts.map(o => <button key={o} className={`chip ${v === o ? 'on' : ''}`} aria-pressed={v === o} onClick={() => set(k, v === o ? '' : o)}>{o}</button>)}</div>
  const Filters = <div className="space-y-6 text-sm">
    <div><p className="mb-2 font-medium">Occasion</p><Chips k="occasion" v={occ} opts={occasions} /></div>
    <div><p className="mb-2 font-medium">Size</p><Chips k="size" v={size} opts={uniq(x => x.sizes)} /></div>
    <label className="lbl"><span className="font-medium">Max price {maxPrice ? `· ${inr(maxPrice)}` : '· Any'}</span>
      <input type="range" min={1000} max={ceiling} step={500} value={maxPrice || ceiling} onChange={e => set('max', Number(e.target.value) >= ceiling ? '' : e.target.value)} className="mt-2 w-full" style={{ accentColor: 'var(--terra)' }} /></label>
    {uniq(x => x.colors).length > 1 && <label className="lbl">Colour<select className="field" value={color} onChange={e => set('color', e.target.value)}><option value="">All</option>{uniq(x => x.colors).map(x => <option key={x}>{x}</option>)}</select></label>}
    <label className="lbl">Fabric<select className="field" value={fabric} onChange={e => set('fabric', e.target.value)}><option value="">All</option>{uniq(x => [x.fabric]).map(x => <option key={x}>{x}</option>)}</select></label>
    {!collection && <label className="lbl">Collection<select className="field" value={col} onChange={e => set('col', e.target.value)}><option value="">All</option>{uniq(x => [x.collection]).map(x => <option key={x}>{x}</option>)}</select></label>}
    <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={inStock} onChange={e => set('stock', e.target.checked ? '1' : '')} style={{ accentColor: 'var(--terra)' }} />In stock only</label>
  </div>
  return <div className="wrap !pt-10">
    <p className="kicker">{q ? 'Search' : isSale ? 'Limited time' : 'Shop'}</p>
    <h1 className="h2 mt-1">{title}</h1>
    {!collection && <div className="mt-5 flex gap-2 overflow-x-auto pb-1" role="navigation" aria-label="Categories">
      <Link to={'/shop' + (q ? `?q=${encodeURIComponent(q)}` : '')} className={`chip ${!cat ? 'on' : ''}`}>All</Link>
      {categories.map(c => <Link key={c.id} to={`/shop/${c.slug}`} className={`chip ${cat?.id === c.id ? 'on' : ''}`} style={c.slug === 'sale' && cat?.id !== c.id ? { color: 'var(--terra)' } : undefined}>{c.name}</Link>)}</div>}
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
      <div className="flex items-center gap-3"><button className="chip md:hidden" onClick={() => setOpen(true)} aria-expanded={open}><SlidersHorizontal size={16} />Filters{active.length ? ` (${active.length})` : ''}</button><p className="text-sm text-muted" aria-live="polite">{list.length} {list.length === 1 ? 'piece' : 'pieces'}</p></div>
      <label className="flex items-center gap-2 text-sm">Sort<select className="field !min-h-[40px] w-auto" value={sort} onChange={e => set('sort', e.target.value)}><option value="featured">Featured</option><option value="newest">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="best">Best selling</option></select></label>
    </div>
    {active.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{active.map(([k, l]) => <button key={k} className="chip on" onClick={() => set(k, '')} aria-label={`Remove filter ${l}`}>{l}<X size={14} /></button>)}<button className="text-sm underline" onClick={() => setSp(new URLSearchParams(q ? { q } : {}), { replace: true })}>Clear all</button></div>}
    {open && <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Filters"><div className="drawer-bg" onClick={() => setOpen(false)} />
      <aside className="drawer overflow-y-auto"><div className="mb-5 flex items-center justify-between"><h2 className="text-3xl">Filters</h2><button className="ic" aria-label="Close filters" onClick={() => setOpen(false)}><X /></button></div>{Filters}<button className="btn btn-t mt-8 w-full" onClick={() => setOpen(false)}>Show {list.length} pieces</button></aside></div>}
    <div className="mt-8 grid gap-10 md:grid-cols-[230px_1fr]"><aside className="hidden md:block" aria-label="Filters">{Filters}</aside>
      {list.length ? <div className="pgrid three">{list.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>
        : <div className="panel h-fit text-center"><p className="font-serif text-2xl">No pieces match</p><p className="mt-1 text-sm text-muted">Try clearing a filter or searching a different word.</p><Link to="/shop" className="btn btn-o mt-4">See everything</Link></div>}</div></div>
}
