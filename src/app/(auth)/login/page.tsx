"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Fingerprint, Smartphone } from "lucide-react";
import { api } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { biometricLogin, biometricSupport } from "@/lib/webauthn-client";
import { AuthShell } from "@/components/auth/auth-shell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-store";
import type { User } from "@/types";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const setUser = useAuthStore((s) => s.setUser);
  const next = params.get("next");
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioBusy, setBioBusy] = useState(false);

  useEffect(() => {
    biometricSupport().then((s) => setBioAvailable(s.platformAvailable));
  }, []);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(v: z.infer<typeof schema>) {
    try {
      const data = await api.post<{ user: User }>("/auth/login", v);
      setUser(data.user);
      toast.success(`Welcome back, ${data.user.name.split(" ")[0]}!`);
      router.push(next || (data.user.role !== "USER" ? "/admin" : "/dashboard"));
    } catch (err) {
      toast.error("Sign in failed", err instanceof Error ? err.message : undefined);
    }
  }

  async function onBiometricLogin() {
    setBioBusy(true);
    try {
      const user = await biometricLogin();
      setUser(user);
      toast.success(`Welcome back, ${user.name.split(" ")[0]}!`, "Signed in with your fingerprint / face.");
      router.push(next || (user.role !== "USER" ? "/admin" : "/dashboard"));
    } catch (err) {
      toast.error("Biometric sign-in failed", err instanceof Error ? err.message : "No enrolled device, or the prompt was cancelled.");
    } finally {
      setBioBusy(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back 👋"
      subtitle="Sign in to book tickets, manage rides and see your trips."
      footer={
        <>
          New to TravelSaver?{" "}
          <Link href="/register" className="font-semibold text-brand-600 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input label="Email" type="email" placeholder="you@example.com" autoComplete="email" error={form.formState.errors.email?.message} {...form.register("email")} />
        <Input label="Password" type="password" placeholder="••••••••" autoComplete="current-password" error={form.formState.errors.password?.message} {...form.register("password")} />
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs font-semibold text-brand-600 hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" block loading={form.formState.isSubmitting}>
          Sign in
        </Button>
      </form>

      {/* Biometric sign-in — fingerprint / Face ID / Touch ID */}
      {bioAvailable && (
        <>
          <div className="my-4 flex items-center gap-3" aria-hidden>
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">or</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>
          <Button variant="outline" block onClick={onBiometricLogin} loading={bioBusy}>
            <Fingerprint className="h-5 w-5 text-brand-600" /> Sign in with biometrics
          </Button>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <Smartphone className="h-3.5 w-3.5" /> Fingerprint / Face ID — enroll from Dashboard → Security
          </p>
        </>
      )}

      <div className="mt-5 rounded-xl border border-dashed border-brand-200 bg-brand-50/60 p-3 text-xs leading-relaxed text-brand-800">
        <p className="font-bold">Demo accounts</p>
        <p>Traveller — demo@travelsaver.dev / Demo@12345</p>
        <p>Admin — admin@travelsaver.dev / Admin@12345</p>
      </div>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
