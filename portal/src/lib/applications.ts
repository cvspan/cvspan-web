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
