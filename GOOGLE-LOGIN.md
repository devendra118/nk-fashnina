# Turn on "Continue with Google" (one-time, about 10 minutes)
The button is already in the website (login + signup pages). It starts working once Google and Supabase are connected.

## 1. Google Cloud: create the login keys
1. Open https://console.cloud.google.com and sign in with the Google account you want to own this (e.g. designerneha088@gmail.com).
2. Top bar → project list → **New project** → name `NK fashnina` → Create.
3. Menu → **APIs & Services → OAuth consent screen** (or "Google Auth Platform"):
   - User type **External** → Create.
   - App name `NK. fashnina`, support email = your Gmail, developer contact = your Gmail → Save.
   - Under Audience / Publishing status click **Publish app** (otherwise only "test users" can log in).
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**, name `NK fashnina web`.
   - **Authorized JavaScript origins**: add `https://nk-fashnina.netlify.app` (and your own domain later, e.g. `https://nkfashnina.in`).
   - **Authorized redirect URIs**: add `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`
     (Supabase → Authentication → Providers → Google shows this exact "Callback URL": copy it from there).
   - Create. Copy the **Client ID** and **Client secret**.

## 2. Supabase: switch Google on
1. Supabase → **Authentication → Providers → Google** → Enable.
2. Paste Client ID and Client secret → Save.
3. Supabase → **Authentication → URL Configuration**:
   - **Site URL**: `https://nk-fashnina.netlify.app` (your main website address).
   - **Redirect URLs**: add `https://nk-fashnina.netlify.app/**` (and your own domain with `/**`, and the admin address if it is separate).

## 3. Test
Open the site → Log in → **Continue with Google** → choose an account → you land on **My account**.
Your owner account: if you log in with Google using the *same email* as your existing owner account, Supabase links them
and you stay the owner. A *new* Google email is a normal customer.

## If it fails
- "redirect_uri_mismatch" from Google → the Callback URL in step 1.4 does not match exactly the one shown in Supabase.
- Returns to the website but not logged in → add the website address to Redirect URLs (step 2.3).
- "provider is not enabled" → step 2.1/2.2 not saved.
