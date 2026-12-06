import Link from "next/link";
import { notFound } from "next/navigation";
import { RiArrowLeftLine } from "@remixicon/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { IssueEditor } from "@/components/editor/issue-editor";
import { getIssue, getNewsletterCounts } from "@/db/queries-newsletter";
import { htmlForEditor } from "@/lib/base-path";
import { atLeast } from "@/lib/roles";
import { sanitizeRichText } from "@/lib/sanitize";
import { requireUser } from "@/lib/session";
import { isUuid } from "@/lib/ids";

export const metadata = { title: "Newsletter issue" };

type Search = { saved?: string; test?: string; sent?: string; failed?: string; problem?: string };

function bannerFor(search: Search) {
  if (search.problem === "subject") return { tone: "error" as const, text: "Give the issue a subject line before saving." };
  if (search.test === "sent") return { tone: "success" as const, text: "Test sent. Check your own inbox, on your phone as well." };
  if (search.test === "failed") {
    return { tone: "error" as const, text: "The draft is saved, but the test email did not go out. Check that email is set up on the server." };
  }
  if (search.saved) return { tone: "success" as const, text: "Draft saved." };
  return null;
}

export default async function IssuePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; test?: string; sent?: string; failed?: string; problem?: string }>;
}) {
  const user = await requireUser();
  if (!atLeast(user.viewRole, "admin")) notFound();

  const { id } = await params;
  if (!isUuid(id)) notFound();
  const search = await searchParams;
  const [issue, counts] = await Promise.all([getIssue(id), getNewsletterCounts()]);
  if (!issue) notFound();

  if (issue.status === "draft") {
    return (
      <IssueEditor
        issue={{ id: issue.id, subject: issue.subject, preview: issue.preview ?? "", body: htmlForEditor(issue.body) }}
        subscribed={counts.subscribed}
        banner={bannerFor(search)}
      />
    );
  }

  /** Sent (or still sending): a record, read only. */
  const failed = Number(search.failed ?? 0);
  return (
    <>
      <PageHeader
        pretitle="Newsletter"
        title={issue.subject}
        actions={
          <Link href="/newsletter">
            <Button type="button" variant="secondary">
              <RiArrowLeftLine size={18} aria-hidden />
              All issues
            </Button>
          </Link>
        }
      />

      {search.sent ? (
        <p role="status" className="bg-success-surface text-success-text border-success-border rounded-lg border px-4 py-3 text-body">
          Sent to {Number(search.sent).toLocaleString("en-GB")} {Number(search.sent) === 1 ? "person" : "people"}.
          {failed ? ` ${failed} could not be reached; the issue was not sent to them again.` : ""}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 text-body">
        <Badge tone={issue.status === "sent" ? "success" : "warning"}>{issue.status === "sent" ? "Sent" : "Sending"}</Badge>
        {issue.sentAt ? (
          <span className="text-secondary">
            {issue.sentAt.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" })} · reached{" "}
            {issue.recipientCount.toLocaleString("en-GB")}
            {issue.failedCount ? ` · ${issue.failedCount} failed` : ""}
          </span>
        ) : null}
      </div>

      <Card className="p-6">
        <div
          className="prose-body text-secondary max-w-170 space-y-4 text-para [&_a]:text-accent [&_a]:underline [&_h2]:text-primary [&_h2]:text-h5 [&_h2]:font-semibold [&_h3]:text-primary [&_h3]:font-semibold [&_img]:max-w-full [&_img]:rounded-lg [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc"
          dangerouslySetInnerHTML={{ __html: sanitizeRichText(htmlForEditor(issue.body)) }}
        />
      </Card>
    </>
  );
}
