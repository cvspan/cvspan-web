import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { blogPosts, departments, jobListings, projects, users } from "./schema";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Kind = "post" | "job" | "department" | "person" | "project";

/**
 * The name to put in the browser tab for a record's page, so several open tabs can be told apart.
 * Null when the id is not a record; the page itself then shows its own not-found state.
 */
export const recordTitle = cache(async (kind: Kind, id: string): Promise<string | null> => {
  if (!uuid.test(id)) return null;
  const rows =
    kind === "post"
      ? await db.select({ value: blogPosts.title }).from(blogPosts).where(eq(blogPosts.id, id)).limit(1)
      : kind === "job"
        ? await db.select({ value: jobListings.title }).from(jobListings).where(eq(jobListings.id, id)).limit(1)
        : kind === "department"
          ? await db.select({ value: departments.name }).from(departments).where(eq(departments.id, id)).limit(1)
          : kind === "person"
            ? await db.select({ value: users.name }).from(users).where(eq(users.id, id)).limit(1)
            : await db.select({ value: projects.name }).from(projects).where(eq(projects.id, id)).limit(1);
  return rows[0]?.value ?? null;
});
