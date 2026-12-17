import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Liveness only: no database, no rendering. Render's health check and the
// keep-awake ping (.github/workflows/keep-awake.yml) hit this, so neither
// costs a DB connection or wakes a crawler-sized render.
export function GET() {
  return NextResponse.json({ ok: true, at: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}
