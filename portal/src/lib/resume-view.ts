import mammoth from "mammoth";
import sanitizeHtml from "sanitize-html";

/**
 * Showing a candidate's CV in the browser. A PDF opens in the browser's own viewer. A Word file
 * (.docx) is turned into plain HTML here, on the server, so nothing is sent to an outside service:
 * CVs are personal data. The old .doc format cannot be read without a converter, so it is download only.
 */

export type ResumeKind = "pdf" | "docx" | "doc";

export function resumeKind(contentType: string): ResumeKind | null {
  if (contentType === "application/pdf") return "pdf";
  if (contentType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "docx";
  if (contentType === "application/msword") return "doc";
  return null;
}

/** The converted document is a stranger's file, so only plain text structure is kept. */
const cleanOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "h1", "h2", "h3", "h4", "h5", "h6",
    "strong", "em", "u", "s", "sup", "sub",
    "ul", "ol", "li",
    "table", "thead", "tbody", "tr", "td", "th",
    "a",
  ],
  allowedAttributes: { a: ["href", "target", "rel"], td: ["colspan", "rowspan"], th: ["colspan", "rowspan"] },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => ({ tagName, attribs: { ...attribs, target: "_blank", rel: "noopener noreferrer" } }),
  },
};

export function cleanConvertedHtml(html: string) {
  return sanitizeHtml(html, cleanOptions);
}

/** The text and layout of a .docx as safe HTML. Pictures are left out. */
export async function docxToHtml(bytes: Buffer) {
  const result = await mammoth.convertToHtml(
    { buffer: bytes },
    { convertImage: mammoth.images.imgElement(async () => ({ src: "" })) },
  );
  return cleanConvertedHtml(result.value);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** A page around the document: its name, a Download button, and the text on a paper-like sheet. */
export function viewerPage({
  filename,
  bodyHtml,
  notice,
  downloadHref,
  embed = false,
}: {
  filename: string;
  /** Shown inside the portal's applicant panel, which has its own title and Download button. */
  embed?: boolean;
  /** Already cleaned HTML. */
  bodyHtml?: string;
  /** Shown instead of the document when it cannot be previewed. */
  notice?: string;
  downloadHref: string;
}) {
  const name = escapeHtml(filename);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${name}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #f4f4f5; color: #18181b; font: 16px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  header { position: sticky; top: 0; display: flex; align-items: center; gap: 16px; padding: 12px 24px; background: #fff; border-bottom: 1px solid #e4e4e7; }
  header span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
  header small { display: block; color: #71717a; font-weight: 400; font-size: 13px; }
  a.button { flex: none; padding: 9px 16px; border-radius: 8px; background: #2437f2; color: #fff; font-weight: 600; text-decoration: none; }
  main { max-width: 820px; margin: 24px auto; padding: 56px 64px; background: #fff; border: 1px solid #e4e4e7; border-radius: 8px; overflow-wrap: anywhere; }
  main h1, main h2, main h3, main h4 { line-height: 1.3; margin: 1.4em 0 0.4em; }
  main h1:first-child, main h2:first-child, main p:first-child { margin-top: 0; }
  main p { margin: 0 0 0.8em; }
  main table { border-collapse: collapse; width: 100%; margin: 0 0 1em; }
  main td, main th { border: 1px solid #e4e4e7; padding: 6px 10px; text-align: left; vertical-align: top; }
  main a { color: #2437f2; }
  .notice { color: #52525b; }
  body.embed { background: #fff; }
  body.embed header { display: none; }
  body.embed main { margin: 0; max-width: none; border: 0; border-radius: 0; padding: 32px 36px; }
  @media (max-width: 700px) { main { margin: 0; border-radius: 0; border-width: 1px 0; padding: 28px 20px; } header { padding: 12px 16px; } }
</style>
</head>
<body${embed ? ' class="embed"' : ""}>
<header>
  <span>${name}<small>Preview of the text. Pictures and exact layout are left out; download the file for the original.</small></span>
  <a class="button" href="${escapeHtml(downloadHref)}">Download</a>
</header>
<main>${bodyHtml ? bodyHtml : `<p class="notice">${escapeHtml(notice ?? "This file cannot be previewed.")}</p>`}</main>
</body>
</html>`;
}
