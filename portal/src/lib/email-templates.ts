/*
 * The two emails the portal sends. Plain words, one button. Every value that comes from a person is
 * escaped before it goes into the HTML. Kept free of the server so it can be tested on its own.
 */

import type { Email } from "./email";

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function layout(heading: string, paragraphs: string[], button: { label: string; url: string }, footer: string) {
  const body = paragraphs.map((text) => `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#1f2937">${escape(text)}</p>`).join("");
  return `<!doctype html>
<html lang="en"><body style="margin:0;padding:24px;background:#f3f4f6;font-family:Inter,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px;padding:32px">
<tr><td>
<p style="margin:0 0 24px;font-size:22px;font-weight:700;color:#1515cc;letter-spacing:-0.5px">CVSpan</p>
<h1 style="margin:0 0 16px;font-size:22px;line-height:28px;color:#111827">${escape(heading)}</h1>
${body}
<p style="margin:24px 0"><a href="${escape(button.url)}" style="display:inline-block;background:#1515cc;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:12px 22px;border-radius:8px">${escape(button.label)}</a></p>
<p style="margin:0 0 8px;font-size:13px;line-height:20px;color:#6b7280">If the button does not work, copy this address into your browser:</p>
<p style="margin:0 0 24px;font-size:13px;line-height:20px;color:#6b7280;word-break:break-all">${escape(button.url)}</p>
<p style="margin:0;font-size:13px;line-height:20px;color:#6b7280">${escape(footer)}</p>
</td></tr></table>
</td></tr></table>
</body></html>`;
}

/** Sent when HR or an admin adds someone: a link to choose their own password. */
export function inviteEmail({ name, url, invitedBy }: { name: string; url: string; invitedBy: string }): Omit<Email, "to"> {
  const first = name.split(" ")[0] || "there";
  const lines = [
    `Hello ${first}, ${invitedBy} has added you to the CVSpan Portal.`,
    "Choose a password to start. The link works once and stays open for 7 days.",
  ];
  return {
    subject: "You are invited to the CVSpan Portal",
    text: `${lines.join("\n\n")}\n\nChoose your password: ${url}\n\nIf you were not expecting this, you can ignore this email.`,
    html: layout(
      "You are invited to the CVSpan Portal",
      lines,
      { label: "Choose your password", url },
      "If you were not expecting this, you can ignore this email.",
    ),
  };
}

/** Sent when someone asks for a new password. */
export function resetEmail({ name, url }: { name: string; url: string }): Omit<Email, "to"> {
  const first = name.split(" ")[0] || "there";
  const lines = [
    `Hello ${first}, we got a request to set a new password for your CVSpan Portal account.`,
    "The link works once and stays open for 1 hour.",
  ];
  return {
    subject: "Set a new CVSpan Portal password",
    text: `${lines.join("\n\n")}\n\nSet a new password: ${url}\n\nIf you did not ask for this, ignore this email. Your password stays as it is.`,
    html: layout(
      "Set a new password",
      lines,
      { label: "Set a new password", url },
      "If you did not ask for this, ignore this email. Your password stays as it is.",
    ),
  };
}
