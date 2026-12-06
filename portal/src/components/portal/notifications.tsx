"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RiNotification3Line } from "@remixicon/react";

export type NotificationItem = {
  id: string;
  title: string;
  href: string | null;
  unread: boolean;
  when: string;
};

/** Bell with a small popover. Closes on a click outside, on Escape, or when focus leaves it. */
export function NotificationBell({ items }: { items: NotificationItem[] }) {
  const [open, setOpen] = useState(false);
  const unread = items.filter((item) => item.unread).length;
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span
      ref={root}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ""}`}
        className="text-secondary hover:bg-raised hover:text-primary relative flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors"
      >
        <RiNotification3Line size={18} aria-hidden />
        {unread > 0 ? (
          <span className="bg-brand ring-card absolute top-1 right-1 size-2 rounded-full ring-2" />
        ) : null}
      </button>

      {open ? (
        <div className="border-line bg-card shadow-pop absolute right-0 z-20 mt-2 w-80 overflow-hidden rounded-lg border">
          <p className="border-line text-primary border-b px-4 py-2.5 text-body font-semibold">
            Notifications
          </p>
          {items.length === 0 ? (
            <p className="text-muted px-4 py-6 text-center text-caption">Nothing new.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href ?? "#"}
                    onClick={() => setOpen(false)}
                    className="border-line hover:bg-raised block border-b px-4 py-2.5 last:border-b-0"
                  >
                    <span
                      className={
                        item.unread
                          ? "text-primary block text-caption font-semibold"
                          : "text-secondary block text-caption"
                      }
                    >
                      {item.title}
                    </span>
                    <span className="text-muted block text-tiny">{item.when}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </span>
  );
}
