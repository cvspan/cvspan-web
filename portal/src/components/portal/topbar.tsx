"use client";

import { GlobalSearch } from "./global-search";
import { RiGlobalLine, RiMenuLine } from "@remixicon/react";
import { ThemeToggle } from "./theme-toggle";
import { RoleSwitcher } from "./role-switcher";
import { UserMenu } from "./user-menu";
import { websiteUrl } from "@/lib/website";
import { NotificationBell, type NotificationItem } from "./notifications";

export function Topbar({
  onOpenNav,
  navOpen = false,
  notifications = [],
}: {
  onOpenNav?: () => void;
  navOpen?: boolean;
  notifications?: NotificationItem[];
}) {
  return (
    <header className="border-line bg-card/85 supports-[backdrop-filter]:bg-card/75 sticky top-0 z-10 flex h-14 items-center gap-1.5 border-b px-4 backdrop-blur-md sm:gap-2 lg:px-6">
      <button
        type="button"
        onClick={onOpenNav}
        aria-label="Open navigation"
        aria-expanded={navOpen}
        aria-controls="portal-nav"
        className="text-secondary hover:bg-raised hover:text-primary flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors lg:hidden"
      >
        <RiMenuLine size={18} aria-hidden />
      </button>

      <GlobalSearch />

      <div className="flex-1" />

      <RoleSwitcher />
      <a
        href={websiteUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open the CVSpan website in a new tab"
        title="Visit the CVSpan website"
        className="text-secondary hover:bg-raised hover:text-primary flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors"
      >
        <RiGlobalLine size={18} aria-hidden />
      </a>
      <ThemeToggle />

      <NotificationBell items={notifications} />

      <span className="bg-line mx-1 h-5 w-px" aria-hidden />
      <UserMenu />
    </header>
  );
}
