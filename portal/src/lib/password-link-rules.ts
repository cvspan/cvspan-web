import { createHash, randomBytes } from "node:crypto";

/*
 * The rules for emailed password links, kept free of the database so they can be tested on their own.
 * A link carries a random secret; only its hash is stored. An invitation lasts a week, because a new
 * member may not open their email at once; a "forgot my password" link lasts an hour.
 */

export type PasswordLinkPurpose = "invite" | "reset";

export const INVITE_LINK_MS = 7 * 24 * 60 * 60_000;
export const RESET_LINK_MS = 60 * 60_000;

/** A secret for a link: 32 random bytes, URL-safe. */
export function newLinkSecret() {
  return randomBytes(32).toString("base64url");
}

/** What is stored in place of the secret. */
export function hashLinkSecret(secret: string) {
  return createHash("sha256").update(secret).digest("hex");
}

export function linkExpiry(purpose: PasswordLinkPurpose, now = Date.now()) {
  return new Date(now + (purpose === "invite" ? INVITE_LINK_MS : RESET_LINK_MS));
}

/** A link can be used once, until it expires. */
export function linkIsUsable(link: { usedAt: Date | null; expiresAt: Date }, now = Date.now()) {
  return link.usedAt === null && link.expiresAt.getTime() > now;
}

/** Looks like something newLinkSecret made, so junk in the address is turned away before any lookup. */
export function looksLikeLinkSecret(value: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(value);
}
