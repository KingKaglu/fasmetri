// OpenNext for Cloudflare Workers (moved off Vercel 2026-12-14).
// ISR pages (products: revalidate 3600 + on-demand /api/revalidate from every
// sync) need three pieces on Workers, all inside Cloudflare's free tiers:
//   - R2 incremental cache: the rendered pages
//   - D1 tag cache: what revalidatePath/revalidateTag invalidated
//   - Durable Object queue: background re-renders when a page goes stale
// Without them every product view would re-render and re-query Postgres —
// the exact thing that burned the Vercel Hobby CPU allowance.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  queue: doQueue,
  tagCache: d1NextTagCache,
});
