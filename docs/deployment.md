# Staging deploy: Vercel, Render and Supabase

Web on Vercel, API on Render, database, sign-in and photos on Supabase. Do the steps in order: each one needs something from the one before. Keys are typed into the dashboards only. Never put them in git, chat or a screenshot.

## 1. Supabase (database)

Use a hosted project (create one if you have none; pick the region closest to your guests, for India `ap-south-1`, Mumbai).

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>   # asks for the database password
npx supabase migration list                          # what the hosted project already has
npx supabase db push                                 # applies the rest, including the photo bucket
```

Run `db push` before deploying a new API version: the API calls database functions that a migration creates.

`db push` does not run `supabase/seed.sql`, so no test data goes up. Never run `db reset` against the hosted project: it deletes everything.

From **Project settings, API keys** note the project URL, the public (anon or publishable) key and the service role (secret) key.

## 2. Render (API)

1. https://dashboard.render.com, **New, Blueprint**, connect the GitHub repository. Render reads `render.yaml`.
2. Fill in the values it asks for:
   - `SUPABASE_URL`: the project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: the service role (secret) key
   - `SUPABASE_JWT_SECRET`: leave empty unless the project still uses a shared JWT secret
   - `CORS_ORIGINS`: your web address (put a placeholder now, correct it after step 3)
   - `API_PROXY_SECRET`: a long random text (`python -c "import secrets; print(secrets.token_urlsafe(32))"`). Vercel gets the same value in step 3. Without it the reply limit can be skipped by calling the API directly; if the two differ, all guests are counted as one visitor
3. When it is live, `https://<your-api>.onrender.com/health` answers `{"status":"ok"}`.

## 3. Vercel (web)

1. https://vercel.com/new, import the repository.
2. **Root Directory:** `web`. Keep **Include source files outside of the Root Directory** switched on: the invitation designs live in `templates/`, beside `web/`.
3. Environment variables:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | the project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the public key (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) |
| `API_URL_INTERNAL` | the Render address from step 2 |
| `API_PROXY_SECRET` | the same text as on Render (no `NEXT_PUBLIC_` in front: it must stay on the server) |
| `NEXT_PUBLIC_SITE_URL` | the web address Vercel gives you, with `https://` and no slash at the end |
| `NEXT_PUBLIC_CONTACT_EMAIL` | a real support address, or leave unset |

4. Deploy. Vercel shows the address only after the first deploy: set `NEXT_PUBLIC_SITE_URL` then, and **redeploy** (`NEXT_PUBLIC_` values are fixed at build time).
5. Put the same address in Render's `CORS_ORIGINS`.
6. Set the function region near the database (Project settings, Functions; Mumbai is `bom1`).

Never give Vercel the service role key. The web app does not need it.

## 4. Google sign-in

Follow "Hosted Supabase (when you deploy)" in `google-login.md`: enable Google in Supabase, add the Supabase callback address to the Google client, and set Supabase's **Site URL** and **Redirect URLs** to the Vercel address. While the Google consent screen is in "Testing", only listed test users can sign in.

## 5. Check it

On a real phone, with the links opened from WhatsApp:

- [ ] Home page and templates load; each of the five designs opens in Preview
- [ ] Try a design, save, sign in with Google; the names and date are still there
- [ ] Add an event, publish, send yourself the link on WhatsApp; check the preview picture and title
- [ ] Open the link, reply without signing in, change the reply
- [ ] The host sees the reply; add a person to the guest list and match it
- [ ] Add a photo to "Our story" and see it on the invitation
- [ ] Take the invitation offline: the link stops working (the cached page can linger for a few minutes)

Then run the privacy probe against the hosted stack (`scripts/privacy-probe.mjs`, see `privacy-checklist.md`) with test accounts only.

## Limits of this staging setup

- A free Render service sleeps when idle, so the first request after a quiet spell is slow. Use an always-on plan before a real event.
- A free Supabase project can be paused after a period without use. Use a paid one before a real wedding.
- Vercel's free (Hobby) plan is for non-commercial use. Move to a paid plan before charging anyone.
- The limit on repeated replies is kept in the API's memory, so run one API instance.
