import { Link, useParams } from 'react-router-dom'
import { Mail, MapPin, MessageCircle, Phone, Instagram } from 'lucide-react'
import { collections } from '../data/collections'
import { products } from '../data/products'
import { store, waLink } from '../config/store'
import { useSeo } from '../lib/seo'
import { ph } from '../lib/img'
import Shop from './Shop'

const pages: Record<string, [string, string, string]> = {
  about: ['About NK. fashnina', 'Our story', 'A contemporary Indian designer label from Jaipur, rooted in block print, bandhani and gota patti. Replace this with the brand story in your own words.'],
  designer: ['The designer', 'Meet Neha', "Add the designer's biography, training, inspirations and recognition here."],
  craft: ['Craftsmanship', 'From sketch to silhouette', 'Every piece passes through skilled Jaipur artisans before it reaches you.'],
  wedding: ['Wedding edit', 'Bridal & wedding guest', 'Lehengas, sarees and suits for every function, from mehendi to reception. Custom sizing and colour changes are possible on request.'],
}
const craftSteps = ['Sketch to silhouette', 'Fabric selection', 'Block print & dye', 'Hand embroidery', 'Final finishing']
const faqs: [string, string][] = [
  ['How do I choose my size?', 'Every product page has a size guide with bust, waist and hip measurements. If you are between sizes, WhatsApp us your measurements and we will advise.'],
  ['Do you offer custom sizing or colours?', 'Yes, for most pieces. Message us on WhatsApp before ordering and we will confirm the timeline and any extra cost.'],
  ['When will my order arrive?', `Orders are dispatched in ${store.dispatchTime}. Delivery usually takes ${store.deliveryTime}.`],
  ['Is cash on delivery available?', 'Cash on delivery is available on eligible orders. You will see it as a payment option at checkout.'],
  ['Can I return or exchange?', `Yes, within ${store.returnDays} days of delivery for unworn pieces with tags. Customised pieces cannot be returned. See our returns policy for details.`],
]
export function Info({ k }: { k: string }) {
  if (k === 'faq') return <Faq />
  const [t, kick, b] = pages[k]; useSeo(t, b)
  return <div>
    <section className="hero"><div className="blob b1" /><div className="blob b2" /><div className="hero-grid !min-h-[46vh]"><div className="hero-copy"><small>{kick}</small><h1>{t}</h1><p>{b}</p>
      {k === 'wedding' && <Link to="/shop?occasion=Wedding" className="btn btn-t">Shop the wedding edit</Link>}{k === 'designer' && <Link to="/shop" className="btn btn-t">Shop her designs</Link>}</div>
      <div className="hero-art"><img src={ph(t, k.length)} alt="" /></div></div></section>
    {k === 'craft' && <section className="wrap"><ol className="tiles five">{craftSteps.map((s, i) => <li key={s} className="rv"><div className="tile"><img src={ph(s, i)} alt="" loading="lazy" /><span className="glass">{i + 1}. {s}</span></div></li>)}</ol></section>}
    {k !== 'craft' && <section className="wrap max-w-2xl rv"><p className="leading-8">Replace this section with real photos and words from the studio. Customers love seeing the hands and the process behind each piece.</p></section>}
  </div>
}
function Faq() {
  useSeo('FAQ', 'Answers about sizing, custom orders, delivery, cash on delivery and returns.'); const wa = waLink('Hello NK. fashnina, I have a question.')
  return <div className="wrap max-w-3xl !pt-10"><p className="kicker">Help</p><h1 className="h2 mt-1">Frequently asked questions</h1>
    <div className="mt-8 divide-y divide-line border-y border-line">{faqs.map(([q, a], i) => <details key={q} open={i === 0} className="py-4"><summary className="cursor-pointer font-serif text-2xl">{q}</summary><p className="mt-2 leading-7">{a}</p></details>)}</div>
    {wa && <a href={wa} target="_blank" rel="noreferrer" className="btn btn-t mt-8">Still have a question? WhatsApp us</a>}</div>
}
export function Contact() {
  useSeo('Contact', 'WhatsApp, call or email NK. fashnina in Jaipur.'); const wa = waLink('Hello NK. fashnina')
  const items = [[MessageCircle, 'WhatsApp', store.phone, wa], [Phone, 'Call', store.phone, store.phone ? `tel:${store.phone.replace(/\s/g, '')}` : ''], [Mail, 'Email', store.email, store.email ? `mailto:${store.email}` : ''], [Instagram, 'Instagram', store.instagramHandle, store.instagram], [MapPin, 'Studio', store.location, '']] as const
  return <div className="wrap max-w-4xl !pt-10"><p className="kicker">We reply fast</p><h1 className="h2 mt-1">Contact us</h1><p className="sub">For sizing help, custom orders or order questions, WhatsApp is quickest.</p>
    <div className="grid gap-3 sm:grid-cols-2">{items.filter(x => x[2]).map(([Ic, l, v, href]) => { const inner = <><Ic className="text-terra" /><span><b className="block font-medium">{l}</b>{v}</span></>
      return href ? <a key={l} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="panel flex items-center gap-4 transition hover:-translate-y-1 hover:shadow-lg">{inner}</a> : <div key={l} className="panel flex items-center gap-4">{inner}</div> })}</div></div>
}
export function Collections() {
  useSeo('Collections')
  return <div className="wrap !pt-10"><p className="kicker">Edits</p><h1 className="h2 mt-1">Collections</h1><p className="sub">Each edit tells a different story from the studio.</p>
    <div className="grid gap-6 md:grid-cols-3">{collections.map((c, i) => { const n = products.filter(p => c.products.includes(p.id)).length
      return <Link key={c.id} to={`/collections/${c.slug}`} className="card rv"><div className="ph"><img src={ph(c.name, i + 2)} alt="" loading="lazy" /></div><h2 className="mt-3 text-3xl">{c.name}</h2><p className="text-sm text-muted">{c.description} · {n} {n === 1 ? 'piece' : 'pieces'}</p></Link> })}</div></div>
}
export function Collection() {
  const { slug } = useParams(); const c = collections.find(x => x.slug === slug)
  if (!c) return <div className="wrap py-32 text-center"><h1 className="h2">Collection not found</h1><Link to="/collections" className="btn btn-o mt-6">All collections</Link></div>
  return <Shop collection={c.name.replace(/^The /, '')} />
}
export function NotFound() { useSeo('Page not found'); return <div className="wrap py-32 text-center"><p className="kicker">404</p><h1 className="h2 mt-2">Page not found</h1><p className="sub">The link may be old or mistyped.</p><Link to="/" className="btn btn-t">Back home</Link> <Link to="/shop" className="btn btn-o">Shop</Link></div> }

