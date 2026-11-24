import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { Product } from '../data/products'
import { inr } from '../config/store'
import { useShop } from '../context/Shop'
import { useStock } from '../lib/stock'

export const Price = ({ p, big = false }: { p: Product; big?: boolean }) =>
  <p className={`pr ${big ? 'text-[22px]' : 'text-sm'}`}>{p.salePrice ? <><b>{inr(p.salePrice)}</b><s>{inr(p.price)}</s></> : inr(p.price)}</p>

export const off = (p: Product) => (p.salePrice ? Math.round((1 - p.salePrice / p.price) * 100) : 0)

export default function ProductCard({ p, i = 0 }: { p: Product; i?: number }) {
  const { wish, toggleWish, add, toast } = useShop(); const on = wish.includes(p.id); const remaining = useStock()
  const left = remaining(p); const pct = off(p)
  const quickSize = p.sizes.includes('M') ? 'M' : p.sizes[0]
  const quick = (e: React.MouseEvent) => { e.preventDefault(); if (!left) return toast('Sold out'); add(p.id, quickSize, 1, false); toast(`Added to bag · size ${quickSize}`) }
  return (
    <article className="card rv" style={{ transitionDelay: `${(i % 4) * 80}ms` }}>
      <Link to={`/product/${p.slug}`} className="ph" aria-label={p.name}>
        <img src={p.images[0]} alt={p.name} loading="lazy" />
        {p.images[1] && <img className="alt" src={p.images[1]} alt="" loading="lazy" />}
        {left === 0 ? <span className="tag dark">SOLD OUT</span> : pct > 0 ? <span className="tag">{pct}% OFF</span> : p.newArrival ? <span className="tag">NEW</span> : null}
        <button className="q" onClick={quick} disabled={!left} aria-label={`Quick add ${p.name}, size ${quickSize}`}>{left ? `Quick add · ${quickSize}` : 'Sold out'}</button>
      </Link>
      <button onClick={() => toggleWish(p.id)} aria-pressed={on} aria-label={on ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`} className={`hs ${on ? 'on' : ''}`} key={String(on)}>
        <Heart size={18} fill={on ? 'currentColor' : 'none'} />
      </button>
      <Link to={`/product/${p.slug}`}><h3>{p.name}</h3></Link>
      <Price p={p} />
    </article>)
}
