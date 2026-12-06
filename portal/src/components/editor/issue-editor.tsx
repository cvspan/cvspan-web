"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { RiCloseLine, RiMailSendLine, RiSendPlaneFill } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { RichTextEditor } from "./rich-text";
import { saveIssue } from "@/app/actions/newsletter";
import { confirmAction } from "@/components/ui/feedback";

export type IssueDraft = {
  id?: string;
  subject: string;
  preview: string;
  body: string;
};

const inputClass =
  "border-line-input text-primary placeholder:text-muted w-full h-9 rounded-md border bg-card px-3 text-para outline-none transition-[border-color,box-shadow] focus:border-brand focus:ring-3 focus:ring-brand/20 focus-visible:outline-none aria-expanded:border-brand aria-expanded:ring-3 aria-expanded:ring-brand/20 sm:text-body";

/** The full-screen editor for one newsletter issue: write, send yourself a test, then send to everyone. */
export function IssueEditor({
  issue,
  subscribed,
  banner,
}: {
  issue: IssueDraft;
  subscribed: number;
  banner?: { tone: "success" | "error"; text: string } | null;
}) {
  const [stats, setStats] = useState({ words: 0, minutes: 1 });
  const sendConfirmed = useRef(false);

  return (
    <form
      action={saveIssue}
      onSubmit={(event) => {
        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (submitter?.value !== "send") return;
        // Second time round, after they said yes: let it send.
        if (sendConfirmed.current) {
          sendConfirmed.current = false;
          return;
        }
        event.preventDefault();
        const form = event.currentTarget;
        const people = subscribed === 1 ? "1 subscriber" : `${subscribed} subscribers`;
        void confirmAction({
          title: `Send this issue to ${people} now?`,
          body: "It cannot be unsent.",
          confirmLabel: "Send now",
        }).then((ok) => {
          if (!ok) return;
          sendConfirmed.current = true;
          form.requestSubmit(submitter);
        });
      }}
      className="bg-app fixed inset-0 z-50 flex flex-col overflow-y-auto"
    >
      {issue.id ? <input type="hidden" name="id" value={issue.id} /> : null}

      <header className="border-line bg-card sticky top-0 z-20 flex shrink-0 flex-wrap items-center gap-3 border-b px-4 py-3 lg:px-6">
        <Link
          href="/newsletter"
          aria-label="Close editor"
          className="text-muted hover:bg-raised hover:text-primary flex size-9 items-center justify-center rounded-md transition-colors"
        >
          <RiCloseLine size={20} aria-hidden />
        </Link>

        <span className="min-w-0 flex-1">
          <span className="text-primary block text-body font-semibold">{issue.id ? "Edit issue" : "New issue"}</span>
          <span className="text-muted block text-tiny">
            {stats.words} words · {stats.minutes} min read · saved as a draft until you send it
          </span>
        </span>

        <Button type="submit" name="intent" value="draft" variant="secondary">
          Save draft
        </Button>
        <Button type="submit" name="intent" value="test" variant="secondary">
          <RiMailSendLine size={16} aria-hidden />
          Send me a test
        </Button>
        <Button type="submit" name="intent" value="send" disabled={subscribed === 0} title={subscribed === 0 ? "No one is subscribed yet" : undefined}>
          <RiSendPlaneFill size={16} aria-hidden />
          Send to {subscribed}
        </Button>
      </header>

      {banner ? (
        <div
          role="status"
          className={
            banner.tone === "success"
              ? "bg-success-surface text-success-text border-success-border mx-4 mt-4 rounded-lg border px-4 py-3 text-body lg:mx-6"
              : "bg-error-surface text-error-text border-error-border mx-4 mt-4 rounded-lg border px-4 py-3 text-body lg:mx-6"
          }
        >
          {banner.text}
        </div>
      ) : null}

      <div className="mx-auto grid w-full max-w-450 flex-1 gap-6 p-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:p-6">
        <div className="border-line bg-card flex flex-col overflow-hidden rounded-lg border">
          <input
            name="subject"
            defaultValue={issue.subject}
            required
            maxLength={150}
            placeholder="Subject line"
            aria-label="Subject line"
            className="text-primary placeholder:text-muted w-full shrink-0 bg-transparent px-4 pt-6 pb-2 text-h4 font-semibold outline-none sm:px-6"
          />
          <RichTextEditor name="body" defaultValue={issue.body} onStats={setStats} placeholder="Write the issue…" />
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <section className="border-line bg-card rounded-lg border p-4">
            <h2 className="text-primary mb-1 text-body font-semibold">Preview line</h2>
            <p className="text-muted mb-3 text-caption">
              The grey text some inboxes show beside the subject. Keep it under 100 characters.
            </p>
            <input
              name="preview"
              defaultValue={issue.preview}
              maxLength={200}
              placeholder="A short teaser"
              aria-label="Preview line"
              className={inputClass}
            />
          </section>

          <section className="border-line bg-card rounded-lg border p-4">
            <h2 className="text-primary mb-2 text-body font-semibold">Before you send</h2>
            <ul className="text-secondary list-disc space-y-1.5 pl-5 text-caption">
              <li>Use Send me a test first and read it on your phone.</li>
              <li>It goes to the {subscribed === 1 ? "1 person" : `${subscribed} people`} who confirmed. Nobody else.</li>
              <li>Every email carries an unsubscribe link. You do not need to add one.</li>
              <li>A sent issue is a record. It cannot be edited or unsent.</li>
            </ul>
          </section>
        </aside>
      </div>
    </form>
  );
}
