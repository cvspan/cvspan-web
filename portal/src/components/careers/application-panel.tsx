import Link from "next/link";
import {
  RiArrowDownSLine,
  RiArrowLeftLine,
  RiArrowUpSLine,
  RiDownload2Line,
  RiExternalLinkLine,
  RiFileTextLine,
  RiMailLine,
  RiShareBoxLine,
} from "@remixicon/react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApplicationStageSelect } from "@/components/forms/application-forms";
import { MarkOpened, MarkUnreadButton } from "./applicant-review";
import { fileSize, resumeLabel, splitApplicationNotes } from "@/lib/applications";
import { withBasePath } from "@/lib/base-path";
import { applicationStageLabels, formatDay, relativeDays } from "@/lib/format";
import { statusTone } from "@/lib/tone";

export type PanelApplication = {
  id: string;
  candidateName: string;
  candidateEmail: string;
  stage: string;
  notes: string | null;
  createdAt: Date;
  openedAt: Date | null;
  openedBy: string | null;
  resumeName: string | null;
  resumeSize: number | null;
  resumeType: string | null;
};

type Other = { id: string; jobId: string; title: string; stage: string };

/** Previous / next within the list beside the panel, and where "back" goes on a phone. */
export type PanelNavigation = {
  position: number;
  total: number;
  previousHref: string | null;
  nextHref: string | null;
  listHref: string;
};

const iconButton =
  "text-secondary hover:bg-raised hover:text-primary border-line-strong flex size-8 items-center justify-center rounded-md border transition-colors aria-disabled:pointer-events-none aria-disabled:opacity-40";

/**
 * Everything about one application in a single scrolling column: who they are, the stage, what they
 * wrote, other roles they applied for, and their CV previewed in place, so a reviewer can read one
 * application after another without opening files or tabs.
 */
