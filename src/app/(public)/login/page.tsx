"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, KeyRound, Building2, UserRound } from "lucide-react";
import { useAuth, dashboardPath } from "@/lib/auth";
import { DEMO_PASSWORDS } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/Logo";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});
type Values = z.infer<typeof schema>;

function LoginInner() {
  const { login, loginAsDemo, loginWithGoogle, user, ready } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });

  const finish = (role: "admin" | "manager" | "customer") => {
    const redirect = params.get("redirect");
    router.push(redirect && redirect.startsWith("/") ? redirect : dashboardPath(role));
    router.refresh();
  };

  const onSubmit = async (v: Values) => {
    setError(null);
    try {
      const u = await login(v.email, v.password);
      toast.success(`Welcome back, ${u.name.split(" ")[0]}!`);
      finish(u.role);
    } catch (e) { setError((e as Error).message); }
  };

  const demoLogin = async (email: string) => {
    setError(null);
    try {
      const u = await loginAsDemo(email);
      toast.success(`Signed in as ${u.name} (${u.role})`, { description: `Demo password: ${DEMO_PASSWORDS[email]}` });
      finish(u.role);
    } catch (e) { setError((e as Error).message); }
  };

  // Returning from Google (or already signed in): go to the right dashboard.
  useEffect(() => {
    if (ready && user) finish(user.role);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user]);

  const google = async () => {
    try {
      const redirect = params.get("redirect");
      // Land back on /login so the provider adopts the session, then redirects by role.
      await loginWithGoogle(redirect && redirect.startsWith("/") ? redirect : "/login");
    } catch (e) {
      toast.error("Google sign-in could not start", { description: (e as Error).message });
    }
  };

  return (
    <main className="bg-skyframe px-3 pb-6 pt-28 sm:px-6 sm:pt-32">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[36px] bg-white shadow-lift lg:grid-cols-2">
        <div className="relative hidden overflow-hidden lg:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80" alt="A bright NenyaHome house exterior" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-ink/45" />
          <div className="relative flex h-full flex-col justify-end p-10 text-white">
            <LogoMark className="h-12 w-12" />
            <p className="mt-4 text-3xl font-bold leading-tight tracking-[-0.02em]">Your dream home is<br />already verified.</p>
            <p className="mt-2 max-w-sm text-sm text-white/80">Fixed pricing, real photos, and payment only after your stay — welcome back to NenyaHome.</p>
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <h1 className="text-3xl font-bold tracking-[-0.03em] text-ink">Welcome back</h1>
          <p className="mt-1.5 text-sm text-neutral-500">Log in to track bookings, stays and payments.</p>

          <button type="button" onClick={google} className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-full border-2 border-neutral-200 text-sm font-bold text-ink transition hover:border-ink" aria-label="Continue with Google">
            <span className="text-lg font-extrabold" aria-hidden><span className="text-[#EA4335]">G</span><span className="text-[#FBBC05]">o</span><span className="text-[#4285F4]">o</span><span className="text-[#34A853]">g</span><span className="text-[#EA4335]">l</span><span className="text-[#4285F4]">e</span></span>
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-neutral-400" aria-hidden><span className="h-px flex-1 bg-neutral-200" /> or with email <span className="h-px flex-1 bg-neutral-200" /></div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label htmlFor="login-email" className="field-label flex items-center gap-1.5"><Mail className="h-4 w-4 text-wood" /> Email</label>
              <input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" className="field" {...register("email")} aria-invalid={!!errors.email} />
              {errors.email && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.email.message}</p>}
            </div>
            <div>
              <label htmlFor="login-password" className="field-label flex items-center gap-1.5"><Lock className="h-4 w-4 text-wood" /> Password</label>
              <div className="relative">
                <input id="login-password" type={showPw ? "text" : "password"} autoComplete="current-password" placeholder="Your password" className="field pr-12" {...register("password")} aria-invalid={!!errors.password} />
                <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-neutral-500 hover:bg-mist">{showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </div>
              {errors.password && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.password.message}</p>}
            </div>
            {error && <p className="rounded-[16px] bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700 ring-1 ring-red-200" role="alert">{error}</p>}
            <Button type="submit" variant="wood" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting ? "Signing in…" : "Login"}</Button>
          </form>

          <p className="mt-4 text-center text-sm text-neutral-500">New to NenyaHome? <Link href="/register" className="font-bold text-wood hover:text-ink">Create an account</Link></p>

          <div className="mt-7 rounded-[22px] bg-mist p-4">
            <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-neutral-500"><ShieldCheck className="h-4 w-4 text-wood" /> Demo accounts — one tap each</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button type="button" onClick={() => demoLogin("admin@nenyahome.com")} className="rounded-full bg-ink px-3 py-2.5 text-[12px] font-bold text-white transition hover:bg-wood"><KeyRound className="mr-1 inline h-3.5 w-3.5" /> Admin</button>
              <button type="button" onClick={() => demoLogin("manager@nenyahome.com")} className="rounded-full bg-white px-3 py-2.5 text-[12px] font-bold text-ink ring-1 ring-black/10 transition hover:bg-skyframe"><Building2 className="mr-1 inline h-3.5 w-3.5 text-wood" /> Manager</button>
              <button type="button" onClick={() => demoLogin("customer@nenyahome.com")} className="rounded-full bg-white px-3 py-2.5 text-[12px] font-bold text-ink ring-1 ring-black/10 transition hover:bg-skyframe"><UserRound className="mr-1 inline h-3.5 w-3.5 text-wood" /> Customer</button>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-neutral-400">admin@nenyahome.com · manager@nenyahome.com · customer@nenyahome.com <UserRound className="hidden" /></p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<main className="bg-skyframe px-4 pb-24 pt-40 text-center text-sm font-semibold text-ink">Loading login…</main>}><LoginInner /></Suspense>;
}
