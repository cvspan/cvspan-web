import "server-only";

/*
 * Sends email through Resend (https://resend.com), using its web API, so there is no extra package.
 * Two settings, both on the server:
 *   RESEND_API_KEY  a key limited to "Sending access" for the cvspan.com domain (a secret)
 *   EMAIL_FROM      who the mail is from, on the verified domain, e.g. CVSpan Portal <no-reply@cvspan.com>
 *
 * Sending never throws: it returns { ok: false } with a short reason, so a mail problem cannot break the
 * page that asked for it. The key is never logged. With no key (local development) the message is printed
 * to the server log instead, so a link can be followed without a mail account.
 */

export type EmailResult = { ok: true } | { ok: false; error: string };

export type Email = {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Extra mail headers, such as List-Unsubscribe on the newsletter. */
  headers?: Record<string, string>;
};

const ENDPOINT = "https://api.resend.com/emails";

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(message: Email): Promise<EmailResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!key || !from) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[email not configured] To: ${message.to}\nSubject: ${message.subject}\n${message.text}`);
      return { ok: true };
    }
    console.error("Email is not set up: RESEND_API_KEY and EMAIL_FROM are needed.");
    return { ok: false, error: "Email is not set up on the server yet." };
  }

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
        ...(message.headers ? { headers: message.headers } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (response.ok) return { ok: true };

    /** Resend explains refusals in JSON; keep the reason, never the request (it holds the key). */
    const detail = await response.json().catch(() => null);
    const reason = typeof detail?.message === "string" ? detail.message : `status ${response.status}`;
    console.error(`Resend refused an email (${response.status}): ${reason}`);
    return { ok: false, error: `The email service said: ${reason}` };
  } catch (error) {
    console.error("Could not reach Resend", error instanceof Error ? error.message : error);
    return { ok: false, error: "Could not reach the email service. Try again in a minute." };
  }
}

/**
 * Sends up to 100 different emails in one call (Resend's batch endpoint), for the newsletter. All or
 * nothing: if Resend refuses the batch, none of it was sent and the reason comes back.
 */
export async function sendEmailBatch(messages: Email[]): Promise<EmailResult> {
  if (messages.length === 0) return { ok: true };
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!key || !from) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[email not configured] A batch of ${messages.length} emails, e.g. "${messages[0].subject}" to ${messages[0].to}`);
      return { ok: true };
    }
    console.error("Email is not set up: RESEND_API_KEY and EMAIL_FROM are needed.");
    return { ok: false, error: "Email is not set up on the server yet." };
  }

  try {
    const response = await fetch(`${ENDPOINT}/batch`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(
        messages.map((message) => ({
          from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          html: message.html,
          ...(message.headers ? { headers: message.headers } : {}),
        })),
      ),
      signal: AbortSignal.timeout(30_000),
    });

    if (response.ok) return { ok: true };

    const detail = await response.json().catch(() => null);
    const reason = typeof detail?.message === "string" ? detail.message : `status ${response.status}`;
    console.error(`Resend refused a batch of emails (${response.status}): ${reason}`);
    return { ok: false, error: `The email service said: ${reason}` };
  } catch (error) {
    console.error("Could not reach Resend", error instanceof Error ? error.message : error);
    return { ok: false, error: "Could not reach the email service. Try again in a minute." };
  }
}
