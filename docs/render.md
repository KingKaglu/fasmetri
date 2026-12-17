# fasmetri.ge on Render (free, no card)

Vercel Hobby paused the site and won't unpause by itself. The Cloudflare
Workers free plan allows 10 ms CPU per request, and our pages need 300-1100 ms.
Render's free web service runs the normal Node server (`next start`) with no
such limit. Checked by `.github/workflows/render-check.yml`: every main page
returns 200 against the real database.

## Setup (works from a phone, ~15 minutes)

1. **Merge the PR** `render` → `main` on GitHub.
2. **Render**: go to render.com, sign up with **GitHub** (no card), allow
   access to `KingKaglu/fasmetri`.
3. **New → Blueprint** → choose `fasmetri`. Render reads `render.yaml` and asks
   for the secret values:
   - `DATABASE_URL`: the Supabase **transaction pooler** URL (port **6543**):
     Supabase → project fasmetri-eu → Connect → Transaction pooler.
   - `CRON_SECRET`: the same value as the GitHub secret (the syncs use it to
     refresh the site).
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`: for /admin.
   - The rest (`RESEND_API_KEY`, VAPID keys, GA id) can stay empty for now.
4. Wait for the first deploy (~5 min). Open `https://fasmetri.onrender.com`.
5. **Domain**: in Render → fasmetri → Settings → Custom Domains → add
   `fasmetri.ge` and `www.fasmetri.ge`. Render shows what to point them to.
6. **Cloudflare DNS** (dash.cloudflare.com → fasmetri.ge → DNS):
   - delete the old Vercel **A / AAAA / CNAME** records for `fasmetri.ge` and
     `www` (keep MX / TXT);
   - add `CNAME fasmetri.ge → fasmetri.onrender.com` and
     `CNAME www → fasmetri.onrender.com`, **DNS only (grey cloud)** until
     Render shows the domains as verified.
7. Back in Render, click **Verify** next to both domains.

## Keeping it awake

The free instance sleeps after 15 minutes without traffic and takes ~1 minute
to wake. `.github/workflows/keep-awake.yml` pings `/api/health` every 10
minutes. 24/7 is ~720 h, inside the 750 free hours a month.

## Limits

- 512 MB RAM. The server's heap is capped at 400 MB (`startCommand`).
- Render may restart a free service at any time. The disk is ephemeral, so the
  ISR cache is rebuilt after a restart.
- The build peaked at ~900 MB on GitHub's runner. If Render's build runs out of
  memory, build in GitHub Actions and deploy the prebuilt app instead.
