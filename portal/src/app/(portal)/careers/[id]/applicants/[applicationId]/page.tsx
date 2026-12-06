import Link from "next/link";
import { notFound } from "next/navigation";
import { RiArrowLeftLine, RiDownload2Line, RiEyeLine, RiExternalLinkLine, RiFileTextLine, RiMailLine } from "@remixicon/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { ApplicationStageSelect } from "@/components/forms/application-forms";
import { getApplicationDetail, getJobById, getOtherApplicationsByEmail } from "@/db/queries";
import { fileSize, splitApplicationNotes } from "@/lib/applications";
import { withBasePath } from "@/lib/base-path";
import { applicationStageLabels, formatDay, relativeDays } from "@/lib/format";
import { atLeast } from "@/lib/roles";
import { requireUser } from "@/lib/session";
import { statusTone } from "@/lib/tone";

export const metadata = { title: "Application" };

/** One application in full: who, when, their message and portfolio, the résumé, and the stage. */
export default async function ApplicationPage({
  params,
}: {
  params: Promise<{ id: string; applicationId: string }>;
}) {
  const { id, applicationId } = await params;
  const user = await requireUser();
  if (!atLeast(user.viewRole, "hr")) notFound();

  const [job, application] = await Promise.all([getJobById(id), getApplicationDetail(id, applicationId)]);
  if (!job || !application) notFound();

  const others = await getOtherApplicationsByEmail(application.candidateEmail, application.id);
  const { message, portfolio } = splitApplicationNotes(application.notes);

  return (
    <>
      <Link
        href={`/careers/${id}/applicants`}
        className="text-muted hover:text-primary flex items-center gap-1 text-caption"
      >
        <RiArrowLeftLine size={14} aria-hidden />
        Applicants for {job.title}
      </Link>

      <PageHeader
        pretitle="Application"
        title={application.candidateName}
        actions={
          <>
            <ApplicationStageSelect
              applicationId={application.id}
              stage={application.stage}
              name={application.candidateName}
            />
            <a href={`mailto:${application.candidateEmail}`}>
              <Button variant="secondary" type="button">
                <RiMailLine size={18} aria-hidden />
                Email {application.candidateName.split(" ")[0]}
              </Button>
            </a>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <Card>
            <CardHeader title="Their message" />
            <div className="px-4 py-4">
              {message ? (
                <p className="text-secondary max-w-170 text-para whitespace-pre-line">{message}</p>
              ) : (
                <p className="text-muted text-body">They did not add a message.</p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Resume" />
            <div className="flex flex-wrap items-center gap-4 px-4 py-4">
              {application.resumeName ? (
                <>
                  <span className="bg-accent-soft text-accent flex size-11 items-center justify-center rounded-lg">
                    <RiFileTextLine size={22} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-primary block truncate text-body font-semibold">{application.resumeName}</span>
                    <span className="text-muted text-caption">
                      {application.resumeSize ? fileSize(application.resumeSize) : ""}
                    </span>
                  </span>
                  <span className="flex gap-2">
                    {/* Opens in a new tab: a PDF in the browser's viewer, a Word file as a page of its text. */}
                    <a
                      href={withBasePath(`/api/applications/${application.id}/resume?view=1`)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button type="button" variant="secondary">
                        <RiEyeLine size={18} aria-hidden />
                        View
                      </Button>
                    </a>
                    <a href={withBasePath(`/api/applications/${application.id}/resume`)} download>
                      <Button type="button">
                        <RiDownload2Line size={18} aria-hidden />
                        Download
                      </Button>
                    </a>
                  </span>
                </>
              ) : (
                <p className="text-muted text-body">No resume was attached.</p>
              )}
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="Details" />
            <dl className="divide-line divide-y">
              {[
                ["Role", job.title],
                ["Stage", applicationStageLabels[application.stage]],
                ["Applied", `${formatDay(application.createdAt)} (${relativeDays(application.createdAt)})`],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 px-4 py-3 text-body">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-primary text-right font-medium">{value}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-4 px-4 py-3 text-body">
                <dt className="text-muted">Email</dt>
                <dd className="min-w-0 text-right">
                  <a href={`mailto:${application.candidateEmail}`} className="text-accent break-all font-medium">
                    {application.candidateEmail}
                  </a>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3 text-body">
                <dt className="text-muted">Portfolio</dt>
                <dd className="min-w-0 text-right">
                  {portfolio ? (
                    <a
                      href={portfolio}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent inline-flex max-w-full items-center gap-1 font-medium"
                    >
                      <span className="truncate">{portfolio.replace(/^https?:\/\//, "")}</span>
                      <RiExternalLinkLine size={14} aria-hidden className="shrink-0" />
                    </a>
                  ) : (
                    <span className="text-muted">Not given</span>
                  )}
                </dd>
              </div>
            </dl>
          </Card>

          {others.length > 0 ? (
            <Card>
              <CardHeader title="Also applied for" />
              <ul className="divide-line divide-y">
                {others.map((other) => (
                  <li key={other.id}>
                    <Link
                      href={`/careers/${other.jobId}/applicants/${other.id}`}
                      className="hover:bg-raised flex items-center justify-between gap-3 px-4 py-3 text-body"
                    >
                      <span className="text-primary min-w-0 truncate font-medium">{other.title}</span>
                      <Badge tone={statusTone(other.stage)}>{applicationStageLabels[other.stage]}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
