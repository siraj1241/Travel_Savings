"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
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
