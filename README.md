# NK. fashnina storefront
React + Vite + TypeScript + Tailwind. Supabase + Razorpay + Netlify Functions. Runs on sample data until Supabase env vars are set.

## Run
`npm install` · `npm run dev` · `npm run build`

## Edit
- Brand, WhatsApp number, social links: `src/config/store.ts`
- Products: `src/data/products.ts` (replace `ph(...)` placeholders with real image imports from `src/assets/products/`)
- Collections / categories: `src/data/collections.ts`, `src/data/categories.ts`
- Colours / theme: CSS variables at the top of `src/index.css`
- Page copy: `src/pages/Home.tsx`, `src/pages/Info.tsx`

## Payments
`src/services/payment.ts` is a stub. Razorpay needs a server-side order and signature check (Netlify Function or Supabase Edge Function). Keys go in `.env` (see `.env.example`); never commit them.

## Deploy
Push to GitHub, then on Netlify choose "Import from Git". `netlify.toml` already sets build `npm run build`, publish `dist` and SPA redirects.

## Supabase later
Replace function bodies in `src/services/productService.ts` (products, orders, customers) and `payment.ts`; UI is unchanged.

## Owner dashboard (admin.nkfashnina.in)
Separate site with its own login (code in `src/admin`).
Admin on its own subdomain (admin.nkfashnina.in). The customer site has no admin link; `/admin/*` on the store redirects to the admin subdomain. Setup:
1. Netlify → Site → Domain management → add domain alias `admin.nkfashnina.in` (same site, same deploy).
2. DNS: CNAME `admin` → `<your-site>.netlify.app` (or let Netlify DNS add it). HTTPS is automatic.
3. Netlify env vars: `VITE_ADMIN_HOST=admin.nkfashnina.in`, `VITE_STORE_URL=https://nkfashnina.in`, then redeploy.
4. Supabase → Authentication → URL Configuration → add `https://admin.nkfashnina.in/**` to Redirect URLs.
Before the custom domain is live: make a second Netlify site from the same repo with `VITE_ADMIN_ONLY=1` (+ `VITE_STORE_URL=https://<store>.netlify.app`); that site is admin-only.
`netlify/edge-functions/admin-noindex.ts` keeps the admin subdomain out of Google (noindex + robots Disallow).
Without these env vars (local dev / preview) the admin still works at `/admin`. Code: `src/admin/paths.ts`.
 Owner logs in with her Supabase account (role `admin`).
Without Supabase env vars it opens a DEMO with sample data so the dashboard can be previewed.
Pages: dashboard, products, orders, customers, invoices (print / save PDF), homepage banners, categories, coupons, settings.
Run `supabase/migration_004.sql` after the earlier SQL files.

## Backend (Netlify Functions)
`netlify/functions/`: `create-order` (re-prices cart server-side, creates Razorpay order, stores order in Netlify Blobs), `verify-payment` (HMAC signature check), `list-orders` (admin, needs `ADMIN_TOKEN`). Orders are viewed in the owner dashboard.
Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `ADMIN_TOKEN` in Netlify environment variables. Use Razorpay *test* keys first. Local testing: `npx netlify dev`.

### Emails, stock, webhook
- Stock: `remaining = stock in products.ts − units sold` (sold counts kept in Netlify Blobs). Raise `stock` in products.ts when new pieces are made.
- Emails via Resend (resend.com): set `RESEND_API_KEY`. `onboarding@resend.dev` only delivers to the Resend account owner; verify a domain to email customers.
- Webhook: add `razorpay-webhook` in Razorpay Dashboard (event `order.paid`) and set `RAZORPAY_WEBHOOK_SECRET`. It confirms payments even if the customer closes the browser.
