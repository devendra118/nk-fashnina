# How to put these changes on your live Netlify site

## 1. Check how your site is connected (Netlify → your site → Deploys)
- Says "Connected to GitHub …" → use **Way A** (best).
- Only shows "Manual deploy / drag and drop" → use **Way B**. WARNING: a site deployed by dragging the `dist` folder has **no functions**,
  so ordering shows "Something went wrong". Use Way A or Way C for ordering to work.

## Way A: GitHub + Netlify (automatic)
1. Unzip this project on your computer.
2. Open your GitHub repo → **Add file → Upload files** → drag the *contents* of the unzipped folder (src, netlify, supabase, public, index.html, package.json … everything) → **Commit changes**.
   (Or with git: copy the files over the repo folder, then `git add . && git commit -m "update" && git push`.)
3. Netlify starts a new deploy by itself. Watch it in **Deploys**. When it says **Published**, open the site and press Ctrl+Shift+R (hard refresh).
4. If the deploy shows **Failed**, open it → read the red lines → send them to me.

## Way C: Netlify CLI (from your computer)
    npm install            (once)
    npm install -g netlify-cli
    netlify login
    netlify link           (choose your site)
    netlify deploy --build --prod

## 2. Environment variables (Netlify → Site configuration → Environment variables)
| Name | What |
|---|---|
| VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY | Supabase → Project Settings → API (URL and **anon** key) |
| SUPABASE_URL | same URL as above |
| SUPABASE_SERVICE_ROLE_KEY | Supabase → API → **service_role** secret (never share it) |
| RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET | Razorpay dashboard (only for online payments) |
| RAZORPAY_WEBHOOK_SECRET | the secret you type when you add the webhook in Razorpay |
| RESEND_API_KEY, OWNER_EMAIL, FROM_EMAIL | for order emails (optional) |
After changing any variable: **Deploys → Trigger deploy → Deploy site**.

## 3. Supabase (once)
Supabase → SQL Editor → run, in order: schema.sql, migration_002 … migration_005.

## 4. Check everything in 10 seconds
Open `https://YOUR-SITE/.netlify/functions/health` . It says ALL GOOD, or lists exactly what is missing.
Then place one Cash-on-Delivery test order from the site and look at Admin → Orders.
