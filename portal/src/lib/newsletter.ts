import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * The rules for the newsletter, kept free of the database so they can be tested on their own.
 *
 * Signing up is double opt-in: an address is "pending" until its owner clicks the link in the email we
 * send, and only then is it "subscribed". Every link in every email (confirm, unsubscribe) is signed
 * with a secret only the server knows, so nothing about a link has to be stored and a link for one
 * person cannot be edited into a link for another.
 */

export type SubscriberStatus = "pending" | "subscribed" | "unsubscribed";

export const subscriberStatusLabels: Record<SubscriberStatus, string> = {
  pending: "Waiting to confirm",
  subscribed: "Subscribed",
  unsubscribed: "Unsubscribed",
};

export type TokenPurpose = "confirm" | "unsubscribe";

/** How long to wait before the same address can be sent another confirmation email. */
export const CONFIRM_RESEND_MS = 10 * 60_000;

/** The most recipients Resend takes in one batch call. */
export const BATCH_SIZE = 100;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** A clean, lowercase address, or null if it cannot be one. */
export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) return null;
  return email;
}

function mac(id: string, purpose: TokenPurpose, secret: string) {
  return createHmac("sha256", secret).update(`${purpose}:${id}`).digest("base64url");
}

/** The signed token that goes in a link: "<subscriber id>.<signature>". */
export function signToken(id: string, purpose: TokenPurpose, secret: string) {
  return `${id}.${mac(id, purpose, secret)}`;
}

/** The subscriber id inside a token, if the signature is genuine for this purpose. Otherwise null. */
export function readToken(token: unknown, purpose: TokenPurpose, secret: string): string | null {
  if (typeof token !== "string") return null;
  const dot = token.indexOf(".");
  if (dot < 1) return null;
  const id = token.slice(0, dot);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(mac(id, purpose, secret));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return id;
}

/** Whether enough time has passed to send another confirmation email to the same address. */
export function canResendConfirmation(lastSentAt: Date | null, now = Date.now()) {
  return !lastSentAt || now - lastSentAt.getTime() >= CONFIRM_RESEND_MS;
}

/** Splits a long list into the groups the email service accepts. */
export function chunk<T>(items: T[], size = BATCH_SIZE) {
  const groups: T[][] = [];
  for (let index = 0; index < items.length; index += size) groups.push(items.slice(index, index + size));
  return groups;
}

/** Counts for the top of the admin page. */
export function summarise(rows: { status: string }[]) {
  const counts = { subscribed: 0, pending: 0, unsubscribed: 0, total: rows.length };
  for (const row of rows) {
    if (row.status === "subscribed") counts.subscribed += 1;
    else if (row.status === "unsubscribed") counts.unsubscribed += 1;
    else counts.pending += 1;
  }
  return counts;
}
