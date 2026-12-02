import { useEffect, useRef, useState, Fragment } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import AutoRail from '../components/AutoRail'
import { Link } from 'react-router-dom'
import { store, inr, waLink, Banner } from '../config/store'
import { products } from '../data/products'
import { categories } from '../data/categories'
import { ph } from '../lib/img'
import ProductCard from '../components/ProductCard'
import { useSeo } from '../lib/seo'

/** "Prints, *patience* & heritage" → Prints, <em>patience</em> & heritage */
export const Rich = ({ text }: { text: string }) => <>{text.split(/(\*[^*]+\*)/g).map((s, i) => s.startsWith('*') && s.endsWith('*') ? <em key={i}>{s.slice(1, -1)}</em> : <Fragment key={i}>{s}</Fragment>)}</>

const Grid = ({ items }: { items: typeof products }) => <div className="pgrid">{items.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>

function Hero() {
  const fallback: Banner = { kicker: store.heroKicker, title: store.heroTitle, subtitle: store.tagline, ctaText: 'Shop new arrivals', ctaLink: '/shop', image: ph('hero', 0), active: true }
  const slides = (store.banners ?? []).filter(b => b && b.active && b.title)
  // Banners from Admin → Homepage banners win. Until some are added, the first slide is the usual hero and two extra slides keep the slider moving.
  const extra: Banner[] = [
    { kicker: 'Wedding season', title: 'Lehengas for your *big* day', subtitle: 'Embroidered, block-printed and finished by hand in Jaipur.', ctaText: 'Shop lehengas', ctaLink: '/shop/lehengas', image: ph('hero', 3), active: true },
    { kicker: 'Festive edit', title: 'Gota, zari & *colour*', subtitle: 'Anarkalis, sharara sets and sarees for every celebration.', ctaText: 'Shop festive', ctaLink: '/shop?occasion=Festive', image: ph('hero', 6), active: true },
  ]
  const list = slides.length ? slides : [fallback, ...extra]
  const [i, setI] = useState(0); const [hold, setHold] = useState(false); const touch = useRef(0)
  const go = (d: number) => setI(x => (x + d + list.length) % list.length)
  useEffect(() => { if (list.length < 2 || hold || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t = setInterval(() => setI(x => (x + 1) % list.length), 6000); return () => clearInterval(t) }, [list.length, hold, i])
  const b = list[i % list.length]
  const fresh = products.filter(p => p.newArrival).length
  const sale = categories.find(c => c.slug === 'sale')
  const link = (to: string, cls: string, text: string) => /^https?:/.test(to) ? <a className={cls} href={to}>{text}</a> : <Link className={cls} to={to}>{text}</Link>
  return <section className="hero" aria-roledescription="carousel" aria-label="Featured" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}
    onTouchStart={e => { touch.current = e.touches[0].clientX }} onTouchEnd={e => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1) }}>
    <div className="blob b1" /><div className="blob b2" />
    <div className="hero-grid" key={i}>
      <div className="hero-copy">
        <small>{b.kicker || store.heroKicker}</small>
        <h1><Rich text={b.title} /></h1>
        <p>{b.subtitle}</p>
        <div className="flex flex-wrap gap-2">{link(b.ctaLink || '/shop', 'btn btn-t', b.ctaText || 'Shop now')}{sale && <Link className="btn btn-o" to={`/shop/${sale.slug}`}>Sale</Link>}</div>
      </div>
      <div className="hero-art">
        <img src={b.image || ph('hero', i)} alt="" />
        {fresh > 0 && <div className="gc glass" style={{ left: 0, top: '18%' }}>{fresh} new pieces<b>This week</b></div>}
        <div className="gc glass" style={{ right: 0, bottom: '16%', animationDelay: '-3s' }}>Free shipping<b>over {inr(Number(store.freeShippingAbove))}</b></div>
      </div>
    </div>
    {list.length > 1 && <><button className="hero-arrow l" aria-label="Previous slide" onClick={() => go(-1)}><ChevronLeft size={22} /></button><button className="hero-arrow r" aria-label="Next slide" onClick={() => go(1)}><ChevronRight size={22} /></button></>}
    {list.length > 1 && <div className="hero-dots">{list.map((_, k) => <button key={k} className={k === i ? 'on' : ''} aria-label={`Show slide ${k + 1}`} aria-current={k === i} onClick={() => setI(k)} />)}</div>}
  </section>
}

