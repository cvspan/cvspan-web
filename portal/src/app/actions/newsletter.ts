"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { newsletterIssues, newsletterSubscribers } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { normalizeEmail } from "@/lib/newsletter";
import {
  buildIssueEmail,
  mailConfirmation,
  sendIssue,
  subscriberFromToken,
  unsubscribeSubscriber,
  unsubscribeUrl,
} from "@/lib/newsletter-store";
import { fail, ok, type ActionResult } from "@/lib/validation";
import { logActivity, requireRole } from "./guards";

/** Newsletters go out to the public under CVSpan's name, so only admins write, test and send them. */
const MINIMUM = "admin" as const;

/** The "Unsubscribe" button on the page an email link opens. Open to anyone holding a valid link. */
export async function unsubscribeFromEmail(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const id = subscriberFromToken(token, "unsubscribe");
  if (!id) redirect("/newsletter/unsubscribe");
  await unsubscribeSubscriber(id);
  redirect(`/newsletter/unsubscribe?token=${encodeURIComponent(token)}&done=1`);
}

/**
 * Saves an issue, and then does what the button said: keep it as a draft, send a test to the person
 * writing it, or send it to every subscriber. Sent issues are a record and cannot be edited.
 */
export async function saveIssue(formData: FormData) {
  const user = await requireRole(MINIMUM);

  const id = String(formData.get("id") ?? "");
  const subject = String(formData.get("subject") ?? "").trim().slice(0, 150);
  const preview = String(formData.get("preview") ?? "").trim().slice(0, 200) || null;
  const body = String(formData.get("body") ?? "");
  const intent = String(formData.get("intent") ?? "draft");

  if (!subject) redirect(id ? `/newsletter/${id}?problem=subject` : "/newsletter/new?problem=subject");

  let issueId = id;
  if (id) {
    const [existing] = await db.select().from(newsletterIssues).where(eq(newsletterIssues.id, id)).limit(1);
    if (!existing) redirect("/newsletter");
    if (existing.status !== "draft") redirect(`/newsletter/${id}`);
    await db
      .update(newsletterIssues)
      .set({ subject, preview, body, updatedAt: new Date() })
      .where(and(eq(newsletterIssues.id, id), eq(newsletterIssues.status, "draft")));
  } else {
    const [created] = await db
      .insert(newsletterIssues)
      .values({ subject, preview, body, createdBy: user.id })
      .returning({ id: newsletterIssues.id });
    issueId = created.id;
  }

  revalidatePath("/newsletter");

  if (intent === "test") {
    if (!user.email) redirect(`/newsletter/${issueId}?test=failed`);
    const message = buildIssueEmail(
      { subject: `[Test] ${subject}`, preview, body },
      { to: user.email, unsubscribeUrl: unsubscribeUrl("00000000-0000-4000-8000-000000000000") },
    );
    const result = await sendEmail(message);
    redirect(`/newsletter/${issueId}?test=${result.ok ? "sent" : "failed"}`);
  }

  if (intent === "send") {
    const result = await sendIssue(issueId);
    if (!result.ok) redirect(`/newsletter/${issueId}`);
    await logActivity(user.id, "sent the newsletter", subject);
    revalidatePath("/newsletter");
    redirect(`/newsletter/${issueId}?sent=${result.sent}&failed=${result.failed}`);
  }

  redirect(`/newsletter/${issueId}?saved=1`);
}

/** Deletes a draft. A sent issue stays as a record. */
export async function deleteIssue(formData: FormData): Promise<ActionResult> {
  await requireRole(MINIMUM);
  const id = String(formData.get("id") ?? "");
  await db.delete(newsletterIssues).where(and(eq(newsletterIssues.id, id), eq(newsletterIssues.status, "draft")));
  revalidatePath("/newsletter");
  return ok;
}

/** Sends a confirmation email to an address the team wants to add. They join only once they confirm. */
export async function addSubscriber(formData: FormData): Promise<ActionResult> {
  const user = await requireRole(MINIMUM);
  const email = normalizeEmail(formData.get("email"));
  if (!email) return fail("Enter a valid email address.");

  const [existing] = await db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.email, email)).limit(1);
  if (existing?.status === "subscribed") return fail("That address is already subscribed.");

  let target = existing;
  if (!target) {
    [target] = await db
      .insert(newsletterSubscribers)
      .values({ email, status: "pending", source: "Added by the team" })
      .returning();
  } else if (target.status === "unsubscribed") {
    return fail("That person unsubscribed. They can sign up again themselves on the website.");
  }

  const result = await mailConfirmation(target);
  if (!result.ok) return fail(result.error);

  await logActivity(user.id, "asked someone to confirm a newsletter subscription", email);
  revalidatePath("/newsletter");
  return ok;
}

/** Removes an address from the list for good (for example, when someone asks for their data to be erased). */
export async function removeSubscriber(formData: FormData): Promise<ActionResult> {
  const user = await requireRole(MINIMUM);
  const id = String(formData.get("id") ?? "");
  const [row] = await db.delete(newsletterSubscribers).where(eq(newsletterSubscribers.id, id)).returning({ email: newsletterSubscribers.email });
  if (row) await logActivity(user.id, "removed a newsletter subscriber", row.email);
  revalidatePath("/newsletter");
  return ok;
}
