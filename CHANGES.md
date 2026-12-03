# Changes in this update (add-ons only, no existing data removed)
- Logo: transparent versions in `public/` (logo-white.png, logo-badge.png, favicon.png, apple-touch-icon.png). Header + auth page use the logo tinted to the theme colour; footer + auth art use the white one. Admin untouched (logo to be added later).
- Header: visible Log in / Sign up (desktop) and account icon (mobile). Login + signup pages get the logo.
- Hero: auto-slider now has 3 default slides when no banners are set (Admin banners still win), arrows, swipe, pause on hover.
- New "Trending now" auto-scrolling product strip (pauses on hover/touch, respects reduced-motion).
- Scroll progress bar + back-to-top button.
- Gradients (soft page wash, heading accents, trust cards, panels), more hover effects.
- GST: `src/config/store.ts` now has gstin 08RWTPK5770D1ZN, legal + trade name; shown in footer, Terms page, invoices.
  An empty GSTIN saved in Admin no longer wipes it (src/lib/hydrate.ts).
Files touched: index.html, src/index.css, src/config/store.ts, src/lib/hydrate.ts, src/admin/db.ts, src/components/Layout.tsx,
src/components/AutoRail.tsx (new), src/pages/Home.tsx, src/pages/Auth.tsx, src/pages/Legal.tsx.
- Wow pass: darker warm background (--bg #EEDFC9 in src/index.css), drifting colour aurora, tinted section bands, gradient headings/buttons/marquee/footer, gradient glow frames on cards and tiles.

## Admin + backend fixes
- **Homepage banners page was a copy of the Products page.** Replaced with a real editor (add, edit, reorder, show/hide, photo upload, save). Homepage hero uses them.
- Products: editing a SKU no longer creates duplicate size rows; delete/toggle/photo-remove now show errors instead of failing silently.
- Orders: status/tracking/load errors are shown; tracking link must start with http(s).
- Settings: GSTIN field is pre-filled (08RWTPK5770D1ZN). Invoice shows trade + legal name.
- Login: no more brief "not an owner account" flash right after an owner signs in (role is loaded together with the user).
- Backend (netlify/functions): verify-payment no longer says "success" when Supabase rejects the payment (amount mismatch / unknown order);
  webhook now also emails owner + customer (so an order is not missed if the customer closes the tab) and asks Razorpay to retry on errors;
  customers get a confirmation email for COD and online orders; owner email falls back to the store email; invalid JSON returns 400, not a crash.
- **Run `supabase/migration_005.sql` once in Supabase → SQL Editor** (fills GSTIN, one-row-per-size index, order lookup index).

## "Something went wrong" when placing an order
- Every function now catches crashes, logs the real reason (Netlify → Logs → Functions) and returns a clear message with a short ref code
  (storage / db_not_migrated / db_key / db_url / db_unavailable / db_bad_response).
- New `/.netlify/functions/health` page: shows what is set up and what is missing (no secrets shown).
- A logged-in customer's order no longer fails if the login lookup fails; a Supabase hiccup no longer crashes the function.
- Website shows clear messages (no internet / ordering not switched on / try again) instead of "Something went wrong".
- See UPDATE-GUIDE.md for the step-by-step Netlify update.

## Security fix (important): run supabase/migration_006.sql
A logged-in customer could change their own profile `role` to `admin` through the Supabase API (the "own_upd" policy allowed it).
migration_006.sql limits website updates to full_name + phone and blocks any role change from the website.

## Continue with Google
- Login + signup pages: "Continue with Google" button (Supabase OAuth). Returns the customer to the page they came from (on-site paths only).
- Setup steps (Google Cloud + Supabase): GOOGLE-LOGIN.md.

## Login / signup page redesign (only this page)
- Light, soft blush-rose-lilac background, white rounded form card, plum text, larger and bolder type (labels 16px, fields 17px, medium weight),
  taller fields and buttons, clearer links and messages, smaller picture on phones so the form is reached faster.
- All CSS is scoped under `.auth` in src/index.css (section "LOGIN / SIGNUP PAGE ONLY"); no other page changed (checked pixel by pixel).
- Login and signup share one component, so both pages got the same look.
