// Where the owner dashboard lives.
//
// Production (recommended): admin on its own subdomain, e.g. https://admin.nkfashnina.in
//   - Netlify: add admin.nkfashnina.in as a domain alias of the same site
//   - env var VITE_ADMIN_HOST=admin.nkfashnina.in  (and VITE_STORE_URL=https://nkfashnina.in)
//   → on admin.nkfashnina.in the dashboard is at "/", "/orders", "/login"…
//   → on the customer site, any /admin link is sent to the admin subdomain.
// Separate Netlify site without a custom domain yet: set VITE_ADMIN_ONLY=1 on that site.
// Local dev / previews (nothing set): dashboard stays at /admin on the same site.
const env = import.meta.env
export const ADMIN_HOST: string = env.VITE_ADMIN_HOST || ''
const host = typeof location !== 'undefined' ? location.hostname : ''
export const onAdminSite = env.VITE_ADMIN_ONLY === '1' || (ADMIN_HOST ? host === ADMIN_HOST : host.startsWith('admin.'))
/** Base path of admin routes on the current site. */
export const A = onAdminSite ? '' : '/admin'
/** Admin path, e.g. ap('/orders') → "/orders" on the admin subdomain, "/admin/orders" elsewhere. */
export const ap = (p = '') => A + p || '/'
const port = typeof location !== 'undefined' && location.port ? ':' + location.port : ''
/** Full URL of the admin site's path when it lives on another host (else ''). */
export const adminHref = (p = '') => (!onAdminSite && ADMIN_HOST ? `${typeof location !== 'undefined' ? location.protocol : 'https:'}//${ADMIN_HOST}${port}${p || '/'}` : '')
/** Customer website URL, used for "View store" from the admin. */
export const storeUrl: string = env.VITE_STORE_URL || (onAdminSite && host.startsWith('admin.') ? `${typeof location !== 'undefined' ? location.protocol : 'https:'}//${host.slice(6)}${port}/` : '/')
