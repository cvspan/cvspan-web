import "server-only";
import { and, desc, eq, ilike, sql } from "drizzle-orm";
import { db } from "@/db";
import { newsletterIssues, newsletterSubscribers } from "@/db/schema";

export const SUBSCRIBER_PAGE_SIZE = 50;

/** Counts for the top of the Newsletter page, from the whole list rather than the page being shown. */
export async function getNewsletterCounts() {
  const rows = await db
    .select({ status: newsletterSubscribers.status, count: sql<number>`count(*)::int` })
    .from(newsletterSubscribers)
    .groupBy(newsletterSubscribers.status);
  const by = (status: string) => rows.find((row) => row.status === status)?.count ?? 0;
  return { subscribed: by("subscribed"), pending: by("pending"), unsubscribed: by("unsubscribed") };
}

/** One page of subscribers, newest first, narrowed by an optional status and search. */
export async function getSubscribers({ status, query, page }: { status?: string; query?: string; page: number }) {
  const where = and(
    status ? eq(newsletterSubscribers.status, status) : undefined,
    query ? ilike(newsletterSubscribers.email, `%${query.replace(/[%_\\]/g, "\\$&")}%`) : undefined,
  );

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(newsletterSubscribers)
    .where(where);

  const rows = await db
    .select()
    .from(newsletterSubscribers)
    .where(where)
    .orderBy(desc(newsletterSubscribers.createdAt))
    .limit(SUBSCRIBER_PAGE_SIZE)
    .offset((page - 1) * SUBSCRIBER_PAGE_SIZE);

  return { rows, total };
}

/** Everyone, for the CSV download. */
export async function getAllSubscribers() {
  return db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt));
}

export async function getIssues() {
  return db.select().from(newsletterIssues).orderBy(desc(newsletterIssues.updatedAt));
}

export async function getIssue(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [issue] = await db.select().from(newsletterIssues).where(eq(newsletterIssues.id, id)).limit(1);
  return issue ?? null;
}
