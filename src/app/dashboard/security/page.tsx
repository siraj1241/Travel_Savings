"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ShieldCheck, KeyRound, LogOut, Trash2, UserX, Lock } from "lucide-react";
import { api } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { Card, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast-store";
import { useState } from "react";

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "At least 8 characters")
    .regex(/[A-Z]/, "Add an uppercase letter")
    .regex(/[a-z]/, "Add a lowercase letter")
    .regex(/[0-9]/, "Add a number"),
});

export default function SecurityPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const form = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: "", newPassword: "" } });

  const changePassword = useMutation({
    mutationFn: (v: z.infer<typeof passwordSchema>) => api.post("/auth/change-password", v),
    onSuccess: () => {
      toast.success("Password changed", "All sessions were signed out — sign in again.");
      setUser(null);
      router.push("/login");
    },
    onError: (err) => toast.error("Change failed", err instanceof Error ? err.message : undefined),
  });

  const logoutAll = useMutation({
    mutationFn: () => api.delete("/auth/sessions"),
    onSuccess: () => {
      toast.success("Signed out everywhere");
      setUser(null);
      router.push("/");
    },
  });

  const deactivate = useMutation({
    mutationFn: () => api.post("/users/me/account", { action: "deactivate" }),
    onSuccess: () => {
      toast.info("Account deactivated", "Sign in again any time to reactivate.");
      setUser(null);
      router.push("/");
    },
    onError: (err) => toast.error("Could not deactivate", err instanceof Error ? err.message : undefined),
  });

  const deleteAccount = useMutation({
    mutationFn: () => api.delete("/users/me/account"),
    onSuccess: () => {
      toast.info("Account deleted", "We're sorry to see you go. Your data is being removed.");
      setUser(null);
      router.push("/");
    },
    onError: (err) => toast.error("Could not delete", err instanceof Error ? err.message : undefined),
  });

  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
        <ShieldCheck className="h-6 w-6 text-brand-600" /> Security settings
      </h1>

      {/* Change password */}
      <Card>
        <CardHeader title="Change password" subtitle="Rotates your sessions — you'll sign in again everywhere" />
        <form onSubmit={form.handleSubmit((v) => changePassword.mutate(v))} className="space-y-4" noValidate>
          <Input label="Current password" type="password" autoComplete="current-password" error={form.formState.errors.currentPassword?.message} {...form.register("currentPassword")} />
          <Input label="New password" type="password" autoComplete="new-password" hint="8+ chars with upper, lower and a number" error={form.formState.errors.newPassword?.message} {...form.register("newPassword")} />
          <Button type="submit" loading={changePassword.isPending}><KeyRound className="h-4 w-4" /> Update password</Button>
        </form>
      </Card>

      {/* Sessions */}
      <Card>
        <CardHeader title="Active sessions" subtitle="JWT sessions with hashed, rotating refresh tokens" />
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3.5">
          <div className="flex items-center gap-3">
            <Lock className="h-5 w-5 text-emerald-500" />
            <p className="text-sm text-slate-600">Sign out from all devices</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setLogoutAllOpen(true)}><LogOut className="h-3.5 w-3.5" /> Sign out all</Button>
        </div>
      </Card>

      {/* Danger zone */}
      <Card className="border-red-200">
        <CardHeader title="Danger zone" subtitle="These actions affect your entire account" />
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
            <div className="flex items-center gap-3">
              <UserX className="h-5 w-5 text-amber-500" />
              <p className="text-sm text-amber-800">Deactivate account — hides your profile until you sign in again</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setDeactivateOpen(true)}>Deactivate</Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/60 p-3.5">
            <div className="flex items-center gap-3">
              <Trash2 className="h-5 w-5 text-red-500" />
              <p className="text-sm text-red-700">Delete account permanently — requires no active bookings</p>
            </div>
            <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)}>Delete</Button>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={logoutAllOpen}
        title="Sign out from all devices?"
        description="Every session on every device will be revoked, including this one."
        confirmLabel="Sign out all"
        loading={logoutAll.isPending}
        onConfirm={() => logoutAll.mutate()}
        onCancel={() => setLogoutAllOpen(false)}
      />
      <ConfirmDialog
        open={deactivateOpen}
        title="Deactivate your account?"
        description="Your profile and rides are hidden immediately. Signing in again reactivates everything exactly as it was."
        confirmLabel="Deactivate"
        destructive
        loading={deactivate.isPending}
        onConfirm={() => deactivate.mutate()}
        onCancel={() => setDeactivateOpen(false)}
      />
      <ConfirmDialog
        open={deleteOpen}
        title="Delete your account permanently?"
        description="This cannot be undone. Saved travellers, favourites and history are removed. Active bookings must be cancelled first."
        confirmLabel="Delete forever"
        destructive
        loading={deleteAccount.isPending}
        onConfirm={() => deleteAccount.mutate()}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
