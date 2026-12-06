"use client";

import { useCallback, useState } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import type { NotificationItem } from "./notifications";

export function Shell({
  children,
  notifications,
}: {
  children: React.ReactNode;
  notifications: NotificationItem[];
}) {
  const [navOpen, setNavOpen] = useState(false);
  const closeNav = useCallback(() => setNavOpen(false), []);

  return (
    <div className="flex min-h-dvh">
      <Sidebar open={navOpen} onClose={closeNav} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenNav={() => setNavOpen(true)} navOpen={navOpen} notifications={notifications} />
        {/* Capped width, like Vercel and GitHub: lines and tables stay readable on very wide screens. */}
        <main className="mx-auto flex w-full max-w-360 flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
