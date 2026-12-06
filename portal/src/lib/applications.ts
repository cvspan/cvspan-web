export const applicationStages = ["applied", "screening", "interview", "offer", "hired", "rejected"] as const;
export type ApplicationStage = (typeof applicationStages)[number];

/**
 * What an applicant wrote, split from the portfolio link the website form adds under it
 * ("Portfolio: https://..."), so each can be shown properly.
 */
export function splitApplicationNotes(notes: string | null) {
  if (!notes) return { message: "", portfolio: null as string | null };
  let portfolio: string | null = null;
  const parts: string[] = [];
  for (const block of notes.split(/\n\n/)) {
    const match = /^Portfolio:\s*(https?:\/\/\S+)\s*$/i.exec(block.trim());
    if (match) portfolio = match[1];
    else parts.push(block);
  }
  return { message: parts.join("\n\n").trim(), portfolio };
}

/** "184 KB", "1.2 MB". */
export function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** The list filters on a role's applicants page: everyone, the unread ones, or one stage. */
export type ApplicantFilter = "all" | "unread" | ApplicationStage;

export function readFilter(value: string | undefined): ApplicantFilter {
  if (value === "unread") return "unread";
  if (value && (applicationStages as readonly string[]).includes(value)) return value as ApplicationStage;
  return "all";
}

export function filterApplications<T extends { stage: string; openedAt: Date | string | null }>(
  list: T[],
  filter: ApplicantFilter,
) {
  if (filter === "all") return list;
  if (filter === "unread") return list.filter((item) => item.openedAt === null);
  return list.filter((item) => item.stage === filter);
}

/** Where one application sits in a list, and its neighbours, for previous / next. */
export function applicantNeighbours<T extends { id: string }>(list: T[], id: string) {
  const index = list.findIndex((item) => item.id === id);
  if (index === -1) return { index: -1, previous: null, next: null };
  return { index, previous: list[index - 1] ?? null, next: list[index + 1] ?? null };
}

/** "PDF", "DOCX" or "DOC" for a stored CV's content type. */
export function resumeLabel(contentType: string | null) {
  if (contentType === "application/pdf") return "PDF";
  if (contentType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "DOCX";
  if (contentType === "application/msword") return "DOC";
  return null;
}

/** Applications per website view, as a whole percentage. Nothing to say before anyone has viewed. */
export function applyRate(views: number, applications: number) {
  if (views <= 0) return null;
  return `${Math.min(100, Math.round((applications / views) * 100))}%`;
}
