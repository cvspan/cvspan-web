import { z } from "zod";
import { allowedOrigins, corsHeaders, preflight } from "@/lib/public-api";
import { requestSubscription } from "@/lib/newsletter-store";
import { normalizeEmail } from "@/lib/newsletter";
import { createRateLimiter } from "@/lib/rate-limit";

/** Enough for a real person who mistyped, awkward for a script filling the list with other people's addresses. */
const limiter = createRateLimiter({ limit: 8, windowMs: 60 * 60 * 1000 });

const body = z.object({
  email: z.unknown(),
  /** Which page they signed up on, e.g. "blog". */
  source: z.string().trim().max(40).optional(),
  /** A hidden field real people never fill in. */
  website: z.string().optional(),
});

/** The same words for a new address, one waiting, and one already on the list, so the form reveals nothing about who is subscribed. */
const MESSAGE = "Check your inbox and click the link to confirm. If you are already subscribed, there is nothing more to do.";

function reply(request: Request, status: number, payload: Record<string, unknown>) {
  return Response.json(payload, {
    status,
    headers: { ...corsHeaders(request, { write: true }), "Cache-Control": "no-store" },
  });
}

/**
 * POST /api/public/v1/newsletter   { "email": "...", "source": "blog" }
 * Someone on the website asks to get the newsletter. They are sent a link to confirm the address and are
 * added to the list only once they click it.
 */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && !allowedOrigins().includes(origin)) {
    return reply(request, 403, { error: "This site isn't allowed to sign people up." });
  }

  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!limiter.allow(address)) {
    return reply(request, 429, { error: "Too many attempts from your connection. Please try again later." });
  }

  const json = await request.json().catch(() => null);
  const parsed = body.safeParse(json ?? {});
  if (!parsed.success) return reply(request, 400, { error: "Enter your email address." });

  /** A bot filled the hidden field. Say it worked so it learns nothing. */
  if (parsed.data.website) return reply(request, 202, { ok: true, message: MESSAGE });

  const email = normalizeEmail(parsed.data.email);
  if (!email) return reply(request, 400, { error: "Enter a valid email address." });

  const result = await requestSubscription(email, parsed.data.source || null);
  if (!result.ok) {
    console.error(`Could not send a newsletter confirmation: ${result.error}`);
    return reply(request, 502, { error: "We couldn't send the confirmation email just now. Please try again shortly." });
  }

  return reply(request, 202, { ok: true, message: MESSAGE });
}

export const OPTIONS = (request: Request) => preflight(request, { write: true });
