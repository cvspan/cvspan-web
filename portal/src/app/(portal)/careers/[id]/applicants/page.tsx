import type { Metadata } from "next";
import { recordTitle } from "@/db/queries-titles";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RiArrowLeftLine, RiChat3Line, RiExternalLinkLine, RiFileTextLine, RiInboxLine } from "@remixicon/react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { JobDeleteButton, JobStageSelect } from "@/components/forms/website-forms";
import { ApplicationPanel } from "@/components/careers/application-panel";
import { ApplicantKeys } from "@/components/careers/applicant-review";
import { getApplicationDetail, getApplicationsFor, getJobById, getOtherApplicationsByEmail } from "@/db/queries";
import {
  applicantNeighbours,
  applicationStages,
  applyRate,
  filterApplications,
  readFilter,
  resumeLabel,
  splitApplicationNotes,
  type ApplicantFilter,
} from "@/lib/applications";
import { applicationStageLabels, relativeDays } from "@/lib/format";
import { atLeast } from "@/lib/roles";
import { requireUser } from "@/lib/session";
import { statusTone } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { websiteJobUrl } from "@/lib/website";
import { isUuid } from "@/lib/ids";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const title = await recordTitle("job", (await params).id);
  return { title: title ? `Applicants · ${title}` : "Not found" };
}

/**
 * A role's applicants, LinkedIn style: the list on the left, the chosen application on the right with
 * its CV in place. Choosing someone only changes the address (?a=…), so the list keeps its place and
 * a link to one application can be shared. New applications stand out until someone opens them.
 */
