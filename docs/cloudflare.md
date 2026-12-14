# fasmetri.ge on Cloudflare Workers

Moved off Vercel on 2026-12-14: the Hobby plan paused the site after crawlers
burned its CPU allowance. Cloudflare's free plan has no bandwidth bill, and the
site runs there through OpenNext (`@opennextjs/cloudflare`).

## What changed in the code

- `open-next.config.ts`, `wrangler.jsonc`: the Worker, with an R2 page cache,
  a D1 tag cache (for `/api/revalidate`) and a Durable Object queue, all within
  the free tiers.
- `src/lib/prisma.ts`: on Workers every request gets its own database client
  (Workers can't reuse a connection across requests). Scripts and `next dev`
  are unchanged.
- `next.config.ts`: with `DEPLOY_TARGET=cloudflare`, product images are served
  straight from the stores (no paid image resizing) and Vercel Analytics is off.
- Next 16.3.6 → 16.4.6: the adapter needs ≥ 16.4.5.
- `.github/workflows/cloudflare-deploy.yml`: builds on every push to
  `cloudflare`/`main`, reports the Worker size, deploys when allowed.

## One-time setup (about 15 minutes)

1. **Cloudflare account**: sign up free at dash.cloudflare.com.
2. **Add the domain**: *Add a domain* → `fasmetri.ge` → Free plan. Cloudflare
   shows two nameservers (`xxx.ns.cloudflare.com`).
3. **Point the domain at Cloudflare**: at the registrar where `fasmetri.ge`
   was bought, replace its nameservers with those two. It can take from a few
   minutes to 24 h. Cloudflare emails you when the domain is active.
4. **R2**: in the dashboard open *R2* once and enable it. It's free up to
   10 GB, but Cloudflare may ask for a card on file. Nothing is charged
   inside the free tier.
5. **API token**: *My Profile → API Tokens → Create Token →* template
   **Edit Cloudflare Workers**. Also add *Account → D1 → Edit* and
   *Account → Workers R2 Storage → Edit*. Copy the token.
6. **Account ID**: on the dashboard home page (right side), copy *Account ID*.
7. **GitHub secrets** (repo → Settings → Secrets and variables → Actions):
   - `CLOUDFLARE_API_TOKEN`: the token from step 5.
   - `CLOUDFLARE_ACCOUNT_ID`: from step 6.
   - `SITE_DATABASE_URL`: the database URL the site used on Vercel (Vercel →
     Project → Settings → Environment Variables → `DATABASE_URL`, the
     **transaction pooler**, port 6543). If missing, the workflow uses
     `EU_DATABASE_URL` with port 6543.
   - The site's other Vercel variables, if not already GitHub secrets:
     `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `CRON_SECRET`,
     `RESEND_API_KEY`, `ALERT_EMAIL_FROM`, `VAPID_PRIVATE_KEY`,
     `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_SUBJECT`, `NEXT_PUBLIC_GA_ID`, etc.
8. **Deploy**: Actions → *Cloudflare deploy* → *Run workflow* (branch
   `cloudflare`, deploy ✓). The first run creates the bucket and database.
9. **Attach the domain**: Workers & Pages → `fasmetri` → Settings → Domains &
   Routes → *Add* → Custom domain → `fasmetri.ge` (and `www.fasmetri.ge`).

Then <https://fasmetri.ge> serves from Cloudflare. The syncs keep calling
`https://fasmetri.ge/api/revalidate`, so nothing changes for them.

## Limits to know

- **Worker size**: Free plan max 3 MiB gzipped (Paid $5/month: 10 MiB). Every
  build prints the size in the run summary.
- **CPU**: Free plan allows 10 ms CPU per request. Cached pages (R2) cost
  almost nothing. A full product-page render may go over: the Paid plan
  allows 30 s.
- **Requests**: 100,000 a day free.

## Local

```bash
npm run cf:preview   # build + run the Worker locally (workerd)
npm run cf:deploy    # build + deploy from your machine (after `npx wrangler login`)
```
