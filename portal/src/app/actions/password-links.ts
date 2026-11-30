"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { passwordLinks, users } from "@/db/schema";
import { authLimiter } from "@/lib/auth-limiter";
import { mailInvite, mailReset } from "@/lib/invite-mail";
import { consumePasswordLink, peekPasswordLink } from "@/lib/password-link-store";
import { passwordProblem } from "@/lib/passwords";
import { resetLimiter } from "@/lib/reset-limiter";
import { atLeast, tierOf } from "@/lib/roles";
import { fail, ok, type ActionResult } from "@/lib/validation";
import { logActivity, requireRole } from "./guards";

const COST = 12;

/** The same answer whether or not the address belongs to anyone, so the form cannot be used to find out who has an account. */
const SENT = "If that email belongs to a CVSpan account, we have sent a link to choose a new password. It stays open for 1 hour.";

/**
 * "Forgot my password", from the sign-in page. Open to anyone, so it says nothing about whether the
 * address is known, and it limits how many emails one address can trigger.
 */
export async function requestPasswordReset(formData: FormData): Promise<ActionResult & { message?: string }> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Enter your work email address.");

  if (resetLimiter.isLocked(email)) return { ok: true, message: SENT };
  resetLimiter.fail(email);

  const [person] = await db
    .select({ id: users.id, name: users.name, email: users.email, status: users.status })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (person && (person.status === "active" || person.status === "invited")) {
    const result = await mailReset(person);
    if (!result.ok) console.error(`Could not send a password link to a member: ${result.error}`);
  }
  return { ok: true, message: SENT };
}

/**
 * Chooses a password from an emailed link. The password is checked before the link is used up, so a
 * password that is too weak does not waste it. Using the link ends every session the person had, signs
 * nobody in automatically, and sends them to the sign-in page to use the new password.
 */
export async function completePasswordSetup(formData: FormData): Promise<ActionResult> {
  const secret = String(formData.get("token") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const link = await peekPasswordLink(secret);
  if (!link) return fail("This link has expired or was already used. Ask for a new one.");

  if (!next) return fail("Choose a password.");
  if (next !== confirm) return fail("The two passwords do not match.");
  const problem = passwordProblem(next, { email: link.email, name: link.name });
  if (problem) return fail(problem);

  if (!(await consumePasswordLink(link.linkId))) return fail("This link has just been used. Ask for a new one.");

  await db
    .update(users)
    .set({
      passwordHash: await bcrypt.hash(next, COST),
      mustChangePassword: false,
      passwordChangedAt: new Date(),
      /** Choosing a password is what finishes an invitation. */
      ...(link.status === "invited" ? { status: "active" as const } : {}),
    })
    .where(eq(users.id, link.userId));

  /** Any other link they were sent is no longer needed, and a lock from earlier wrong guesses is lifted. */
  await db.delete(passwordLinks).where(eq(passwordLinks.userId, link.userId));
  authLimiter.clear(link.email.toLowerCase());
  await logActivity(link.userId, "chose a new password from an emailed link");

  redirect("/login?changed=1");
}

/**
 * HR (and above) email a person a link to choose their password. Used from their profile when the first
 * invitation was lost or has expired. Who may do this for whom matches setting a temporary password.
 */
export async function sendInvite(userId: string): Promise<ActionResult> {
  const actor = await requireRole("hr");
  if (userId === actor.id) return fail("Change your own password from Settings.");

  const [target] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isHr: users.isHr,
      isManagement: users.isManagement,
      status: users.status,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!target) return fail("That person no longer exists.");
  if (target.status !== "active" && target.status !== "invited") {
    return fail(`${target.name} cannot sign in, so a link would not help. Change their status first.`);
  }
  if (target.role !== "employee" && actor.role !== "super_admin") return fail("Only a Super admin can send this to an Admin.");
  if (tierOf(target) === "hr" && !atLeast(actor.role, "admin")) return fail("Only an Admin can send this to someone in HR.");

  const result = await mailInvite(target, actor.name);
  if (!result.ok) return fail(result.error);

  await logActivity(actor.id, "emailed a password link to", target.name);
  revalidatePath(`/people/${userId}`);
  return ok;
}
