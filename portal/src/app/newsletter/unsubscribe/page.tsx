import { RiCheckboxCircleFill, RiErrorWarningFill } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { unsubscribeFromEmail } from "@/app/actions/newsletter";
import { subscriberFromToken } from "@/lib/newsletter-store";

/**
 * Opened from "Unsubscribe" in a newsletter. It asks first and acts on the button, not on load, so a
 * mail scanner that opens every link in an email cannot unsubscribe anyone.
 */
export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string }>;
}) {
  const { token, done } = await searchParams;
  const id = subscriberFromToken(token, "unsubscribe");

  if (!id || !token) {
    return (
      <>
        <RiErrorWarningFill size={36} className="text-warning-text mb-3" aria-hidden />
        <h1 className="text-primary text-h5 font-semibold">This link does not work</h1>
        <p className="text-muted mt-1 text-body">
          The link is not valid or has been changed. Use the unsubscribe link at the bottom of the newsletter itself.
        </p>
      </>
    );
  }

  if (done) {
    return (
      <>
        <RiCheckboxCircleFill size={36} className="text-success-text mb-3" aria-hidden />
        <h1 className="text-primary text-h5 font-semibold">You are unsubscribed</h1>
        <p className="text-muted mt-1 text-body">
          We will not send you the newsletter any more. If that was a mistake, you can sign up again on the CVSpan website.
        </p>
      </>
    );
  }

  return (
    <>
      <h1 className="text-primary text-h5 font-semibold">Unsubscribe from the newsletter?</h1>
      <p className="text-muted mt-1 mb-5 text-body">You will stop getting emails from the CVSpan newsletter.</p>
      <form action={unsubscribeFromEmail}>
        <input type="hidden" name="token" value={token} />
        <Button type="submit" className="h-10 w-full">
          Yes, unsubscribe me
        </Button>
      </form>
    </>
  );
}
