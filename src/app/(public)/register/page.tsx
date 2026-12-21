"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, User, Mail, Lock, Phone, ImagePlus, Check, X } from "lucide-react";
import { useAuth, dashboardPath } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const passwordChecks = (pw: string) => [
  { label: "At least 8 characters", ok: pw.length >= 8 },
  { label: "One uppercase letter", ok: /[A-Z]/.test(pw) },
  { label: "One lowercase letter", ok: /[a-z]/.test(pw) },
  { label: "One number", ok: /\d/.test(pw) },
  { label: "One symbol (#@!…)", ok: /[^A-Za-z0-9]/.test(pw) },
];

const schema = z.object({
  name: z.string().min(2, "Please enter your full name."),
  email: z.string().email("Enter a valid email address."),
  password: z.string().refine((pw) => passwordChecks(pw).every((c) => c.ok), "Password must pass every rule below."),
  contact: z.string().min(6, "Enter a contact number."),
});
type Values = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const router = useRouter();
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [imageError, setImageError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });
  const pw = watch("password") || "";
  const checks = useMemo(() => passwordChecks(pw), [pw]);

  const onImage = (file: File | undefined) => {
    setImageError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) { setImageError("Please choose an image file (JPG, PNG or WebP)."); return; }
    if (file.size > 2 * 1024 * 1024) { setImageError("Image is larger than 2 MB — please choose a smaller one."); return; }
    setImagePreview(URL.createObjectURL(file));
  };

  const onSubmit = async (v: Values) => {
    setError(null);
    try {
      const u = await registerUser({ name: v.name, email: v.email, password: v.password, contact: v.contact, image: imagePreview || undefined });
      toast.success(`Welcome to NenyaHome, ${u.name.split(" ")[0]}!`, { description: "Your account starts as a Customer. Managers are verified by admin." });
      router.push(dashboardPath(u.role));
      router.refresh();
    } catch (e) { setError((e as Error).message); }
  };

  return (
    <main className="bg-skyframe px-3 pb-6 pt-28 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-xl rounded-[36px] bg-white p-6 shadow-lift sm:p-10">
        <h1 className="text-3xl font-bold tracking-[-0.03em] text-ink">Create your account</h1>
        <p className="mt-1.5 text-sm text-neutral-500">Free forever for guests. You’ll be a Customer to start — partners are verified separately.</p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-7 space-y-4">
          <div className="flex items-start gap-4">
            <button type="button" onClick={() => fileRef.current?.click()} aria-label="Upload profile image" className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-mist text-neutral-400 ring-1 ring-black/10 transition hover:bg-skyframe/50">
              {imagePreview ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={imagePreview} alt="Profile preview" className="h-full w-full object-cover" /> : <ImagePlus className="h-7 w-7" />}
            </button>
            <div className="min-w-0 flex-1">
              <label htmlFor="reg-image" className="field-label">Profile image <span className="font-normal text-neutral-400">(optional, max 2 MB)</span></label>
              <input ref={fileRef} id="reg-image" type="file" accept="image/*" className="hidden" onChange={(e) => onImage(e.target.files?.[0])} />
              <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full border-2 border-dashed border-neutral-300 px-4 py-2 text-[13px] font-bold text-ink transition hover:border-wood hover:text-wood">Choose image</button>
              {imageError && <p className="mt-1.5 text-xs font-semibold text-red-600" role="alert">{imageError}</p>}
              <p className="mt-1.5 text-[11px] text-neutral-400">Type &amp; size are validated before upload.</p>
            </div>
          </div>

          <div>
            <label htmlFor="reg-name" className="field-label flex items-center gap-1.5"><User className="h-4 w-4 text-wood" /> Full name</label>
            <input id="reg-name" autoComplete="name" placeholder="e.g. Nusrat Jahan" className="field" {...register("name")} aria-invalid={!!errors.name} />
            {errors.name && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.name.message}</p>}
          </div>
          <div>
            <label htmlFor="reg-email" className="field-label flex items-center gap-1.5"><Mail className="h-4 w-4 text-wood" /> Email</label>
            <input id="reg-email" type="email" autoComplete="email" placeholder="you@example.com" className="field" {...register("email")} aria-invalid={!!errors.email} />
            {errors.email && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="reg-contact" className="field-label flex items-center gap-1.5"><Phone className="h-4 w-4 text-wood" /> Contact number</label>
            <input id="reg-contact" type="tel" autoComplete="tel" placeholder="+880 1XXX-XXXXXX" className="field" {...register("contact")} aria-invalid={!!errors.contact} />
            {errors.contact && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.contact.message}</p>}
          </div>
          <div>
            <label htmlFor="reg-password" className="field-label flex items-center gap-1.5"><Lock className="h-4 w-4 text-wood" /> Password</label>
            <div className="relative">
              <input id="reg-password" type={showPw ? "text" : "password"} autoComplete="new-password" placeholder="Create a strong password" className="field pr-12" {...register("password")} aria-invalid={!!errors.password} />
              <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-neutral-500 hover:bg-mist">{showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
            </div>
            <ul className="mt-2.5 grid grid-cols-1 gap-1 sm:grid-cols-2" aria-label="Password rules">
              {checks.map((c) => (
                <li key={c.label} className={cn("flex items-center gap-1.5 text-[12px] font-semibold", c.ok ? "text-emerald-600" : "text-neutral-400")}>
                  {c.ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />} {c.label}
                </li>
              ))}
            </ul>
            {errors.password && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.password.message}</p>}
          </div>

          {error && <p className="rounded-[16px] bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700 ring-1 ring-red-200" role="alert">{error}</p>}
          <Button type="submit" variant="wood" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting ? "Creating account…" : "Register"}</Button>
        </form>

        <p className="mt-5 text-center text-sm text-neutral-500">Already have an account? <Link href="/login" className="font-bold text-wood hover:text-ink">Login</Link></p>
        <p className="mt-2 text-center text-[11px] text-neutral-400">Role and account status are assigned by NenyaHome — never from this form.</p>
      </div>
    </main>
  );
}
