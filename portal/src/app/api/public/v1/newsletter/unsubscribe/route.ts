import { subscriberFromToken, unsubscribeSubscriber } from "@/lib/newsletter-store";

/**
 * POST /api/public/v1/newsletter/unsubscribe?token=...
 * The one-click unsubscribe that Gmail and Apple Mail call when someone presses their own "Unsubscribe"
 * button (it is named in the List-Unsubscribe header of every issue). It is a POST on purpose: a mail
 * scanner opening links cannot unsubscribe anyone by accident.
 */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const id = subscriberFromToken(token, "unsubscribe");
  if (!id) return new Response("This unsubscribe link is not valid.", { status: 400 });

  await unsubscribeSubscriber(id);
  return new Response("You have been unsubscribed.", { status: 200 });
}
