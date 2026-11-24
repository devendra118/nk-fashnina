import { Link } from 'react-router-dom'
import { products } from '../data/products'
import ProductCard from '../components/ProductCard'
import { useShop } from '../context/Shop'
import { useSeo } from '../lib/seo'
export default function Wishlist() {
  useSeo('Wishlist'); const { wish } = useShop(); const items = products.filter(p => wish.includes(p.id))
  if (!items.length) return <div className="wrap py-32 text-center"><h1 className="h2">Your wishlist is empty</h1><p className="sub">Tap the heart on any piece to save it here.</p><Link to="/shop" className="btn btn-t">Browse the shop</Link></div>
  return <div className="wrap !pt-10"><p className="kicker">Saved for later</p><h1 className="h2 mt-1">Wishlist</h1><p className="sub">{items.length} {items.length === 1 ? 'piece' : 'pieces'}</p><div className="pgrid">{items.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div></div>
}