export default async function ApplicantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ a?: string; show?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const user = await requireUser();
  if (!atLeast(user.viewRole, "hr")) notFound();

  const job = await getJobById(id);
  if (!job) notFound();

  const everyone = await getApplicationsFor(id);
  const filter = readFilter(query.show);
  const people = filterApplications(everyone, filter);
  const unreadCount = everyone.filter((person) => person.openedAt === null).length;

  /** The chosen application, or on a wide screen the first one, so the panel is never empty. */
  const chosenId = query.a && people.some((person) => person.id === query.a) ? query.a : (people[0]?.id ?? null);
  const autoOpened = Boolean(chosenId) && chosenId !== query.a;
  const application = chosenId ? await getApplicationDetail(id, chosenId) : null;
  const others = application ? await getOtherApplicationsByEmail(application.candidateEmail, application.id) : [];

  const base = `/careers/${id}/applicants`;
  const hrefFor = (applicationId: string | null, show: ApplicantFilter = filter) => {
    const search = new URLSearchParams();
    if (show !== "all") search.set("show", show);
    if (applicationId) search.set("a", applicationId);
    const text = search.toString();
    return text ? `${base}?${text}` : base;
  };

  const { index, previous, next } = chosenId
    ? applicantNeighbours(people, chosenId)
    : { index: -1, previous: null, next: null };

  const tabs: { key: ApplicantFilter; label: string; count: number }[] = [
    { key: "all", label: "All", count: everyone.length },
    { key: "unread", label: "Unread", count: unreadCount },
    ...applicationStages.map((stage) => ({
      key: stage,
      label: applicationStageLabels[stage],
      count: everyone.filter((person) => person.stage === stage).length,
    })),
  ];

  const stats = [
    { label: "Website views", value: job.views.toLocaleString("en-GB") },
    { label: "Applications", value: everyone.length.toLocaleString("en-GB") },
    { label: "Unread", value: unreadCount.toLocaleString("en-GB") },
    { label: "Apply rate", value: applyRate(job.views, everyone.length) ?? "—" },
  ];

  return (
    <>
      <Link href="/careers" className="text-muted hover:text-primary flex w-fit items-center gap-1 text-caption">
        <RiArrowLeftLine size={14} aria-hidden />
        Careers
      </Link>

      <PageHeader
        pretitle="Applicants"
        title={job.title}
        actions={
          <>
            <JobStageSelect jobId={job.id} stage={job.stage} title={job.title} />
            {job.stage === "open" ? (
              <a href={websiteJobUrl(job.slug)} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary" type="button">
                  <RiExternalLinkLine size={16} aria-hidden />
                  View on website
                </Button>
              </a>
            ) : null}
            <Link href={`/careers/${id}`}>
              <Button variant="secondary" type="button">
                Edit listing
              </Button>
            </Link>
            {atLeast(user.role, "hr") ? (
              <JobDeleteButton
                jobId={job.id}
                title={job.title}
                stage={job.stage}
                applicants={everyone.length}
                goToList
                withLabel
              />
            ) : null}
          </>
        }
      />

      {/* The numbers that matter for a listing, in one quiet strip. */}
      <Card className="bg-line grid grid-cols-2 gap-px sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-card px-4 py-3">
            <p className="text-muted text-caption font-medium">{stat.label}</p>
            <p className="text-primary tabular text-title font-semibold">{stat.value}</p>
          </div>
        ))}
      </Card>

      <nav aria-label="Filter applicants" className="relative -mb-1 flex gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const active = tab.key === filter;
          return (
            <Link
              key={tab.key}
              href={hrefFor(null, tab.key)}
              scroll={false}
              prefetch={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-body font-medium whitespace-nowrap transition-colors",
                active ? "bg-card text-primary border-line-strong border shadow-card" : "text-muted hover:text-primary hover:bg-raised",
              )}
            >
              {tab.key === "unread" && tab.count > 0 ? <span className="bg-brand size-1.5 rounded-full" aria-hidden /> : null}
              {tab.label}
              <span className={cn("tabular text-caption", active ? "text-secondary" : "text-muted")}>{tab.count}</span>
            </Link>
          );
        })}
      </nav>

      {people.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 px-4 py-16 text-center">
          <RiInboxLine size={28} className="text-muted" aria-hidden />
          <p className="text-primary text-body font-semibold">
            {everyone.length === 0 ? "No applications yet" : "Nothing here"}
          </p>
          <p className="text-muted max-w-90 text-body">
            {everyone.length === 0
              ? "They appear here as soon as someone applies from the careers page on the website."
              : "No applications match this filter."}
          </p>
        </Card>
      ) : (
        <Card className="grid lg:h-[calc(100dvh-5rem)] lg:min-h-140 lg:grid-cols-[minmax(18rem,22rem)_minmax(0,1fr)]">
          <ApplicantKeys
            previousHref={previous ? hrefFor(previous.id) : null}
            nextHref={next ? hrefFor(next.id) : null}
          />

          {/* On a phone the list and the application take turns; on a wide screen they sit side by side. */}
          <ul
            aria-label="Applicants"
            className={cn("border-line overflow-y-auto lg:border-r", query.a && application ? "hidden lg:block" : "block")}
          >
            {people.map((person) => {
              const selected = person.id === chosenId;
              const unread = person.openedAt === null;
              const label = resumeLabel(person.resumeType);
              const hasMessage = Boolean(splitApplicationNotes(person.notes).message);
              return (
                <li key={person.id} className="border-line border-b last:border-b-0">
                  <Link
                    href={hrefFor(person.id)}
                    scroll={false}
                    prefetch={false}
                    aria-current={selected ? "true" : undefined}
                    className={cn(
                      "flex gap-3 px-4 py-3 transition-colors",
                      /* Picked automatically, it only shows as chosen where the panel is beside the list. */
                      selected && !autoOpened && "bg-accent-soft shadow-[inset_3px_0_0_var(--accent-primary)]",
                      selected && autoOpened && "lg:bg-accent-soft lg:shadow-[inset_3px_0_0_var(--accent-primary)]",
                      !selected && "hover:bg-app",
                    )}
                  >
                    <span className="relative shrink-0">
                      <Avatar name={person.candidateName} />
                      {unread ? (
                        <span className="bg-brand ring-card absolute -top-0.5 -right-0.5 size-2.5 rounded-full ring-2" />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-body",
                            unread ? "text-primary font-semibold" : "text-secondary font-medium",
                          )}
                        >
                          {person.candidateName}
                          {unread ? <span className="sr-only"> (unread)</span> : null}
                        </span>
                        <span className={cn("shrink-0 text-caption", unread ? "text-accent font-medium" : "text-muted")}>
                          {relativeDays(person.createdAt)}
                        </span>
                      </span>
                      <span className="text-muted block truncate text-caption">{person.candidateEmail}</span>
                      <span className="mt-1.5 flex items-center gap-2">
                        <Badge tone={statusTone(person.stage)}>{applicationStageLabels[person.stage]}</Badge>
                        {label ? (
                          <span className="text-muted flex items-center gap-1 text-caption" title="CV attached">
                            <RiFileTextLine size={13} aria-hidden />
                            {label}
                          </span>
                        ) : null}
                        {hasMessage ? (
                          <span className="text-muted flex items-center" title="Wrote a message">
                            <RiChat3Line size={13} aria-hidden />
                            <span className="sr-only">Wrote a message</span>
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className={cn("min-w-0 overflow-y-auto", query.a && application ? "block" : "hidden lg:block")}>
            {application ? (
              <ApplicationPanel
                jobId={id}
                application={application}
                others={others}
                autoOpened={autoOpened}
                navigation={{
                  position: index + 1,
                  total: people.length,
                  previousHref: previous ? hrefFor(previous.id) : null,
                  nextHref: next ? hrefFor(next.id) : null,
                  listHref: hrefFor(null),
                }}
              />
            ) : null}
          </div>
        </Card>
      )}
    </>
  );
}
