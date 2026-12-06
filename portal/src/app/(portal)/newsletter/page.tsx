import Link from "next/link";
import { notFound } from "next/navigation";
import { RiDownload2Line, RiEditLine, RiExternalLinkLine, RiQuillPenLine } from "@remixicon/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Table, Td, Thead, Tr } from "@/components/ui/table";
import { DirectorySearch } from "@/components/forms/directory-search";
import {
  AddSubscriberButton,
  DeleteIssueButton,
  RemoveSubscriberButton,
} from "@/components/forms/newsletter-forms";
import {
  SUBSCRIBER_PAGE_SIZE,
  getIssues,
  getNewsletterCounts,
  getSubscribers,
} from "@/db/queries-newsletter";
import { withBasePath } from "@/lib/base-path";
import { subscriberStatusLabels, type SubscriberStatus } from "@/lib/newsletter";
import { atLeast } from "@/lib/roles";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Newsletter" };

const day = (value: Date | null) =>
  value ? value.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

const tones = { subscribed: "success", pending: "warning", unsubscribed: "neutral" } as const;

const filters: { value: SubscriberStatus | ""; label: string }[] = [
  { value: "", label: "Everyone" },
  { value: "subscribed", label: "Subscribed" },
  { value: "pending", label: "Waiting" },
  { value: "unsubscribed", label: "Unsubscribed" },
];

