/*
 * The two emails the portal sends. Plain words, one button. Every value that comes from a person is
 * escaped before it goes into the HTML. Kept free of the server so it can be tested on its own.
 *
 * Built for mail apps, not browsers: tables, inline styles, PNG images (SVG is dropped by Gmail and
 * Outlook). Dark mode is a small <style> block for apps that support it; the brand header and the
 * social buttons look the same in both modes, so apps that force their own dark colours stay readable.
 */

import type { Email } from "./email";
import { BASE_PATH } from "./base-path";

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const BRAND = "#1A1AFF";
const FONT = "Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";

/** The same six places the website footer links to. */
const SOCIALS = [
  { file: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/company/cvspanofficial" },
  { file: "instagram", label: "Instagram", href: "https://www.instagram.com/cvspanofficial" },
  { file: "facebook", label: "Facebook", href: "https://www.facebook.com/CVSpanOfficial" },
  { file: "x", label: "X", href: "https://x.com/Cvspanofficial" },
  { file: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@cvspanofficial" },
  { file: "youtube", label: "YouTube", href: "https://www.youtube.com/@cvspantv" },
];

function websiteUrl() {
  return (process.env.NEXT_PUBLIC_WEBSITE_URL || "https://www.cvspan.com").replace(/\/+$/, "");
}

function legalLinks() {
  const site = websiteUrl();
  return [
    { label: "Privacy Policy", href: `${site}/legal/privacy-policy` },
    { label: "Terms of Use", href: `${site}/legal/terms-of-use` },
    { label: "Cookie Policy", href: `${site}/legal/cookie-policy` },
  ];
}

const DISCLAIMER =
  "This email is for the person it was sent to and may hold private information. If it reached you by mistake, please delete it and do not use the link. CVSpan will never ask for your password by email.";

type Layout = {
  /** The grey line some inboxes show beside the subject. */
  preheader: string;
  heading: string;
  intro: string;
  /** A short fact about the link, shown in a soft box. */
  note: string;
  button: { label: string; url: string };
  /** Said under the button, for someone who did not expect the email. */
  ignore: string;
  /** Why this person got the email. */
  reason: string;
};

function layout({ preheader, heading, intro, note, button, ignore, reason }: Layout) {
  // Images are served by the portal itself, from the same address the button points to.
  const assets = `${new URL(button.url).origin}${BASE_PATH}/brand/email`;
  const site = websiteUrl();
  const year = new Date().getFullYear();

  const socials = SOCIALS.map(
    (s) =>
      `<td style="padding:0 5px"><a href="${s.href}" target="_blank" style="text-decoration:none"><img src="${assets}/${s.file}.png" width="36" height="36" alt="${s.label}" style="display:block;width:36px;height:36px;border:0;border-radius:18px"></a></td>`,
  ).join("");

  const legal = legalLinks()
    .map((l) => `<a href="${l.href}" target="_blank" class="muted-link" style="color:#6a7083;text-decoration:underline">${l.label}</a>`)
    .join(`<span style="color:#b4b8c6">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>`);

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escape(heading)}</title>
<style>
  :root { color-scheme: light dark; supported-color-schemes: light dark; }
  @media (max-width: 520px) {
    .pad { padding-left: 24px !important; padding-right: 24px !important; }
    .btn a { display: block !important; text-align: center !important; }
    .btn { width: 100% !important; }
  }
  @media (prefers-color-scheme: dark) {
    .page { background: #0a0a12 !important; }
    .card { background: #14141f !important; border-color: #26263a !important; }
    .heading { color: #f4f5fa !important; }
    .text { color: #c9cde0 !important; }
    .muted { color: #8b90a6 !important; }
    .muted-link { color: #8b90a6 !important; }
    .note { background: #1c1c36 !important; border-color: #2f2f5a !important; color: #c9cde0 !important; }
    .rule { border-color: #26263a !important; }
    .btn-cell { background: #3d3dff !important; }
    .link { color: #9a9aff !important; }
  }
  [data-ogsc] .page { background: #0a0a12 !important; }
  [data-ogsc] .card { background: #14141f !important; border-color: #26263a !important; }
  [data-ogsc] .heading { color: #f4f5fa !important; }
  [data-ogsc] .text { color: #c9cde0 !important; }
  [data-ogsc] .muted, [data-ogsc] .muted-link { color: #8b90a6 !important; }
</style>
</head>
<body class="page" style="margin:0;padding:0;background:#f3f4f7;font-family:${FONT};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#f3f4f7">${escape(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="page" style="background:#f3f4f7">
<tr><td align="center" style="padding:32px 16px">

<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" class="card" style="width:100%;max-width:560px;background:#ffffff;border:1px solid #e6e8ee;border-radius:16px;border-collapse:separate;overflow:hidden">
  <tr><td class="pad" bgcolor="${BRAND}" style="background:${BRAND};padding:26px 36px">
    <a href="${site}" target="_blank" style="text-decoration:none"><img src="${assets}/logo-white.png" width="140" height="29" alt="CVSpan" style="display:block;width:140px;height:29px;border:0;color:#ffffff;font-size:22px;font-weight:700"></a>
  </td></tr>
  <tr><td class="pad" style="padding:36px 36px 8px">
    <h1 class="heading" style="margin:0 0 14px;font-family:${FONT};font-size:26px;line-height:34px;font-weight:700;letter-spacing:-0.4px;color:#101322">${escape(heading)}</h1>
    <p class="text" style="margin:0 0 20px;font-family:${FONT};font-size:16px;line-height:26px;color:#2b2f3e">${escape(intro)}</p>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td class="note" style="background:#f0f0ff;border:1px solid #dcdcff;border-radius:10px;padding:12px 16px;font-family:${FONT};font-size:14px;line-height:22px;color:#2b2f3e">${escape(note)}</td></tr></table>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="btn" style="margin:28px 0 8px"><tr><td class="btn-cell" bgcolor="${BRAND}" style="background:${BRAND};border-radius:10px"><a href="${escape(button.url)}" target="_blank" style="display:inline-block;padding:15px 30px;font-family:${FONT};font-size:16px;line-height:20px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px">${escape(button.label)}</a></td></tr></table>
  </td></tr>
  <tr><td class="pad" style="padding:20px 36px 32px">
    <p class="muted" style="margin:0 0 6px;font-family:${FONT};font-size:13px;line-height:20px;color:#6a7083">If the button does not work, copy this address into your browser:</p>
    <p style="margin:0 0 24px;font-family:${FONT};font-size:13px;line-height:20px;word-break:break-all"><a href="${escape(button.url)}" target="_blank" class="link" style="color:${BRAND};text-decoration:underline">${escape(button.url)}</a></p>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td class="rule" style="border-top:1px solid #e8eaf0;font-size:0;line-height:0;height:1px">&nbsp;</td></tr></table>
    <p class="muted" style="margin:18px 0 0;font-family:${FONT};font-size:13px;line-height:20px;color:#6a7083">${escape(ignore)}</p>
  </td></tr>
</table>

<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px">
  <tr><td align="center" style="padding:28px 0 8px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${socials}</tr></table></td></tr>
  <tr><td align="center" class="pad" style="padding:16px 24px 0;font-family:${FONT};font-size:13px;line-height:22px">${legal}</td></tr>
  <tr><td align="center" class="pad muted" style="padding:16px 24px 0;font-family:${FONT};font-size:12px;line-height:19px;color:#6a7083">${escape(reason)}<br><br>${escape(DISCLAIMER)}</td></tr>
  <tr><td align="center" class="muted" style="padding:16px 24px 0;font-family:${FONT};font-size:12px;line-height:18px;color:#6a7083">&copy; ${year} CVSpan. All rights reserved.</td></tr>
</table>

</td></tr>
</table>
</body></html>`;
}

/** The same email as plain text, for apps and readers that do not show HTML. */
function plain(parts: { heading: string; intro: string; note: string; button: { label: string; url: string }; ignore: string; reason: string }) {
  const legal = legalLinks().map((l) => `${l.label}: ${l.href}`).join("\n");
  return [
    parts.heading,
    parts.intro,
    parts.note,
    `${parts.button.label}: ${parts.button.url}`,
    parts.ignore,
    "---",
    parts.reason,
    DISCLAIMER,
    legal,
    `(c) ${new Date().getFullYear()} CVSpan. All rights reserved.`,
  ].join("\n\n");
}

/** Sent when HR or an admin adds someone: a link to choose their own password. */
export function inviteEmail({ name, url, invitedBy }: { name: string; url: string; invitedBy: string }): Omit<Email, "to"> {
  const first = name.split(" ")[0] || "there";
  const parts = {
    preheader: "Choose a password to start. The link works once for 7 days.",
    heading: "You are invited to the CVSpan Portal",
    intro: `Hello ${first}, ${invitedBy} has added you to the CVSpan Portal. Choose a password to start.`,
    note: "The link works once and stays open for 7 days.",
    button: { label: "Choose your password", url },
    ignore: "If you were not expecting this, you can ignore this email.",
    reason: "You got this email because someone at CVSpan added you to the CVSpan Portal.",
  };
  return { subject: "You are invited to the CVSpan Portal", text: plain(parts), html: layout(parts) };
}

/** Sent when someone asks for a new password. */
export function resetEmail({ name, url }: { name: string; url: string }): Omit<Email, "to"> {
  const first = name.split(" ")[0] || "there";
  const parts = {
    preheader: "Set a new password. The link works once for 1 hour.",
    heading: "Set a new password",
    intro: `Hello ${first}, we got a request to set a new password for your CVSpan Portal account.`,
    note: "The link works once and stays open for 1 hour.",
    button: { label: "Set a new password", url },
    ignore: "If you did not ask for this, ignore this email. Your password stays as it is.",
    reason: "You got this email because a new password was asked for on your CVSpan Portal account.",
  };
  return { subject: "Set a new CVSpan Portal password", text: plain(parts), html: layout(parts) };
}
