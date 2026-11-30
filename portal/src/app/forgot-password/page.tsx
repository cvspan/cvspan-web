import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ForgotPasswordForm } from "@/components/forms/password-link-forms";
import { websiteUrl } from "@/lib/website";

export const metadata: Metadata = { title: "Forgot your password", robots: { index: false, follow: false } };

/** Public: for someone who cannot sign in. It sends a one-time link to the address they enter. */
export default function ForgotPasswordPage() {
  return (
    <main className="bg-app flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-100">
        <a href={websiteUrl()} aria-label="CVSpan website" className="mb-6 block w-fit">
          <Logo height={32} className="block" />
        </a>
        <div className="border-line bg-card rounded-lg border p-6">
          <h1 className="text-primary text-h5 font-semibold">Forgot your password?</h1>
          <p className="text-muted mt-1 mb-5 text-body">
            Enter your work email and we will send you a link to choose a new one.
          </p>
          <ForgotPasswordForm />
        </div>
        <p className="text-muted mt-4 text-center text-caption">
          <Link href="/login" className="hover:text-primary">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
