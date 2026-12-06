import { RiCheckboxCircleFill, RiErrorWarningFill } from "@remixicon/react";
import { confirmSubscriber, subscriberFromToken } from "@/lib/newsletter-store";

/** Opened from the confirmation email. Confirming is the whole point of the page, so it happens on load. */
export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const id = subscriberFromToken(token, "confirm");
  const outcome = id ? await confirmSubscriber(id) : "missing";

  if (outcome === "confirmed" || outcome === "already") {
    return (
      <>
        <RiCheckboxCircleFill size={36} className="text-success-text mb-3" aria-hidden />
        <h1 className="text-primary text-h5 font-semibold">
          {outcome === "confirmed" ? "You are subscribed" : "You are already subscribed"}
        </h1>
        <p className="text-muted mt-1 text-body">
          {outcome === "confirmed"
            ? "Thank you. You will get the CVSpan newsletter at the address you confirmed. Every email has an unsubscribe link, in case you change your mind."
            : "This address is already on the list, so there is nothing more to do."}
        </p>
      </>
    );
  }

  return (
    <>
      <RiErrorWarningFill size={36} className="text-warning-text mb-3" aria-hidden />
      <h1 className="text-primary text-h5 font-semibold">
        {outcome === "unsubscribed" ? "You unsubscribed earlier" : "This link does not work"}
      </h1>
      <p className="text-muted mt-1 text-body">
        {outcome === "unsubscribed"
          ? "This address was removed from the newsletter, and it will stay removed. To join again, sign up on the CVSpan website and confirm the new email."
          : "The link is not valid or has been changed. Sign up again on the CVSpan website and we will send a fresh one."}
      </p>
    </>
  );
}
