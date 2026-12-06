import Link from "next/link";
import { notFound } from "next/navigation";
import { RiArrowLeftLine } from "@remixicon/react";
import { Card } from "@/components/ui/card";
import { ApplicationPanel } from "@/components/careers/application-panel";
import { getApplicationDetail, getJobById, getOtherApplicationsByEmail } from "@/db/queries";
import { atLeast } from "@/lib/roles";
import { requireUser } from "@/lib/session";
import { isUuid } from "@/lib/ids";

export const metadata = { title: "Application" };

/** One application on its own page, for a link to share or a wide CV. Same panel as the list view. */
export default async function ApplicationPage({
  params,
}: {
  params: Promise<{ id: string; applicationId: string }>;
}) {
  const { id, applicationId } = await params;
  if (!isUuid(id) || !isUuid(applicationId)) notFound();
  const user = await requireUser();
  if (!atLeast(user.viewRole, "hr")) notFound();

  const [job, application] = await Promise.all([getJobById(id), getApplicationDetail(id, applicationId)]);
  if (!job || !application) notFound();

  const others = await getOtherApplicationsByEmail(application.candidateEmail, application.id);

  return (
    <>
      <Link
        href={`/careers/${id}/applicants?a=${application.id}`}
        className="text-muted hover:text-primary flex w-fit items-center gap-1 text-caption"
      >
        <RiArrowLeftLine size={14} aria-hidden />
        Applicants for {job.title}
      </Link>

      <Card className="mx-auto w-full max-w-240">
        <ApplicationPanel jobId={id} application={application} others={others} />
      </Card>
    </>
  );
}
