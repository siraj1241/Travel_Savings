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
  const [remember, setRemember] = useState(false);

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
          New here?{" "}
          <Link href="/register" className="font-semibold text-honey-600 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input label="Email" type="email" placeholder="you@example.com" autoComplete="email" error={form.formState.errors.email?.message} {...form.register("email")} />
        <Input label="Password" type="password" placeholder="••••••••" autoComplete="current-password" error={form.formState.errors.password?.message} {...form.register("password")} />
        <div className="flex items-center justify-between">
          <label htmlFor="remember-me" className="flex cursor-pointer items-center gap-2 text-small text-ink-soft">
            <input
              id="remember-me"
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 accent-honey-400"
            />
            Remember me
          </label>
          <Link href="/forgot-password" className="text-small font-semibold text-honey-600 hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" variant="pri" block loading={form.formState.isSubmitting}>
          Sign in
        </Button>
      </form>

      {/* Biometric sign-in — fingerprint / Face ID / Touch ID */}
      {bioAvailable && (
        <>
          <div className="my-4 flex items-center gap-3" aria-hidden>
            <span className="h-px flex-1 bg-stone-line" />
            <span className="text-tiny font-semibold uppercase tracking-wider text-ink-faint">or</span>
            <span className="h-px flex-1 bg-stone-line" />
          </div>
          <Button variant="out" block onClick={onBiometricLogin} loading={bioBusy}>
            <Fingerprint className="h-5 w-5 text-honey-600" /> Unlock with passkey or Face ID
          </Button>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-tiny text-ink-faint">
            <Smartphone className="h-3.5 w-3.5" /> Fingerprint / Face ID — enroll from Dashboard → Security
          </p>
        </>
      )}

      <div className="mt-5 rounded-field border border-dashed border-honey-200 bg-honey-100 p-3 text-small leading-relaxed text-honey-800">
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
