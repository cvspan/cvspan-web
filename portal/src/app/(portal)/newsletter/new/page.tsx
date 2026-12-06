import { notFound } from "next/navigation";
import { IssueEditor } from "@/components/editor/issue-editor";
import { getNewsletterCounts } from "@/db/queries-newsletter";
import { atLeast } from "@/lib/roles";
import { requireUser } from "@/lib/session";

export const metadata = { title: "New issue" };

export default async function NewIssuePage({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  const user = await requireUser();
  if (!atLeast(user.viewRole, "admin")) notFound();

  const [{ problem }, counts] = await Promise.all([searchParams, getNewsletterCounts()]);

  return (
    <IssueEditor
      issue={{ subject: "", preview: "", body: "" }}
      subscribed={counts.subscribed}
      banner={problem === "subject" ? { tone: "error", text: "Give the issue a subject line before saving." } : null}
    />
  );
}
