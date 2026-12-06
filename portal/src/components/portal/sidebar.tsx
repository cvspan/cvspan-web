"use client";

import { Avatar } from "@/components/ui/avatar";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { RiLogoutBoxRLine } from "@remixicon/react";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { navFor, settingsLink, type NavLink } from "@/lib/nav";
import { roleLabels } from "@/lib/roles";
import { useRole } from "./role-context";
import { signOutAction } from "@/app/actions/auth";

function NavItem({ href, label, icon: Icon }: NavLink) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "mx-2 flex h-8 items-center gap-2.5 rounded-md px-2.5 text-body font-medium transition-colors",
        active
          ? "bg-sidebar-active text-sidebar-text"
          : "text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-text",
      )}
    >
      <Icon size={17} aria-hidden className="shrink-0" />
      {label}
    </Link>
  );
}

export function Sidebar({ open = false, onClose }: { open?: boolean; onClose?: () => void }) {
  const { user, role } = useRole();
  const sections = navFor(role);
  const asideRef = useRef<HTMLElement>(null);

  // As a drawer on small screens: Escape closes it, the page behind stops scrolling, and focus moves
  // into it, then back to the menu button when it closes.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose?.();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    const aside = asideRef.current;
    (aside?.querySelector<HTMLElement>("a[aria-current=page]") ?? aside?.querySelector<HTMLElement>("a"))?.focus();
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [open, onClose]);

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-20 cursor-default bg-black/40 lg:hidden"
        />
      ) : null}

      <aside
        ref={asideRef}
        id="portal-nav"
        aria-label="Portal"
        className={cn(
          "bg-sidebar border-sidebar-line z-30 h-dvh w-60 shrink-0 flex-col border-r",
          "fixed inset-y-0 left-0 transition-transform lg:sticky lg:top-0 lg:flex lg:translate-x-0",
          open ? "flex translate-x-0" : "hidden -translate-x-full",
        )}
        onClick={(event) => {
          // Any navigation inside the drawer closes it on small screens.
          if (onClose && (event.target as HTMLElement).closest("a")) onClose();
        }}
      >
        {/* Fixed: the logo never scrolls away. */}
        <Link
          href="/"
          aria-label="CVSpan Portal home"
          className="mx-2 flex h-14 shrink-0 items-center rounded-md px-2.5"
        >
          <Logo tone="white" height={22} />
        </Link>

        {/* Only the menu scrolls, and its scrollbar stays hidden until you hover it. */}
        <nav aria-label="Main" className="sidebar-scroll flex min-h-0 flex-1 flex-col pt-1">
          {sections.map((section) => (
            <div key={section.title} className="flex flex-col gap-px pb-3">
              <p className="text-sidebar-muted px-4.5 pt-1 pb-1.5 text-tiny font-medium tracking-wider uppercase">
                {section.title}
              </p>
              {section.links.map((link) => (
                <NavItem key={link.href} {...link} />
              ))}
            </div>
          ))}
        </nav>

        {/* Fixed: settings and the signed-in user stay in view however long the menu is. */}
        <div className="border-sidebar-line shrink-0 border-t pt-2 pb-3">
          <NavItem {...settingsLink} />

          <div className="mx-2 mt-2 flex items-center gap-2.5 px-2.5 pt-1">
            <Avatar
              name={user.name}
              src={user.avatarUrl}
              size="md"
              className="bg-sidebar-active text-sidebar-text"
            />
            <span className="min-w-0 flex-1">
              <span className="text-sidebar-text block truncate text-body font-semibold">
                {user.name}
              </span>
              <span className="text-sidebar-muted block truncate text-tiny">
                {roleLabels[user.role]} · {user.employmentType}
              </span>
            </span>
            <form action={signOutAction}>
              <button
                type="submit"
                aria-label="Sign out"
                className="text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-text flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors"
              >
                <RiLogoutBoxRLine size={17} aria-hidden />
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
