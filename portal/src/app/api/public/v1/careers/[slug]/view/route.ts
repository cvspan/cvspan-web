import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { jobListings } from "@/db/schema";
import { allowedOrigins, corsHeaders, preflight } from "@/lib/public-api";
import { createRateLimiter } from "@/lib/rate-limit";

/** Plenty for someone browsing every open role, too few to pump one role's count from one address. */
const limiter = createRateLimiter({ limit: 60, windowMs: 60 * 60 * 1000 });

/**
 * POST /api/public/v1/careers/:slug/view
 * The website calls this once per visitor session when a role's page opens, so the portal can show
 * how many people looked at a listing next to how many applied. Only the website's own pages count:
 * a call with no Origin header, or from another site, is ignored. Only open roles are counted.
 */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const headers = { ...corsHeaders(request, { write: true }), "Cache-Control": "no-store" };
  const origin = request.headers.get("origin");
  if (!origin || !allowedOrigins().includes(origin)) return new Response(null, { status: 204, headers });

  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!limiter.allow(address)) return new Response(null, { status: 204, headers });

  const { slug } = await params;
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return new Response(null, { status: 204, headers });

  await db
    .update(jobListings)
    .set({ views: sql`${jobListings.views} + 1` })
    .where(and(eq(jobListings.slug, slug), eq(jobListings.stage, "open")));

  return new Response(null, { status: 204, headers });
}

export function OPTIONS(request: Request) {
  return preflight(request, { write: true });
}
