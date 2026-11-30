import "server-only";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { passwordLinks, users } from "@/db/schema";
import { BASE_PATH } from "./base-path";
import { portalPublicUrl } from "./public-api";
import {
  hashLinkSecret,
  linkExpiry,
  looksLikeLinkSecret,
  newLinkSecret,
  type PasswordLinkPurpose,
} from "./password-link-rules";

/** The address of the page that opens a link. Falls back to the local server when no public address is set. */
function setPasswordUrl(secret: string) {
  const base = portalPublicUrl();
  const root = base.startsWith("http") ? base : `http://localhost:3000${BASE_PATH}`;
  return `${root}/set-password?token=${encodeURIComponent(secret)}`;
}

/**
 * Makes a link for someone and returns the address to email. Any older link of theirs that was never used
 * is removed first, so only the newest works.
 */
export async function createPasswordLink(userId: string, purpose: PasswordLinkPurpose) {
  const secret = newLinkSecret();
  await db.delete(passwordLinks).where(and(eq(passwordLinks.userId, userId), isNull(passwordLinks.usedAt)));
  await db.insert(passwordLinks).values({
    userId,
    tokenHash: hashLinkSecret(secret),
    purpose,
    expiresAt: linkExpiry(purpose),
  });
  return setPasswordUrl(secret);
}

/** Who a link belongs to, if it can still be used. Does not use it up. */
export async function peekPasswordLink(secret: string) {
  if (!looksLikeLinkSecret(secret)) return null;
  const [row] = await db
    .select({
      linkId: passwordLinks.id,
      userId: users.id,
      name: users.name,
      email: users.email,
      status: users.status,
    })
    .from(passwordLinks)
    .innerJoin(users, eq(users.id, passwordLinks.userId))
    .where(
      and(
        eq(passwordLinks.tokenHash, hashLinkSecret(secret)),
        isNull(passwordLinks.usedAt),
        gt(passwordLinks.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!row || (row.status !== "active" && row.status !== "invited")) return null;
  return row;
}

/**
 * Uses a link up, once. The update only matches a link that is unused and unexpired, so two people (or
 * two clicks) racing for the same link cannot both win. Returns whether this call was the one that did.
 */
export async function consumePasswordLink(linkId: string) {
  const claimed = await db
    .update(passwordLinks)
    .set({ usedAt: new Date() })
    .where(and(eq(passwordLinks.id, linkId), isNull(passwordLinks.usedAt), gt(passwordLinks.expiresAt, new Date())))
    .returning({ id: passwordLinks.id });
  return claimed.length === 1;
}
