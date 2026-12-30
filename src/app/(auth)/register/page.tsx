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

  return (
    <AuthShell
      title="Create your account"
      subtitle="One account for buses, trains, flights and carpool rides."
      footer={
        <>
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">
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
        <Button type="submit" block loading={form.formState.isSubmitting}>
          Create account
        </Button>
        <p className="text-center text-[11px] leading-relaxed text-slate-400">
          By continuing you agree to our{" "}
          <Link href="/terms" className="underline">Terms</Link> and{" "}
          <Link href="/privacy" className="underline">Privacy Policy</Link>.
        </p>
      </form>
    </AuthShell>
  );
}
