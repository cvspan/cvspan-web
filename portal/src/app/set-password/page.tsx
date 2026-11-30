import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { SetPasswordForm } from "@/components/forms/password-link-forms";
import { peekPasswordLink } from "@/lib/password-link-store";
import { websiteUrl } from "@/lib/website";

/**
 * The page an emailed link opens. "no-referrer" keeps the secret in the address from being passed on to
 * any other site, and the page stays out of search.
 */
export const metadata: Metadata = {
  title: "Choose a password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function SetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const link = await peekPasswordLink(token);

  return (
    <main className="bg-app flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-100">
        <a href={websiteUrl()} aria-label="CVSpan website" className="mb-6 block w-fit">
          <Logo height={32} className="block" />
        </a>
        <div className="border-line bg-card rounded-lg border p-6">
          {link ? (
            <>
              <h1 className="text-primary text-h5 font-semibold">Choose your password</h1>
              <p className="text-muted mt-1 mb-5 text-body">
                Hello {link.name.split(" ")[0]}. Choose a password that only you know. Then you sign in with it.
              </p>
              <SetPasswordForm token={token} />
            </>
          ) : (
            <>
              <h1 className="text-primary text-h5 font-semibold">This link no longer works</h1>
              <p className="text-muted mt-1 text-body">
                It may have expired, or been used already. Each link works once. You can ask for a new one.
              </p>
              <Link
                href="/forgot-password"
                className="bg-brand text-on-accent hover:bg-brand-hover mt-5 inline-flex h-11 items-center rounded-lg px-5 text-body font-semibold"
              >
                Get a new link
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
