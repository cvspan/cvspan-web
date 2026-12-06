import Link from "next/link";
import { RiCompass3Line } from "@remixicon/react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Not found" };

/** Any address that is not a page in the portal. */
export default function NotFound() {
  return (
    <main className="bg-app flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10">
      <Logo height={22} />
      <section className="bg-card border-line shadow-card w-full max-w-110 rounded-xl border p-8 text-center">
        <RiCompass3Line size={28} aria-hidden className="text-muted mx-auto" />
        <h1 className="text-primary mt-3 text-title font-semibold">We could not find that page</h1>
        <p className="text-secondary mt-2 text-body">
          The link may be wrong or out of date. Check the link, or start again from the dashboard.
        </p>
        <Link href="/" className="mt-5 inline-block">
          <Button type="button">Go to the dashboard</Button>
        </Link>
      </section>
    </main>
  );
}
