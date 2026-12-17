// Where the Cloudflare Worker's bytes come from (run after
// `wrangler deploy --dry-run --outdir .wrangler/dry --metafile`).
// Prints the biggest packages in the JS bundle and every extra module
// (wasm, fonts, data) uploaded next to it, each with its gzipped size,
// because only the gzipped total counts against the 3 MiB Free limit.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const dir = process.argv[2] ?? ".wrangler/dry";
const gz = (buf) => zlib.gzipSync(buf, { level: 9 }).length;
const kib = (n) => (n / 1024).toFixed(1).padStart(8) + " KiB";

const files = fs.readdirSync(dir, { recursive: true })
  .map((f) => path.join(dir, String(f)))
  .filter((f) => fs.statSync(f).isFile() && !f.endsWith(".map") && !f.endsWith("bundle-meta.json"));
let total = 0;
const rows = files.map((f) => { const b = fs.readFileSync(f); const g = gz(b); total += g; return [g, b.length, path.relative(dir, f)]; })
  .sort((a, b) => b[0] - a[0]);
console.log(`\n== Uploaded modules (gzip / raw), total gzip ${kib(total)}`);
for (const [g, raw, f] of rows.slice(0, 25)) console.log(`${kib(g)} ${kib(raw)}  ${f}`);

const metaPath = path.join(dir, "bundle-meta.json");
if (fs.existsSync(metaPath)) {
  const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
  const byPkg = new Map();
  for (const out of Object.values(meta.outputs ?? {})) {
    for (const [input, info] of Object.entries(out.inputs ?? {})) {
      const m = input.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/g);
      const key = m ? m[m.length - 1].replace("node_modules/", "")
        : input.includes(".next/server/") ? ".next/server (app code + Next chunks)" : input.split("/").slice(0, 3).join("/");
      byPkg.set(key, (byPkg.get(key) ?? 0) + (info.bytesInOutput ?? 0));
    }
  }
  console.log("\n== JS bundle by package (raw bytes in output; gzip is ~1/4)");
  for (const [k, v] of [...byPkg].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(`${kib(v)}  ${k}`);
}

// What the server function (the bulk of worker.js) is made of.
const fnDir = ".open-next/server-functions/default";
if (fs.existsSync(fnDir)) {
  const all = fs.readdirSync(fnDir, { recursive: true }).map((f) => path.join(fnDir, String(f)))
    .filter((f) => fs.statSync(f).isFile() && !f.endsWith(".map"));
  const big = all.map((f) => { const b = fs.readFileSync(f); return [gz(b), b.length, path.relative(fnDir, f)]; })
    .sort((a, b) => b[0] - a[0]);
  console.log("\n== Server function: largest files (gzip / raw)");
  for (const [g, raw, f] of big.slice(0, 40)) console.log(`${kib(g)} ${kib(raw)}  ${f}`);
  const byPkg = new Map();
  for (const [g, , f] of big) {
    const m = f.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/g);
    const k = m ? m[m.length - 1].replace("node_modules/", "") : f.split("/").slice(0, 4).join("/");
    byPkg.set(k, (byPkg.get(k) ?? 0) + g);
  }
  console.log("\n== Server function by package/folder (gzip)");
  for (const [k, v] of [...byPkg].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(`${kib(v)}  ${k}`);
}
