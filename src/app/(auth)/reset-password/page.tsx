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

const schema = z.object({
  password: z
    .string()
    .min(8, "At least 8 characters")
    .regex(/[A-Z]/, "Add an uppercase letter")
    .regex(/[a-z]/, "Add a lowercase letter")
    .regex(/[0-9]/, "Add a number"),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });

function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token") ?? "";
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { password: "", confirm: "" } });

  async function onSubmit(v: z.infer<typeof schema>) {
    if (!token) {
      toast.error("Invalid reset link", "Request a fresh link from the forgot-password page.");
      return;
    }
    try {
      await api.post("/auth/reset-password", { token, password: v.password });
      toast.success("Password updated", "All other sessions were signed out. Sign in with your new password.");
      router.push("/login");
    } catch (err) {
      toast.error("Reset failed", err instanceof Error ? err.message : undefined);
    }
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="For your security, every other signed-in device will be logged out."
      footer={
        <Link href="/login" className="font-semibold text-honey-600 hover:underline">
          ← Back to sign in
        </Link>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input label="New password" type="password" autoComplete="new-password" error={form.formState.errors.password?.message} {...form.register("password")} />
        <Input label="Confirm password" type="password" autoComplete="new-password" error={form.formState.errors.confirm?.message} {...form.register("confirm")} />
        <Button type="submit" variant="pri" block loading={form.formState.isSubmitting}>
          Update password
        </Button>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
