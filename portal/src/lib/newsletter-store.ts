import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { newsletterIssues, newsletterSubscribers } from "@/db/schema";
import { BASE_PATH, htmlWithAbsoluteMedia } from "./base-path";
import { sendEmail, sendEmailBatch, type Email } from "./email";
import { confirmSubscriptionEmail, issueEmail } from "./email-templates";
import { BATCH_SIZE, canResendConfirmation, chunk, readToken, signToken } from "./newsletter";
import { portalPublicUrl } from "./public-api";
import { sanitizeRichText } from "./sanitize";

/** The secret that signs every link. Auth.js needs the same one to run at all, so it is always set. */
function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is not set, so newsletter links cannot be signed.");
  return value;
}

/** The portal's public address including its prefix. Falls back to the local server when none is set. */
export function portalRoot() {
  const base = portalPublicUrl();
  return base.startsWith("http") ? base : `http://localhost:3000${BASE_PATH}`;
}

export const confirmUrl = (id: string) =>
  `${portalRoot()}/newsletter/confirm?token=${encodeURIComponent(signToken(id, "confirm", secret()))}`;

export const unsubscribeUrl = (id: string) =>
  `${portalRoot()}/newsletter/unsubscribe?token=${encodeURIComponent(signToken(id, "unsubscribe", secret()))}`;

export const subscriberFromToken = (token: unknown, purpose: "confirm" | "unsubscribe") =>
  readToken(token, purpose, secret());

/** Emails a subscriber the link that confirms their address, and notes when it was sent. */
export async function mailConfirmation(subscriber: { id: string; email: string }) {
  const result = await sendEmail({ to: subscriber.email, ...confirmSubscriptionEmail({ url: confirmUrl(subscriber.id) }) });
  if (result.ok) {
    await db
      .update(newsletterSubscribers)
      .set({ confirmationSentAt: new Date() })
      .where(eq(newsletterSubscribers.id, subscriber.id));
  }
  return result;
}

/**
 * Someone asked, on the website, to get the newsletter. A new address is saved as pending and sent a
 * confirmation link. An address already waiting gets another link, but not more often than every few
 * minutes. An address that is already subscribed is left alone. One that unsubscribed has to confirm
 * again. The caller gives the same answer in every case, so this cannot be used to find out who is on the list.
 */
export async function requestSubscription(email: string, source: string | null) {
  const [existing] = await db
    .select()
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.email, email))
    .limit(1);

  if (!existing) {
    const [created] = await db
      .insert(newsletterSubscribers)
      .values({ email, source, status: "pending" })
      /** Two quick sign-ups for the same address: the second finds the first. */
      .onConflictDoNothing()
      .returning();
    if (!created) return { ok: true as const };
    return mailConfirmation(created);
  }

  if (existing.status === "subscribed") return { ok: true as const };

  if (existing.status === "unsubscribed") {
    await db
      .update(newsletterSubscribers)
      .set({ status: "pending", unsubscribedAt: null, source: source ?? existing.source })
      .where(eq(newsletterSubscribers.id, existing.id));
  }

  if (!canResendConfirmation(existing.confirmationSentAt)) return { ok: true as const };
  return mailConfirmation(existing);
}

/** Confirms an address. Only a pending one can be confirmed, so an old link cannot undo an unsubscribe. */
export async function confirmSubscriber(id: string) {
  const [row] = await db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.id, id)).limit(1);
  if (!row) return "missing" as const;
  if (row.status === "subscribed") return "already" as const;
  if (row.status === "unsubscribed") return "unsubscribed" as const;

  await db
    .update(newsletterSubscribers)
    .set({ status: "subscribed", confirmedAt: new Date() })
    .where(and(eq(newsletterSubscribers.id, id), eq(newsletterSubscribers.status, "pending")));
  return "confirmed" as const;
}

/** Unsubscribes an address. Safe to repeat. */
export async function unsubscribeSubscriber(id: string) {
  const [row] = await db
    .update(newsletterSubscribers)
    .set({ status: "unsubscribed", unsubscribedAt: new Date() })
    .where(and(eq(newsletterSubscribers.id, id), sql`${newsletterSubscribers.status} <> 'unsubscribed'`))
    .returning({ id: newsletterSubscribers.id });
  if (row) return true;
  const [existing] = await db
    .select({ id: newsletterSubscribers.id })
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.id, id))
    .limit(1);
  return Boolean(existing);
}

/** What an issue looks like in an inbox, for one person. */
export function buildIssueEmail(
  issue: { subject: string; preview: string | null; body: string },
  recipient: { to: string; unsubscribeUrl: string },
): Email {
  const root = portalRoot();
  const message = issueEmail({
    subject: issue.subject,
    preview: issue.preview ?? "",
    bodyHtml: htmlWithAbsoluteMedia(sanitizeRichText(issue.body), root),
    unsubscribeUrl: recipient.unsubscribeUrl,
    portalUrl: root,
  });
  return {
    to: recipient.to,
    ...message,
    /** Lets Gmail and Apple Mail show their own one-click unsubscribe button. */
    headers: {
      "List-Unsubscribe": `<${recipient.unsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends an issue to everyone who is subscribed. The issue is claimed first (draft to sending), so two
 * clicks, or two people, cannot send it twice. Goes out in batches of 100, a little apart, to stay inside
 * the email service's rate limit. A batch that fails is counted, not retried, so nobody gets it twice.
 */
export async function sendIssue(issueId: string) {
  const [claimed] = await db
    .update(newsletterIssues)
    .set({ status: "sending", updatedAt: new Date() })
    .where(and(eq(newsletterIssues.id, issueId), eq(newsletterIssues.status, "draft")))
    .returning();
  if (!claimed) return { ok: false as const, error: "This issue was already sent, or is being sent." };

  const people = await db
    .select({ id: newsletterSubscribers.id, email: newsletterSubscribers.email })
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.status, "subscribed"));

  let sent = 0;
  let failed = 0;
  let firstError: string | null = null;

  const groups = chunk(people, BATCH_SIZE);
  for (const [index, group] of groups.entries()) {
    const result = await sendEmailBatch(
      group.map((person) => buildIssueEmail(claimed, { to: person.email, unsubscribeUrl: unsubscribeUrl(person.id) })),
    );
    if (result.ok) sent += group.length;
    else {
      failed += group.length;
      firstError ??= result.error;
    }
    if (index < groups.length - 1) await pause(700);
  }

  await db
    .update(newsletterIssues)
    .set({
      status: sent > 0 || people.length === 0 ? "sent" : "draft",
      sentAt: sent > 0 ? new Date() : null,
      recipientCount: sent,
      failedCount: failed,
      updatedAt: new Date(),
    })
    .where(eq(newsletterIssues.id, issueId));

  return { ok: true as const, sent, failed, error: firstError };
}
