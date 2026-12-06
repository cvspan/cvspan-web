"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setApplicationStage } from "@/app/actions/applications";
import { applicationStageLabels } from "@/lib/format";
import { applicationStages } from "@/lib/applications";
import { Select } from "@/components/ui/select";
import { showError } from "@/components/ui/feedback";

/** Moves a candidate between pipeline stages straight from the table. */
export function ApplicationStageSelect({ applicationId, stage, name }: { applicationId: string; stage: string; name: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      aria-label={`Stage for ${name}`}
      value={stage}
      disabled={pending}
      onChange={(event) =>
        startTransition(async () => {
          const result = await setApplicationStage(applicationId, event.target.value);
          if (!result.ok) showError(result.error);
          router.refresh();
        })
      }
      className="border-line-strong text-primary bg-card hover:bg-raised h-8 min-w-30 rounded-md border px-2.5 text-body font-medium outline-none aria-expanded:border-brand aria-expanded:ring-3 aria-expanded:ring-brand/20"
    >
      {applicationStages.map((value) => (
        <option key={value} value={value}>
          {applicationStageLabels[value]}
        </option>
      ))}
    </Select>
  );
}
