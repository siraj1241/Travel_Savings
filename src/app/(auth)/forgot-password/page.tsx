"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api-client";
import { AuthShell } from "@/components/auth/auth-shell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-store";

const schema = z.object({ email: z.string().email("Enter a valid email") });

function ForgotForm() {
  const router = useRouter();
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  async function onSubmit(v: z.infer<typeof schema>) {
    try {
      const data = await api.post<{ resetToken?: string }>("/auth/forgot-password", v);
      const note = data.resetToken
        ? ` Reset link token: ${data.resetToken.slice(0, 12)}… (email delivery not configured in this environment)`
        : "";
      toast.success("Check your email", `If an account exists for ${v.email}, a reset link is on its way.${note}`);
      if (data.resetToken) {
        router.push(`/reset-password?token=${data.resetToken}&email=${encodeURIComponent(v.email)}`);
      }
    } catch (err) {
      toast.error("Request failed", err instanceof Error ? err.message : undefined);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the email linked to your account and we'll send a secure reset link."
      footer={
        <Link href="/login" className="font-semibold text-honey-600 hover:underline">
          ← Back to sign in
        </Link>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input label="Email" type="email" placeholder="you@example.com" autoComplete="email" error={form.formState.errors.email?.message} {...form.register("email")} />
        <Button type="submit" variant="pri" block loading={form.formState.isSubmitting}>
          Send reset link
        </Button>
      </form>
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <ForgotForm />
    </Suspense>
  );
}