export default function Home() {
  useSeo('', store.tagline)
  const newIn = products.filter(p => p.newArrival).slice(0, 4)
  const best = products.filter(p => p.bestSeller).slice(0, 4)
  const wa = waLink('Hello NK. fashnina, please add me to new-collection updates on WhatsApp.')
  return <div>
    <Hero />
    <div className="mq" aria-hidden="true"><div>{Array.from({ length: 6 }).flatMap((_, r) => ['Block print', 'Bandhani', 'Gota patti', 'Zari', 'Kalamkari'].map(t => <span key={r + t}>{t}</span>))}</div></div>

    <section className="wrap band rv"><h2 className="h2">Shop by category</h2><p className="sub">Five edits, all designed in Jaipur</p>
      <div className="tiles five">{categories.map((c, i) => <Link key={c.id} className="tile" to={`/shop/${c.slug}`}><img src={c.image || ph(c.name, i + 1)} alt="" loading="lazy" /><span className="glass">{c.name}</span></Link>)}</div></section>

    <section className="wrap" style={{ paddingTop: 0 }}><h2 className="h2 rv">New arrivals</h2><p className="sub rv">Fresh from the studio</p>
      <Grid items={newIn.length ? newIn : products.slice(0, 4)} />
      <p className="mt-8 text-center"><Link className="btn btn-o" to="/shop?sort=newest">View all</Link></p></section>

    {products.length > 2 && <section className="wrap rv" style={{ paddingTop: 0 }}><h2 className="h2">Trending now</h2><p className="sub">Keeps moving, tap or hover to pause</p>
      <AutoRail label="Trending pieces">{products.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</AutoRail></section>}

    <section className="wrap band alt rv" style={{ paddingTop: 54 }}><h2 className="h2">Shop by occasion</h2><p className="sub">Find the outfit for your next celebration</p>
      <div className="tiles">{['Wedding', 'Festive', 'Mehendi', 'Party'].map((t, i) => <Link key={t} className="tile" to={`/shop?occasion=${t}`}><img src={ph(t, i + 6)} alt="" loading="lazy" /><span className="glass">{t}</span></Link>)}</div></section>

    <section className="story"><div className="wrap"><img className="rv" src={ph('craft', 2)} alt="Block-printed fabric" loading="lazy" />
      <div className="rv"><p className="kicker" style={{ color: '#F0A27F' }}>The craft</p><h2 className="h2 mt-2">Made by hand, one piece at a time</h2>
        <p className="my-5 leading-8 opacity-90">Every outfit starts as a sketch in our Jaipur studio and passes through skilled artisans: block printers, bandhani tie-dyers and gota patti embroiderers. Replace this with the designer's own story.</p>
        <Link className="btn btn-light" to="/craft">Our craft</Link></div></div></section>

    {best.length > 0 && <section className="wrap band"><h2 className="h2 rv">Best sellers</h2><p className="sub rv">Loved by our customers</p><Grid items={best} /></section>}

    <div className="trust">
      <div className="rv"><b>Free shipping</b>Over {inr(Number(store.freeShippingAbove))}</div>
      <div className="rv"><b>Easy exchange</b>Size not right? Tell us</div>
      <div className="rv"><b>{store.codEnabled ? 'Cash on delivery' : 'Secure payment'}</b>{store.codEnabled ? 'Pay on arrival' : 'UPI, cards, net banking'}</div>
      <div className="rv"><b>WhatsApp help</b>Chat with the designer</div>
    </div>

    <section className="wrap rv text-center"><p className="kicker">{store.instagramHandle}</p><h2 className="h2 mt-2">Follow the studio</h2>
      <div className="mt-6 grid grid-cols-3 gap-2 md:grid-cols-6">{[0, 1, 2, 3, 4, 5].map(i => <a key={i} href={store.instagram} target="_blank" rel="noreferrer" className="tile !aspect-square" aria-label="Open Instagram"><img src={ph('insta', i + 3)} alt="" loading="lazy" /></a>)}</div>
      <div className="mt-8 flex flex-wrap justify-center gap-2"><a href={store.instagram} target="_blank" rel="noreferrer" className="btn btn-o">Follow on Instagram</a>{wa && <a href={wa} target="_blank" rel="noreferrer" className="btn btn-t">Get new-collection updates on WhatsApp</a>}</div></section>
  </div>
}
