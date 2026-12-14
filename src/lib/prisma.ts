import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// On Cloudflare Workers (OpenNext) a TCP connection opened in one request
// can't be used by the next one — a shared pool makes every later query fail.
// So there each request gets its own client (one connection, maxUses: 1),
// keyed by the request's ExecutionContext. Everywhere else (Node: `next dev`,
// the sync scripts on the runner) the one shared client stays as before.
// The context lives on globalThis under this symbol, set per request by the
// OpenNext worker (kept in sync with @opennextjs/cloudflare's own constant).
const CF_CONTEXT = Symbol.for("__cloudflare-context__");
const perRequest = new WeakMap<object, PrismaClient>();

function cloudflareRequest(): object | undefined {
  const cf = (globalThis as Record<symbol, { ctx?: object } | undefined>)[CF_CONTEXT];
  return cf?.ctx;
}

function createClient(onWorkers = false) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return undefined;
  const max = Number.parseInt(process.env.DATABASE_POOL_MAX ?? (process.env.NODE_ENV === "production" ? "1" : "3"), 10);

  if (onWorkers) {
    return new PrismaClient({
      adapter: new PrismaPg({ connectionString, max: 1, maxUses: 1, connectionTimeoutMillis: 15_000 }),
    });
  }

  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      max: Number.isFinite(max) && max > 0 ? max : 1,
      idleTimeoutMillis: 10_000,
      // Tolerate slow/flaky connects (self-hosted CI runner -> Supabase pooler
      // intermittently needs >10s); keepAlive stops idle TCP drops mid-job.
      connectionTimeoutMillis: 30_000,
      keepAlive: true,
    }),
  });
}

function currentClient(): PrismaClient | undefined {
  const req = cloudflareRequest();
  if (req) {
    let client = perRequest.get(req);
    if (!client) {
      client = createClient(true);
      if (client) perRequest.set(req, client);
    }
    return client;
  }
  if (!globalForPrisma.prisma) globalForPrisma.prisma = createClient();
  return globalForPrisma.prisma;
}

const hasDatabase = Boolean(process.env.DATABASE_URL);

// `prisma` keeps its old shape (PrismaClient | undefined) for the 60+ files
// that import it; property access is forwarded to the right client.
export const prisma: PrismaClient | undefined = hasDatabase
  ? (new Proxy({} as PrismaClient, {
      get(_target, prop) {
        const client = currentClient();
        if (!client) return undefined;
        const value = Reflect.get(client as object, prop, client);
        return typeof value === "function" ? value.bind(client) : value;
      },
    }) as PrismaClient)
  : undefined;
