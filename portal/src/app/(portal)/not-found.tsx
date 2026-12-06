import Link from "next/link";
import { RiCompass3Line } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Not found" };

/** Shown for a wrong or old link, and for a page this person is not allowed to open. */
export default function PortalNotFound() {
  return (
    <Card className="mx-auto mt-10 max-w-125 p-8 text-center">
      <RiCompass3Line size={28} aria-hidden className="text-muted mx-auto" />
      <h1 className="text-primary mt-3 text-title font-semibold">We could not find that page</h1>
      <p className="text-secondary mt-2 text-body">
        The link may be wrong or out of date, or the page may not be open to you. Check the link, or
        start again from the dashboard.
      </p>
      <Link href="/" className="mt-5 inline-block">
        <Button type="button">Go to the dashboard</Button>
      </Link>
    </Card>
  );
}
