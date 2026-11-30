import "server-only";
import { createPasswordLink } from "./password-link-store";
import { sendEmail, type EmailResult } from "./email";
import { inviteEmail, resetEmail } from "./email-templates";

/** Emails someone a link to choose their password for the first time. */
export async function mailInvite(person: { id: string; name: string; email: string }, invitedBy: string): Promise<EmailResult> {
  const url = await createPasswordLink(person.id, "invite");
  return sendEmail({ to: person.email, ...inviteEmail({ name: person.name, url, invitedBy }) });
}

/** Emails someone a link to choose a new password. */
export async function mailReset(person: { id: string; name: string; email: string }): Promise<EmailResult> {
  const url = await createPasswordLink(person.id, "reset");
  return sendEmail({ to: person.email, ...resetEmail({ name: person.name, url }) });
}
