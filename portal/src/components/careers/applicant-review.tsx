"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RiMailUnreadLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { markApplicationOpened, markApplicationUnread } from "@/app/actions/applications";

/**
 * Marks an application as read once it is on screen. `wideOnly` is for the panel that opens by itself
 * on a wide screen: on a phone that panel is hidden behind the list, so nothing has been seen yet.
 * It runs once per application, so putting one back to unread is not undone by the refresh after it.
 */
export function MarkOpened({ applicationId, unread, wideOnly = false }: { applicationId: string; unread: boolean; wideOnly?: boolean }) {
  const router = useRouter();
  const done = useRef<string | null>(null);

  useEffect(() => {
    if (!unread || done.current === applicationId) return;
    if (wideOnly && !window.matchMedia("(min-width: 1024px)").matches) return;
    done.current = applicationId;
    void markApplicationOpened(applicationId).then((result) => {
      if (result.ok) router.refresh();
    });
    // Only a new application should trigger this; `unread` flipping back is the user's own choice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId]);

  return null;
}

export function MarkUnreadButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      disabled={pending}
      title="Show it as new again"
      onClick={() =>
        startTransition(async () => {
          await markApplicationUnread(applicationId);
          router.refresh();
        })
      }
    >
      <RiMailUnreadLine size={16} aria-hidden />
      Mark unread
    </Button>
  );
}

/** J and K step through the applicants, like Gmail and GitHub. Ignored while typing in a field. */
export function ApplicantKeys({ previousHref, nextHref }: { previousHref: string | null; nextHref: string | null }) {
  const router = useRouter();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=true]")) return;
      const key = event.key.toLowerCase();
      if (key === "j" && nextHref) router.push(nextHref, { scroll: false });
      if (key === "k" && previousHref) router.push(previousHref, { scroll: false });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router, previousHref, nextHref]);

  return null;
}