export default async function NewsletterPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const user = await requireUser();
  if (!atLeast(user.viewRole, "admin")) notFound();

  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const status = filters.some((filter) => filter.value && filter.value === params.status) ? params.status : "";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const [counts, issues, { rows, total }] = await Promise.all([
    getNewsletterCounts(),
    getIssues(),
    getSubscribers({ status, query, page }),
  ]);

  const sentIssues = issues.filter((issue) => issue.status === "sent").length;
  const pages = Math.max(1, Math.ceil(total / SUBSCRIBER_PAGE_SIZE));

  /** Links that keep the other filters and change one thing. */
  const link = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged = { q: query, status, page: "", ...changes };
    for (const [key, value] of Object.entries(merged)) if (value) next.set(key, value);
    const qs = next.toString();
    return qs ? `/newsletter?${qs}` : "/newsletter";
  };

  const stats = [
    { label: "Subscribed", value: counts.subscribed, hint: "Get every issue" },
    { label: "Waiting to confirm", value: counts.pending, hint: "Have not clicked the email link yet" },
    { label: "Unsubscribed", value: counts.unsubscribed, hint: "Kept so they are not added back" },
    { label: "Issues sent", value: sentIssues, hint: `${issues.length - sentIssues} in draft` },
  ];

  return (
    <>
      <PageHeader
        pretitle="Website"
        title="Newsletter"
        actions={
          <>
            <a href={withBasePath("/api/export/newsletter")}>
              <Button variant="secondary" type="button">
                <RiDownload2Line size={18} aria-hidden />
                Export CSV
              </Button>
            </a>
            <AddSubscriberButton />
            <Link href="/newsletter/new">
              <Button type="button">
                <RiQuillPenLine size={18} aria-hidden />
                Write an issue
              </Button>
            </Link>
          </>
        }
      />

      <p className="text-secondary -mt-1 max-w-200 text-body">
        People sign up from the box at the bottom of the website. They get a confirmation email first, and join the
        list only when they click it. Every issue you send has an unsubscribe link.
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-muted text-caption font-semibold">{stat.label}</p>
            <p className="text-primary mt-1 text-h4 font-semibold">{stat.value.toLocaleString("en-GB")}</p>
            <p className="text-muted mt-1 text-caption">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="Issues" action={<Badge>{issues.length}</Badge>} />
        {issues.length === 0 ? (
          <p className="text-muted px-4 py-10 text-center text-body">
            No issues yet. Write the first one and send yourself a test before it goes out.
          </p>
        ) : (
          <Table>
            <Thead columns={["Subject", "Status", "Sent", "Reached", ""]} />
            <tbody>
              {issues.map((issue) => (
                <Tr key={issue.id}>
                  <Td className="text-primary font-semibold">
                    <Link href={`/newsletter/${issue.id}`} className="hover:underline">
                      {issue.subject}
                    </Link>
                  </Td>
                  <Td>
                    <Badge tone={issue.status === "sent" ? "success" : issue.status === "sending" ? "warning" : "neutral"}>
                      {issue.status === "sent" ? "Sent" : issue.status === "sending" ? "Sending" : "Draft"}
                    </Badge>
                  </Td>
                  <Td>{day(issue.sentAt) || `Edited ${day(issue.updatedAt)}`}</Td>
                  <Td>
                    {issue.status === "sent"
                      ? `${issue.recipientCount.toLocaleString("en-GB")}${issue.failedCount ? ` (${issue.failedCount} failed)` : ""}`
                      : ""}
                  </Td>
                  <Td className="text-right whitespace-nowrap">
                    <Link href={`/newsletter/${issue.id}`}>
                      <Button type="button" size="sm" variant="ghost" aria-label={`Open ${issue.subject}`}>
                        {issue.status === "draft" ? <RiEditLine size={14} aria-hidden /> : <RiExternalLinkLine size={14} aria-hidden />}
                      </Button>
                    </Link>
                    {issue.status === "draft" ? <DeleteIssueButton id={issue.id} subject={issue.subject} /> : null}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Subscribers"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1" role="group" aria-label="Filter by status">
                {filters.map((filter) => (
                  <Link
                    key={filter.label}
                    href={link({ status: filter.value || undefined, page: undefined })}
                    aria-current={status === filter.value ? "true" : undefined}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-caption font-semibold transition-colors",
                      status === filter.value
                        ? "border-transparent bg-accent-soft text-accent"
                        : "border-line text-secondary hover:bg-raised",
                    )}
                  >
                    {filter.label}
                  </Link>
                ))}
              </div>
              <DirectorySearch initial={query} label="Search email" />
            </div>
          }
        />

        {rows.length === 0 ? (
          <p className="text-muted px-4 py-10 text-center text-body">
            {query || status ? "No one matches that." : "No one has signed up yet. The box on the website's blog page feeds this list."}
          </p>
        ) : (
          <Table>
            <Thead columns={["Email", "Status", "Signed up from", "Joined", "Confirmed", ""]} />
            <tbody>
              {rows.map((row) => (
                <Tr key={row.id}>
                  <Td className="text-primary font-semibold">{row.email}</Td>
                  <Td>
                    <Badge tone={tones[row.status as SubscriberStatus] ?? "neutral"}>
                      {subscriberStatusLabels[row.status as SubscriberStatus] ?? row.status}
                    </Badge>
                  </Td>
                  <Td>{row.source ?? ""}</Td>
                  <Td>{day(row.createdAt)}</Td>
                  <Td>{day(row.confirmedAt)}</Td>
                  <Td className="text-right">
                    <RemoveSubscriberButton id={row.id} email={row.email} />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}

        {pages > 1 ? (
          <footer className="border-line flex items-center justify-between border-t px-4 py-3 text-caption">
            <span className="text-muted">
              Page {page} of {pages} · {total.toLocaleString("en-GB")} people
            </span>
            <span className="flex gap-2">
              {page > 1 ? (
                <Link href={link({ page: String(page - 1) })}>
                  <Button type="button" size="sm" variant="secondary">
                    Previous
                  </Button>
                </Link>
              ) : null}
              {page < pages ? (
                <Link href={link({ page: String(page + 1) })}>
                  <Button type="button" size="sm" variant="secondary">
                    Next
                  </Button>
                </Link>
              ) : null}
            </span>
          </footer>
        ) : null}
      </Card>
    </>
  );
}
