"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DEMO_PASSWORDS, users as seedUsers, type Role, type UserRec } from "./data";
import { apiFetch } from "./api";
import { authClient, signIn, signOut, signUp } from "./auth-client";

export interface SessionUser { id: string; name: string; email: string; role: Role; image?: string; contact?: string }

interface AuthCtx {
  user: SessionUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  register: (input: { name: string; email: string; password: string; contact: string; image?: string }) => Promise<SessionUser>;
  loginAsDemo: (email: string) => Promise<SessionUser>;
  loginWithGoogle: (callbackURL?: string) => Promise<void>;
  logout: () => void;
  setUser: (u: SessionUser | null) => void;
}
const Ctx = createContext<AuthCtx | null>(null);

type BaUser = { id: string; name?: string | null; email: string; image?: string | null; role?: string | null; contact?: string | null };

function persist(u: SessionUser | null, token?: string) {
  if (typeof window === "undefined") return;
  if (u) localStorage.setItem("nh-user", JSON.stringify(u));
  else localStorage.removeItem("nh-user");
  if (token) localStorage.setItem("nh-token", token);
  else if (!u) localStorage.removeItem("nh-token");
}

/** JWT for the Express API, issued by the Better Auth JWT plugin (same-origin cookie auth). */
async function fetchBaToken(): Promise<string | undefined> {
  try {
    const r = await fetch("/api/auth/token", { credentials: "include" });
    if (!r.ok) return undefined;
    const j = (await r.json()) as { token?: string };
    return j.token;
  } catch { return undefined; }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const adopted = useRef(false);

  const applyServerUser = useCallback((u: UserRec, token?: string) => {
    const su: SessionUser = { id: u.id, name: u.name, email: u.email, role: u.role, image: u.image, contact: u.contact };
    setUserState(su); persist(su, token);
    return su;
  }, []);

  const applyBaUser = useCallback((u: BaUser, token?: string) => {
    const su: SessionUser = {
      id: u.id,
      name: u.name || "NenyaHome User",
      email: u.email,
      role: (["admin", "manager", "customer"].includes(u.role || "") ? u.role : "customer") as Role,
      image: u.image || undefined,
      contact: u.contact || undefined,
    };
    setUserState(su); persist(su, token);
    return su;
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("nh-user");
      if (raw) setUserState(JSON.parse(raw) as SessionUser);
    } catch { /* ignore */ }
    setReady(true);
    // Adopt an existing Better Auth session (e.g. returning from Google sign-in,
    // where the browser lands back on the app with the session cookie set).
    if (!adopted.current) {
      adopted.current = true;
      (async () => {
        try {
          const s = await authClient.getSession();
          const u = (s?.data?.user || null) as BaUser | null;
          if (u?.id) applyBaUser(u, await fetchBaToken());
        } catch { /* no Better Auth session */ }
      })();
    }
  }, [applyBaUser]);

  const setUser = useCallback((u: SessionUser | null) => { setUserState(u); persist(u); }, []);

  const login = useCallback(async (email: string, password: string) => {
    const clean = email.trim().toLowerCase();
    // 1) Better Auth email/password (MongoDB adapter) — the real account system.
    try {
      const res = await signIn.email({ email: clean, password });
      const u = (res?.data?.user || null) as BaUser | null;
      if (u?.id) return applyBaUser(u, await fetchBaToken());
      // Wrong BA credentials fall through to the seeded-demo check below.
    } catch { /* fall through to demo dev-login */ }
    // 2) Seeded demo accounts via the server dev-login (password verified server-side).
    try {
      const data = await apiFetch<{ token: string; user: UserRec }>("/api/auth/dev-login", { method: "POST", body: JSON.stringify({ email: clean, password }) }, 5000);
      if (data?.user) return applyServerUser(data.user, data.token);
    } catch { /* next fallback */ }
    // 3) Offline preview only (no network at all): seeded demo accounts.
    const demo = seedUsers.find((u) => u.email.toLowerCase() === clean);
    if (demo && DEMO_PASSWORDS[clean] === password) return applyServerUser(demo);
    throw new Error(demo ? "Incorrect password for this demo account. Check the password shown on the demo buttons." : "Invalid email or password. New here? Create an account first.");
  }, [applyBaUser, applyServerUser]);

  const loginAsDemo = useCallback(async (email: string) => {
    const pw = DEMO_PASSWORDS[email] || "Customer#123";
    return login(email, pw);
  }, [login]);

  const loginWithGoogle = useCallback(async (callbackURL = "/login") => {
    await signIn.social({ provider: "google", callbackURL });
  }, []);

  const register = useCallback(async (input: { name: string; email: string; password: string; contact: string; image?: string }) => {
    const email = input.email.trim().toLowerCase();
    if (seedUsers.some((u) => u.email.toLowerCase() === email)) throw new Error("This is a demo account email — please use the demo login buttons instead.");
    // Real account creation in Better Auth (MongoDB). Role is forced to
    // "customer" server-side (additionalFields role input:false) — never
    // taken from user input.
    const res = await signUp.email({
      name: input.name.trim(), email, password: input.password,
      contact: input.contact, ...(input.image ? { image: input.image } : {}),
    } as unknown as { name: string; email: string; password: string });
    const u = (res?.data?.user || null) as BaUser | null;
    if (!u?.id) throw new Error(res?.error?.message || "Could not create your account. Please try again.");
    return applyBaUser(u, await fetchBaToken());
  }, [applyBaUser]);

  const logout = useCallback(() => {
    setUserState(null); persist(null);
    void signOut().catch(() => { /* best effort */ });
    router.push("/"); router.refresh();
  }, [router]);

  return <Ctx.Provider value={{ user, ready, login, register, loginAsDemo, loginWithGoogle, logout, setUser }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
export const dashboardPath = (role: Role) => role === "admin" ? "/dashboard/admin" : role === "manager" ? "/dashboard/manager" : "/dashboard/customer";
