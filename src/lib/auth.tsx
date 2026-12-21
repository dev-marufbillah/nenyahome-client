"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DEMO_PASSWORDS, users as seedUsers, type Role, type UserRec } from "./data";
import { apiFetch } from "./api";

export interface SessionUser { id: string; name: string; email: string; role: Role; image?: string; contact?: string }

interface AuthCtx {
  user: SessionUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  register: (input: { name: string; email: string; password: string; contact: string; image?: string }) => Promise<SessionUser>;
  loginAsDemo: (email: string) => Promise<SessionUser>;
  logout: () => void;
  setUser: (u: SessionUser | null) => void;
}
const Ctx = createContext<AuthCtx | null>(null);

function persist(u: SessionUser | null, token?: string) {
  if (typeof window === "undefined") return;
  if (u) localStorage.setItem("nh-user", JSON.stringify(u));
  else localStorage.removeItem("nh-user");
  if (token) localStorage.setItem("nh-token", token);
  else if (!u) localStorage.removeItem("nh-token");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    try {
      const raw = localStorage.getItem("nh-user");
      if (raw) setUserState(JSON.parse(raw) as SessionUser);
    } catch { /* ignore */ }
    setReady(true);
  }, []);

  const setUser = useCallback((u: SessionUser | null) => { setUserState(u); persist(u); }, []);

  const applyServerUser = useCallback((u: UserRec, token?: string) => {
    const su: SessionUser = { id: u.id, name: u.name, email: u.email, role: u.role, image: u.image, contact: u.contact };
    setUserState(su); persist(su, token);
    return su;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const clean = email.trim().toLowerCase();
    // 1) Real API (Better Auth JWT in production / dev-login locally)
    try {
      const data = await apiFetch<{ token: string; user: UserRec }>("/api/auth/dev-login", { method: "POST", body: JSON.stringify({ email: clean, password }) }, 5000);
      if (data?.user) return applyServerUser(data.user, data.token);
    } catch { /* fall through to demo check */ }
    // 2) Seeded demo accounts (local preview without server)
    const demo = seedUsers.find((u) => u.email.toLowerCase() === clean);
    if (demo && DEMO_PASSWORDS[clean] === password) return applyServerUser(demo);
    // 3) Locally registered accounts
    try {
      const local = JSON.parse(localStorage.getItem("nh-registered") || "[]") as (UserRec & { password: string })[];
      const found = local.find((u) => u.email.toLowerCase() === clean && u.password === password);
      if (found) return applyServerUser(found);
    } catch { /* ignore */ }
    throw new Error(demo ? "Incorrect password for this demo account. Check the password shown on the demo buttons." : "No account found with that email. Please register first.");
  }, [applyServerUser]);

  const loginAsDemo = useCallback(async (email: string) => {
    const pw = DEMO_PASSWORDS[email] || "Customer#123";
    return login(email, pw);
  }, [login]);

  const register = useCallback(async (input: { name: string; email: string; password: string; contact: string; image?: string }) => {
    const email = input.email.trim().toLowerCase();
    if (seedUsers.some((u) => u.email.toLowerCase() === email)) throw new Error("This email is already registered. Please log in.");
    // Role/status are NEVER taken from user input — always customer.
    const u: UserRec & { password: string } = {
      id: `u-${Date.now().toString(36)}`, name: input.name.trim(), email, role: "customer",
      status: "active", contact: input.contact, image: input.image, password: input.password,
      createdAt: new Date().toISOString(),
    };
    try {
      const local = JSON.parse(localStorage.getItem("nh-registered") || "[]");
      local.push(u); localStorage.setItem("nh-registered", JSON.stringify(local));
    } catch { /* ignore */ }
    // Best-effort: create the account in Better Auth when it is configured.
    try {
      const { signUp } = await import("./auth-client");
      await signUp.email({ name: u.name, email, password: input.password }, { onResponse: () => undefined });
    } catch { /* local demo account remains valid */ }
    return applyServerUser(u);
  }, [applyServerUser]);

  const logout = useCallback(() => {
    setUserState(null); persist(null);
    router.push("/"); router.refresh();
  }, [router]);

  return <Ctx.Provider value={{ user, ready, login, register, loginAsDemo, logout, setUser }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
export const dashboardPath = (role: Role) => role === "admin" ? "/dashboard/admin" : role === "manager" ? "/dashboard/manager" : "/dashboard/customer";
