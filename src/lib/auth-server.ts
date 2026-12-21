import { MongoClient } from "mongodb";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";

/**
 * Better Auth server config (in the Next app, same-origin cookie).
 * Active when MONGODB_URI + BETTER_AUTH_SECRET are set:
 *  - email/password + Google (when GOOGLE_CLIENT_ID/SECRET set)
 *  - MongoDB adapter, JWT plugin (JWKS at /api/auth/jwks for Express verification)
 *  - role defaults to "customer" and can never be set from sign-up input
 * Until the owner provides Atlas/Google keys the route returns a clear 503
 * and the UI uses the seeded dev-login — the wiring below goes live simply
 * by setting the env vars (see .env.example / README).
 */
function buildAuth() {
  const uri = process.env.MONGODB_URI;
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!uri || uri.includes("<user>") || !secret) return null;
  const client = new MongoClient(uri);
  const db = client.db("nenyahome");
  const googleId = process.env.GOOGLE_CLIENT_ID;
  const googleSecret = process.env.GOOGLE_CLIENT_SECRET;
  return betterAuth({
    secret,
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
    database: mongodbAdapter(db),
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    socialProviders: googleId && googleSecret ? {
      google: { clientId: googleId, clientSecret: googleSecret },
    } : undefined,
    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "customer", input: false },
        contact: { type: "string", required: false },
        status: { type: "string", required: false, defaultValue: "active", input: false },
        businessId: { type: "string", required: false, input: false },
      },
    },
    plugins: [
      jwt({
        jwks: { keyPairConfig: { alg: "EdDSA" } },
        jwt: {
          issuer: process.env.AUTH_JWT_ISSUER || process.env.BETTER_AUTH_URL || "http://localhost:3000",
          audience: process.env.AUTH_JWT_AUDIENCE || "nenyahome-server",
          expiresIn: "7d",
        },
      }),
    ],
  });
}

export const auth = buildAuth();

export async function authHandler(req: Request) {
  if (!auth) {
    return Response.json(
      { success: false, message: "Better Auth is not configured yet (set MONGODB_URI + BETTER_AUTH_SECRET). Demo login is available in local mode." },
      { status: 503 }
    );
  }
  return auth.handler(req);
}
