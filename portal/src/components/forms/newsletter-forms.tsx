"use client";

import { RiAddLine, RiDeleteBin6Line } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { addSubscriber, deleteIssue, removeSubscriber } from "@/app/actions/newsletter";

const input =
  "border-line-input text-primary w-full h-10 rounded-md border bg-card px-3 text-para outline-none transition-[border-color,box-shadow] focus:border-brand focus:ring-3 focus:ring-brand/20 focus-visible:outline-none aria-expanded:border-brand aria-expanded:ring-3 aria-expanded:ring-brand/20 sm:text-body";

/** Add someone by email. They are sent a confirmation link and join only once they click it. */
export function AddSubscriberButton() {
  return (
    <Dialog
      trigger={
        <Button type="button" variant="secondary">
          <RiAddLine size={18} aria-hidden />
          Add someone
        </Button>
      }
      title="Add a subscriber"
      description="We email them a link to confirm. They join the list only once they click it."
      submitLabel="Send confirmation"
      action={addSubscriber}
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-primary text-body font-semibold">Email address</span>
        <input name="email" type="email" required placeholder="name@example.com" className={input} />
      </label>
    </Dialog>
  );
}

export function RemoveSubscriberButton({ id, email }: { id: string; email: string }) {
  return (
    <Dialog
      trigger={
        <Button type="button" size="sm" variant="ghost" aria-label={`Remove ${email}`}>
          <RiDeleteBin6Line size={14} aria-hidden />
        </Button>
      }
      title="Remove this address?"
      description={`${email} is deleted from the list for good. If they were subscribed, they stop getting the newsletter.`}
      submitLabel="Remove"
      destructive
      action={() => {
        const data = new FormData();
        data.set("id", id);
        return removeSubscriber(data);
      }}
    >
      <p className="text-secondary text-body">This cannot be undone.</p>
    </Dialog>
  );
}

export function DeleteIssueButton({ id, subject }: { id: string; subject: string }) {
  return (
    <Dialog
      trigger={
        <Button type="button" size="sm" variant="ghost" aria-label={`Delete the draft ${subject}`}>
          <RiDeleteBin6Line size={14} aria-hidden />
        </Button>
      }
      title="Delete this draft?"
      description={`"${subject}" is deleted. It was never sent.`}
      submitLabel="Delete"
      destructive
      action={() => {
        const data = new FormData();
        data.set("id", id);
        return deleteIssue(data);
      }}
    >
      <p className="text-secondary text-body">This cannot be undone.</p>
    </Dialog>
  );
}
