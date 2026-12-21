import { createAuthClient } from "better-auth/react";

/**
 * Better Auth client — same-origin: the Next app itself serves
 * /api/auth/[...all] (MongoDB adapter + Google + JWT plugin, see
 * lib/auth-server.ts), so no baseURL override is needed. The Express API
 * verifies Better Auth JWTs (fetched via /api/auth/token) through JWKS.
 */
export const authClient = createAuthClient({});
export const { signIn, signUp, signOut, useSession } = authClient;
