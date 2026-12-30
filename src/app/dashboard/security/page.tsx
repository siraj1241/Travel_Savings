"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ShieldCheck, KeyRound, LogOut, Trash2, UserX, Lock, Fingerprint, Smartphone, CheckCircle2 } from "lucide-react";
import { clsx } from "clsx";
import { api } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import {
  enrollBiometrics,
  forgetDevice,
  listDevices,
  biometricSupport,
  setAppLock,
  isAppLockEnabled,
} from "@/lib/webauthn-client";
import { Card, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast-store";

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
  const [forgetTarget, setForgetTarget] = useState<{ id: string; label: string } | null>(null);

  const form = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });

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

  const forgetMutation = useMutation({
    mutationFn: (id: string) => forgetDevice(id),
    onSuccess: () => {
      toast.success("Device removed");
      setForgetTarget(null);
    },
    onError: (err) => toast.error("Could not remove", err instanceof Error ? err.message : undefined),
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

      <BiometricCard onForget={(d) => setForgetTarget(d)} />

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
      <ConfirmDialog
        open={forgetTarget !== null}
        title={`Remove "${forgetTarget?.label ?? "device"}"?`}
        description="Biometric sign-in will stop working on that device. Passwords and sessions are unaffected."
        confirmLabel="Remove device"
        destructive
        loading={forgetMutation.isPending}
        onConfirm={() => forgetTarget && forgetMutation.mutate(forgetTarget.id)}
        onCancel={() => setForgetTarget(null)}
      />
    </div>
  );
}

/* ── Biometric (fingerprint / Face ID) enrollment + App Lock toggle ─────── */

function BiometricCard({ onForget }: { onForget: (device: { id: string; label: string }) => void }) {
  const qc = useQueryClient();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [appLock, setAppLockState] = useState(false);

  useEffect(() => {
    biometricSupport().then((s) => setSupported(s.platformAvailable));
    setAppLockState(isAppLockEnabled());
  }, []);

  const { data: devices, isLoading } = useQuery({
    queryKey: ["webauthn-devices"],
    queryFn: listDevices,
  });

  const enrollMutation = useMutation({
    mutationFn: enrollBiometrics,
    onSuccess: () => {
      toast.success("Device enrolled 🎉", "You can now sign in with your fingerprint or face.");
      qc.invalidateQueries({ queryKey: ["webauthn-devices"] });
    },
    onError: (err) =>
      toast.error("Enrollment failed", err instanceof Error ? err.message : "The device prompt was cancelled or unsupported."),
  });

  return (
    <Card>
      <CardHeader title="Biometric sign-in & App Lock" subtitle="Fingerprint / Face ID — the private key never leaves your device" />
      <div className="space-y-3">
        {supported === false && (
          <p className="rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-500">
            This browser doesn&apos;t support device biometrics (WebAuthn). Passwords and JWT sessions continue to work.
          </p>
        )}

        {/* Enrollment */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3.5">
          <div className="flex items-center gap-3">
            <Fingerprint className="h-5 w-5 text-brand-600" />
            <div>
              <p className="text-sm font-bold text-slate-800">Enroll this device</p>
              <p className="text-xs text-slate-400">Enables passwordless sign-in with biometrics</p>
            </div>
          </div>
          <Button size="sm" onClick={() => enrollMutation.mutate()} loading={enrollMutation.isPending} disabled={supported === false}>
            <Fingerprint className="h-4 w-4" /> Set up
          </Button>
        </div>

        {/* App Lock */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3.5">
          <div className="flex items-center gap-3">
            <Smartphone className="h-5 w-5 text-accent-600" />
            <div>
              <p className="text-sm font-bold text-slate-800">App Lock</p>
              <p className="text-xs text-slate-400">Ask for fingerprint / face every time the app opens</p>
            </div>
          </div>
          <label className={clsx("relative inline-flex h-7 w-12 cursor-pointer items-center rounded-full transition-colors", appLock ? "bg-brand-600" : "bg-slate-300")}>
            <input
              type="checkbox"
              className="sr-only"
              checked={appLock}
              disabled={(devices ?? []).length === 0 || supported === false}
              onChange={(e) => {
                setAppLock(e.target.checked);
                setAppLockState(e.target.checked);
                toast.success(e.target.checked ? "App Lock enabled 🔒" : "App Lock disabled", e.target.checked ? "You'll be asked for your fingerprint next time you open the app." : undefined);
              }}
            />
            <span className={clsx("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", appLock ? "left-6" : "left-1")} />
          </label>
        </div>

        {/* Enrolled devices */}
        <div>
          <p className="label flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> Enrolled devices</p>
          {isLoading ? (
            <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
          ) : (devices ?? []).length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-400">
              No devices enrolled yet — tap “Set up” and follow your device prompt.
            </p>
          ) : (
            <div className="space-y-2">
              {(devices ?? []).map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                  <div className="flex items-center gap-2.5">
                    <Smartphone className="h-4 w-4 text-slate-400" />
                    <div>
                      <p className="text-xs font-bold text-slate-700">{d.label}</p>
                      <p className="text-[11px] text-slate-400">
                        {d.deviceType === "singleDevice" ? "This device only" : "Synced with your account"} · enrolled{" "}
                        {new Date(d.createdAt).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" className="!text-red-600" onClick={() => onForget(d)} aria-label={`Remove ${d.label}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
