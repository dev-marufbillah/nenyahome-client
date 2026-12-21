import { createAuthClient } from "better-auth/react";

/**
 * Better Auth client (runs in this Next.js app so the session cookie is
 * same-origin). When MONGODB_URI + BETTER_AUTH_SECRET are configured, the
 * /api/auth/[...all] route serves real email/password + Google auth with the
 * JWT plugin; Express verifies those JWTs via JWKS. In local/demo mode
 * (no Atlas yet) the UI falls back to the seeded dev-login flow — see
 * lib/auth.tsx and the server README.
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL || undefined,
});
export const { signIn, signUp, signOut, useSession } = authClient;
