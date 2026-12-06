"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { applications } from "@/db/schema";
import { applicationStages } from "@/lib/applications";
import { fail, ok, type ActionResult } from "@/lib/validation";
import { logActivity, requireRole } from "./guards";

/** Moves a candidate along the hiring pipeline. Admins only. */
export async function setApplicationStage(applicationId: string, stage: string): Promise<ActionResult> {
  const actor = await requireRole("hr");

  if (!(applicationStages as readonly string[]).includes(stage)) return fail("Unknown stage.");

  const [application] = await db.select().from(applications).where(eq(applications.id, applicationId)).limit(1);
  if (!application) return fail("That application no longer exists.");

  await db
    .update(applications)
    .set({ stage: stage as (typeof applicationStages)[number] })
    .where(eq(applications.id, applicationId));

  await logActivity(actor.id, `moved an applicant to ${stage}`, application.candidateName);

  revalidatePath(`/careers/${application.jobId}/applicants`);
  revalidatePath("/careers");
  return ok;
}

/**
 * Records that the team has seen an application: the first person to open it and when. Opening it
 * again changes nothing, so "opened by" always names who saw it first. No page refresh is asked
 * for, because the panel that called this already shows it as read.
 */
export async function markApplicationOpened(applicationId: string): Promise<ActionResult> {
  const actor = await requireRole("hr");
  if (!/^[0-9a-f-]{36}$/i.test(applicationId)) return fail("Unknown application.");
  await db
    .update(applications)
    .set({ openedAt: new Date(), openedBy: actor.id })
    .where(and(eq(applications.id, applicationId), isNull(applications.openedAt)));
  return ok;
}

/** Puts an application back to unread, so it stands out again for whoever reviews next. */
export async function markApplicationUnread(applicationId: string): Promise<ActionResult> {
  await requireRole("hr");
  if (!/^[0-9a-f-]{36}$/i.test(applicationId)) return fail("Unknown application.");
  const [application] = await db
    .update(applications)
    .set({ openedAt: null, openedBy: null })
    .where(eq(applications.id, applicationId))
    .returning({ jobId: applications.jobId });
  if (!application) return fail("That application no longer exists.");
  revalidatePath(`/careers/${application.jobId}/applicants`);
  revalidatePath("/careers");
  return ok;
}
