import type { NextAuthConfig } from "next-auth";
import { BASE_PATH } from "@/lib/base-path";

/** The path without the portal's prefix, since the request path can arrive with it. */
function localPath(path: string) {
  return BASE_PATH && path.startsWith(`${BASE_PATH}/`) ? path.slice(BASE_PATH.length) : path;
}

/**
 * The pages a person reaches without being signed in, by email link or from "forgot my password".
 * Served under /portal, the request path can arrive with that prefix, so both forms count.
 */
export function isPublicPasswordPage(path: string) {
  const local = localPath(path);
  return local.startsWith("/forgot-password") || local.startsWith("/set-password");
}

/** The pages the newsletter's emailed links open: confirm an address, or unsubscribe. */
export function isPublicNewsletterPage(path: string) {
  const local = localPath(path);
  return local.startsWith("/newsletter/confirm") || local.startsWith("/newsletter/unsubscribe");
}

/**
 * Edge-safe half of the auth setup: no database or bcrypt here, because
 * middleware runs on the edge runtime. Providers live in `src/auth.ts`.
 */
export const authConfig = {
  /** Auth.js builds absolute URLs itself, so it has to be told the portal lives under a prefix. */
  basePath: `${BASE_PATH}/api/auth`,
  pages: { signIn: `${BASE_PATH}/login` },
  session: { strategy: "jwt" },
  callbacks: {
    authorized({ auth, request }) {
      const signedIn = Boolean(auth?.user);
      const path = request.nextUrl.pathname;
      const onLogin = path.startsWith("/login");

      /** Reached from an email or from "forgot my password", by someone who cannot sign in. */
      if (isPublicPasswordPage(path) || isPublicNewsletterPage(path)) return true;

      if (onLogin) {
        if (signedIn) return Response.redirect(new URL(`${BASE_PATH}/`, request.nextUrl));
        return true;
      }

      return signedIn;
    },
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.employmentType = user.employmentType;
        token.jobTitle = user.jobTitle;
        token.pwdAt = user.pwdAt;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role;
        session.user.employmentType = token.employmentType;
        session.user.jobTitle = token.jobTitle;
        session.user.pwdAt = token.pwdAt;
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
