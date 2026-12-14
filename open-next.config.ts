// OpenNext for Cloudflare Workers (moved off Vercel 2026-12-14).
// ISR pages (products: revalidate 3600 + on-demand /api/revalidate from every
// sync) need three pieces on Workers, all inside Cloudflare's free tiers:
//   - Workers KV incremental cache: the rendered pages (R2 would be the
//     recommended store, but enabling R2 needs a card on file; KV doesn't.
//     KV's free tier allows 1,000 writes a day: past that, cache writes fail
//     and pages render on demand until the next day.)
//   - D1 tag cache: what revalidatePath/revalidateTag invalidated
//   - Durable Object queue: background re-renders when a page goes stale
// Without them every product view would re-render and re-query Postgres —
// the exact thing that burned the Vercel Hobby CPU allowance.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  queue: doQueue,
  tagCache: d1NextTagCache,
});
