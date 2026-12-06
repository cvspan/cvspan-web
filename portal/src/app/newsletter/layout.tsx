import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { websiteUrl } from "@/lib/website";

export const metadata: Metadata = { title: "CVSpan newsletter", robots: { index: false, follow: false } };

/** The frame for the pages an emailed newsletter link opens. Public: there is no sign-in here. */
export default function NewsletterLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="bg-app flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-100">
        <a href={websiteUrl()} aria-label="CVSpan website" className="mb-6 block w-fit">
          <Logo height={32} className="block" />
        </a>
        <div className="border-line bg-card rounded-lg border p-6">{children}</div>
        <p className="text-muted mt-4 text-center text-caption">
          <a href={websiteUrl()} className="hover:text-primary">
            Back to cvspan.com
          </a>
        </p>
      </div>
    </main>
  );
}
