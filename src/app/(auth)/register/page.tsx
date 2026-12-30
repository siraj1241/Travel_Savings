"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api-client";
import { AuthShell } from "@/components/auth/auth-shell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-store";

const schema = z.object({
  name: z.string().min(2, "Tell us your name"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().regex(/^\+91[6-9]\d{9}$/, "Use +91 followed by 10 digits"),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .regex(/[A-Z]/, "Add an uppercase letter")
    .regex(/[a-z]/, "Add a lowercase letter")
    .regex(/[0-9]/, "Add a number"),
});

const STRENGTH_LABELS = ["Too short", "Weak", "Getting there", "Good", "Strong"];

/** Presentational strength score 0-4 — mirrors the schema checks, drives only the meter. */
function passwordStrength(pw: string): number {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score++;
  return score;
}

export default function RegisterPage() {
  const router = useRouter();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "+91", password: "" },
  });

  async function onSubmit(v: z.infer<typeof schema>) {
    try {
      const data = await api.post<{ devOtp?: string }>("/auth/register", v);
      const otpNote = data.devOtp ? ` Your OTP is ${data.devOtp} (email delivery is not configured in this environment).` : "";
      toast.success("Account created", `Verify your email to unlock bookings.${otpNote}`);
      router.push(`/verify-otp?email=${encodeURIComponent(v.email)}${data.devOtp ? `&otp=${data.devOtp}` : ""}`);
    } catch (err) {
      toast.error("Registration failed", err instanceof Error ? err.message : undefined);
    }
  }

  const password = form.watch("password");
  const strength = passwordStrength(password);

  return (
    <AuthShell
      title="Create your account"
      subtitle="One account for buses, trains, flights and carpool rides."
      footer={
        <>
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-honey-600 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input label="Full name" placeholder="Aarav Sharma" autoComplete="name" error={form.formState.errors.name?.message} {...form.register("name")} />
        <Input label="Email" type="email" placeholder="you@example.com" autoComplete="email" error={form.formState.errors.email?.message} {...form.register("email")} />
        <Input label="Mobile number" placeholder="+919812345678" hint="Used for ride bookings and driver contact" error={form.formState.errors.phone?.message} {...form.register("phone")} />
        <Input label="Password" type="password" placeholder="Min 8 chars with Aa1" autoComplete="new-password" error={form.formState.errors.password?.message} {...form.register("password")} />
        {password && (
          <div className="-mt-2 flex items-center gap-2.5" aria-hidden>
            <div className="flex flex-1 gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-pill ${i < strength ? "bg-honey-400" : "bg-stone-chip"}`} />
              ))}
            </div>
            <span className="text-tiny font-semibold text-ink-faint">{STRENGTH_LABELS[strength]}</span>
          </div>
        )}
        <Button type="submit" variant="pri" block loading={form.formState.isSubmitting}>
          Create account
        </Button>
        <p className="text-center text-tiny leading-relaxed text-ink-faint">
          By continuing you agree to our{" "}
          <Link href="/terms" className="text-ink-soft underline transition-colors hover:text-ink">Terms</Link> and{" "}
          <Link href="/privacy" className="text-ink-soft underline transition-colors hover:text-ink">Privacy Policy</Link>.
        </p>
      </form>
    </AuthShell>
  );
}
