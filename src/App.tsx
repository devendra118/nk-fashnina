import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import Cart from './pages/Cart'
import Wishlist from './pages/Wishlist'
import Checkout from './pages/Checkout'
import Legal from './pages/Legal'
import AuthPage from './pages/Auth'
import Account from './pages/Account'
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import AdminApp from './admin/AdminApp'
import { onAdminSite, adminHref } from './admin/paths'
import { NotFound, Info, Contact, Collections, Collection } from './pages/Info'

/** Customer website: every page has its own URL and shares the storefront layout. */
function Storefront() {
  return <Layout><Routes>
    <Route path="/" element={<Home />} /><Route path="/shop" element={<Shop />} /><Route path="/shop/:category" element={<Shop />} />
    <Route path="/search" element={<Shop />} /><Route path="/collections" element={<Collections />} /><Route path="/collections/:slug" element={<Collection />} />
    <Route path="/product/:slug" element={<Product />} /><Route path="/wishlist" element={<Wishlist />} /><Route path="/cart" element={<Cart />} /><Route path="/checkout" element={<Checkout />} />
    {['about', 'designer', 'craft', 'wedding', 'faq'].map(k => <Route key={k} path={'/' + k} element={<Info k={k} />} />)}
    {['privacy', 'terms', 'shipping', 'returns'].map(k => <Route key={k} path={'/' + k} element={<Legal k={k} />} />)}
    <Route path="/login" element={<AuthPage mode="login" />} /><Route path="/signup" element={<AuthPage mode="signup" />} /><Route path="/account" element={<Account />} /><Route path="/contact" element={<Contact />} />
    <Route path="*" element={<NotFound />} />
  </Routes></Layout>
}

/** Customer site: /admin/... is sent to the admin subdomain (when VITE_ADMIN_HOST is set). */
function ToAdminSite() {
  const { pathname, search } = useLocation()
  useEffect(() => { location.replace(adminHref(pathname.replace(/^\/admin/, '') + search)) }, [pathname, search])
  return <p className="wrap py-32 text-center">Opening the owner dashboard…</p>
}

/** The owner dashboard is a separate site: own layout, own login, no storefront header/footer.
 *  On admin.<domain> it is the whole site; elsewhere (dev / previews) it lives under /admin. See src/admin/paths.ts. */
export default function App() {
  if (onAdminSite) return <Routes><Route path="/*" element={<AdminApp />} /></Routes>
  return <Routes>
    <Route path="/admin/*" element={adminHref() ? <ToAdminSite /> : <AdminApp />} />
    <Route path="/*" element={<Storefront />} />
  </Routes>
}