export function ApplicationPanel({
  jobId,
  application,
  others,
  navigation,
  autoOpened = false,
}: {
  jobId: string;
  application: PanelApplication;
  others: Other[];
  navigation?: PanelNavigation;
  /** Shown because it is first in the list, not because someone chose it. */
  autoOpened?: boolean;
}) {
  const { message, portfolio } = splitApplicationNotes(application.notes);
  const unread = application.openedAt === null;
  const kind = resumeLabel(application.resumeType);
  const resumeUrl = withBasePath(`/api/applications/${application.id}/resume`);
  const firstName = application.candidateName.split(" ")[0];

  return (
    <article aria-label={`Application from ${application.candidateName}`} className="flex min-h-full flex-col">
      <MarkOpened applicationId={application.id} unread={unread} wideOnly={autoOpened} />

      <header className="border-line bg-card sticky top-0 z-[1] flex flex-col gap-3 border-b px-5 py-4">
        {navigation ? (
          <div className="flex items-center gap-2">
            <Link
              href={navigation.listHref}
              scroll={false}
              className="text-muted hover:text-primary mr-auto flex items-center gap-1 text-caption lg:hidden"
            >
              <RiArrowLeftLine size={14} aria-hidden />
              All applicants
            </Link>
            <span className="text-muted tabular ml-auto text-caption">
              {navigation.position} of {navigation.total}
              <span className="hidden xl:inline"> · J / K to move</span>
            </span>
            <Link
              href={navigation.previousHref ?? "#"}
              scroll={false}
              prefetch={false}
              aria-disabled={!navigation.previousHref}
              aria-label="Previous applicant"
              title="Previous (K)"
              className={iconButton}
            >
              <RiArrowUpSLine size={18} aria-hidden />
            </Link>
            <Link
              href={navigation.nextHref ?? "#"}
              scroll={false}
              prefetch={false}
              aria-disabled={!navigation.nextHref}
              aria-label="Next applicant"
              title="Next (J)"
              className={iconButton}
            >
              <RiArrowDownSLine size={18} aria-hidden />
            </Link>
          </div>
        ) : null}

        <div className="flex flex-wrap items-start gap-3">
          <Avatar name={application.candidateName} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-primary flex flex-wrap items-center gap-2 text-title font-semibold">
              {application.candidateName}
              {unread ? <Badge tone="accent">New</Badge> : null}
            </h2>
            <p className="text-muted truncate text-body">
              {application.candidateEmail} · Applied {formatDay(application.createdAt)} ({relativeDays(application.createdAt)})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ApplicationStageSelect applicationId={application.id} stage={application.stage} name={application.candidateName} />
          <a href={`mailto:${application.candidateEmail}`}>
            <Button type="button" size="sm" variant="secondary">
              <RiMailLine size={16} aria-hidden />
              Email {firstName}
            </Button>
          </a>
          {application.resumeName ? (
            <a href={resumeUrl} download>
              <Button type="button" size="sm" variant="secondary">
                <RiDownload2Line size={16} aria-hidden />
                Download CV
              </Button>
            </a>
          ) : null}
          {!unread ? <MarkUnreadButton applicationId={application.id} /> : null}
          {navigation ? (
            <Link
              href={`/careers/${jobId}/applicants/${application.id}`}
              className="text-muted hover:text-primary ml-auto flex items-center gap-1 text-caption"
              title="Open this application on its own page"
            >
              <RiShareBoxLine size={14} aria-hidden />
              Full page
            </Link>
          ) : null}
        </div>
      </header>

      <div className="flex flex-col gap-6 px-5 py-5">
        <dl className="grid gap-x-6 gap-y-3 text-body sm:grid-cols-2">
          <div>
            <dt className="text-muted text-caption">Stage</dt>
            <dd className="mt-0.5">
              <Badge tone={statusTone(application.stage)}>{applicationStageLabels[application.stage as keyof typeof applicationStageLabels]}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-muted text-caption">Portfolio</dt>
            <dd className="mt-0.5 min-w-0">
              {portfolio ? (
                <a
                  href={portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent inline-flex max-w-full items-center gap-1 font-medium hover:underline"
                >
                  <span className="truncate">{portfolio.replace(/^https?:\/\//, "")}</span>
                  <RiExternalLinkLine size={14} aria-hidden className="shrink-0" />
                </a>
              ) : (
                <span className="text-muted">Not given</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-muted text-caption">Email</dt>
            <dd className="mt-0.5 min-w-0">
              <a href={`mailto:${application.candidateEmail}`} className="text-accent font-medium break-all hover:underline">
                {application.candidateEmail}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-muted text-caption">Opened</dt>
            <dd className="text-secondary mt-0.5">
              {application.openedAt
                ? `${application.openedBy ? `By ${application.openedBy}, ` : ""}${formatDay(application.openedAt)}`
                : "Not yet"}
            </dd>
          </div>
        </dl>

        <section>
          <h3 className="text-primary mb-1.5 text-body font-semibold">Message</h3>
          {message ? (
            <p className="text-secondary max-w-170 text-body whitespace-pre-line">{message}</p>
          ) : (
            <p className="text-muted text-body">They did not add a message.</p>
          )}
        </section>

        {others.length > 0 ? (
          <section>
            <h3 className="text-primary mb-2 text-body font-semibold">Also applied for</h3>
            <ul className="flex flex-wrap gap-2">
              {others.map((other) => (
                <li key={other.id}>
                  <Link
                    href={`/careers/${other.jobId}/applicants?a=${other.id}`}
                    className="border-line-strong hover:bg-raised text-primary flex items-center gap-2 rounded-md border py-1 pr-1.5 pl-2.5 text-body font-medium"
                  >
                    {other.title}
                    <Badge tone={statusTone(other.stage)}>{applicationStageLabels[other.stage as keyof typeof applicationStageLabels]}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-primary text-body font-semibold">CV</h3>
            {application.resumeName ? (
              <>
                <span className="text-muted flex min-w-0 items-center gap-1.5 text-caption">
                  <RiFileTextLine size={14} aria-hidden className="shrink-0" />
                  <span className="truncate">{application.resumeName}</span>
                  {application.resumeSize ? <span>· {fileSize(application.resumeSize)}</span> : null}
                </span>
                <a
                  href={`${resumeUrl}?view=1`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent ml-auto flex items-center gap-1 text-caption font-medium hover:underline"
                >
                  <RiExternalLinkLine size={14} aria-hidden />
                  Open in new tab
                </a>
              </>
            ) : null}
          </div>

          {!application.resumeName ? (
            <p className="text-muted text-body">No CV was attached.</p>
          ) : kind === "DOC" ? (
            <p className="bg-app border-line text-secondary rounded-lg border px-4 py-6 text-center text-body">
              This is an older Word file (.doc), which cannot be shown in the browser. Download it to read it.
            </p>
          ) : (
            /* The CV in place: a PDF in the browser's own viewer, a Word file as a page of its text. */
            <iframe
              key={application.id}
              title={`CV of ${application.candidateName}`}
              src={kind === "PDF" ? `${resumeUrl}?view=1#view=FitH` : `${resumeUrl}?view=1&embed=1`}
              loading="lazy"
              className="border-line bg-app h-[75vh] min-h-120 w-full rounded-lg border"
            />
          )}
        </section>
      </div>
    </article>
  );
}
