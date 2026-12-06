import { eq } from "drizzle-orm";
import { activeUserId } from "@/lib/session";
import { db } from "@/db";
import { applicationResumes, users } from "@/db/schema";
import { atLeast, tierOf } from "@/lib/roles";
import { withBasePath } from "@/lib/base-path";
import { docxToHtml, resumeKind, viewerPage } from "@/lib/resume-view";

/**
 * A candidate's CV, for staff who can see applicants. Never cached or served publicly: it is
 * personal data sent by someone outside the company.
 *
 * By default the file downloads. With ?view=1 it opens in the browser: a PDF in the browser's own
 * viewer, a Word .docx as a page of its text. An old .doc file has no preview, only the download.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await activeUserId();
  if (!userId) return new Response("Unauthorised", { status: 401 });

  /** The database decides the role, not the token. */
  const [account] = await db
    .select({ role: users.role, isHr: users.isHr, isManagement: users.isManagement, status: users.status })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!account || (account.status !== "active" && account.status !== "invited") || !atLeast(tierOf(account), "hr")) {
    return new Response("Forbidden", { status: 403 });
  }

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });

  const [row] = await db.select().from(applicationResumes).where(eq(applicationResumes.applicationId, id)).limit(1);
  if (!row) return new Response("Not found", { status: 404 });

  const query = new URL(request.url).searchParams;
  const wantsView = query.get("view") === "1";
  const embed = query.get("embed") === "1";
  const kind = resumeKind(row.contentType);

  if (wantsView && kind === "pdf") {
    return new Response(new Uint8Array(row.data), {
      headers: {
        "content-type": row.contentType,
        "content-length": String(row.size),
        "content-disposition": `inline; filename="${row.filename}"`,
        "x-content-type-options": "nosniff",
        "cache-control": "private, no-store",
      },
    });
  }

  if (wantsView) {
    const downloadHref = withBasePath(`/api/applications/${id}/resume`);
    let page: string;
    if (kind === "docx") {
      try {
        const bodyHtml = await docxToHtml(Buffer.from(row.data));
        page = viewerPage({
          filename: row.filename,
          downloadHref,
          embed,
          bodyHtml: bodyHtml.trim() ? bodyHtml : undefined,
          notice: "There is no text in this file to show. Download it to open it.",
        });
      } catch {
        page = viewerPage({
          filename: row.filename,
          downloadHref,
          embed,
          notice: "This file could not be read here. Download it to open it.",
        });
      }
    } else {
      page = viewerPage({
        filename: row.filename,
        downloadHref,
        embed,
        notice: "This is an older Word file (.doc), which cannot be shown in the browser. Download it to open it.",
      });
    }
    return new Response(page, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        /** The page holds a stranger's text, so it may run nothing and load nothing. */
        "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
        "x-content-type-options": "nosniff",
        "cache-control": "private, no-store",
      },
    });
  }

  return new Response(new Uint8Array(row.data), {
    headers: {
      "content-type": row.contentType,
      "content-length": String(row.size),
      "content-disposition": `attachment; filename="${row.filename}"`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}
