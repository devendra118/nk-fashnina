// Keeps the owner dashboard (admin.<domain>) out of Google: noindex header + a robots.txt that blocks everything.
// The customer site is untouched.
export default async (req: Request, ctx: { next: () => Promise<Response> }) => {
  const url = new URL(req.url)
  const isAdmin = url.hostname.startsWith('admin.') || url.hostname === (globalThis as any).Netlify?.env?.get?.('VITE_ADMIN_HOST')
  if (!isAdmin) return
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain' } })
  const res = await ctx.next()
  res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}
export const config = { path: '/*', excludedPath: ['/assets/*', '/.netlify/*'] }
