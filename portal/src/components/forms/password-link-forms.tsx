"use client";

import { useState, useTransition } from "react";
import { RiMailSendLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { completePasswordSetup, requestPasswordReset, sendInvite } from "@/app/actions/password-links";
import { MIN_PASSWORD_LENGTH } from "@/lib/passwords";

const input =
  "border-line-input text-primary w-full h-10 rounded-md border bg-card px-3 text-para outline-none transition-[border-color,box-shadow] focus:border-brand focus:ring-3 focus:ring-brand/20 focus-visible:outline-none aria-expanded:border-brand aria-expanded:ring-3 aria-expanded:ring-brand/20 sm:text-body";

const errorBox = "bg-error-surface text-error-text border-error-border rounded-lg border px-3 py-2 text-caption";

/** "Forgot my password": one box. The answer is the same whether or not the address has an account. */
export function ForgotPasswordForm() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await requestPasswordReset(data);
      if (!result.ok) setError(result.error);
      else setSent(result.message ?? "Check your email.");
    });
  }

  if (sent) {
    return (
      <p
        role="status"
        className="bg-success-surface text-success-text border-success-border rounded-lg border px-3 py-2 text-caption"
      >
        {sent} Not there after a few minutes? Check your spam folder, or ask HR or an admin.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-primary text-body font-semibold">Work email</span>
        <input name="email" type="email" required autoComplete="email" placeholder="you@cvspan.com" className={input} />
      </label>
      {error ? (
        <p role="alert" className={errorBox}>
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="h-10 w-full">
        {pending ? "Sending…" : "Email me a link"}
      </Button>
    </form>
  );
}

/**
 * Choose a password from an emailed link. On success the server sends them to the sign-in page, so the
 * only thing to handle here is an error.
 */
export function SetPasswordForm({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await completePasswordSetup(data);
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <label className="flex flex-col gap-1.5">
        <span className="text-primary text-body font-semibold">New password</span>
        <input name="next" type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" className={input} />
        <span className="text-muted text-tiny">
          At least {MIN_PASSWORD_LENGTH} characters. A few words joined together works well, and is easy to remember.
        </span>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-primary text-body font-semibold">Type it again</span>
        <input name="confirm" type="password" required autoComplete="new-password" className={input} />
      </label>
      {error ? (
        <p role="alert" className={errorBox}>
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="h-10 w-full">
        {pending ? "Saving…" : "Save password"}
      </Button>
    </form>
  );
}

/** For HR and admins, on a person's profile: emails them a link to choose their password. */
export function EmailInviteButton({ userId, name, email, invited }: { userId: string; name: string; email: string; invited: boolean }) {
  return (
    <Dialog
      trigger={
        <Button variant="secondary" type="button">
          <RiMailSendLine size={18} aria-hidden />
          {invited ? "Email invite" : "Email password link"}
        </Button>
      }
      title={invited ? `Email an invitation to ${name}?` : `Email ${name} a password link?`}
      description={`A one-time link goes to ${email}. They use it to choose their own password. Any earlier link stops working.`}
      submitLabel="Send email"
      action={() => sendInvite(userId)}
    >
      <p className="text-secondary text-body">
        The link works once and expires: 7 days for an invitation, 1 hour for a password link. Their current password, if they
        have one, stays as it is until they choose a new one.
      </p>
    </Dialog>
  );
}
