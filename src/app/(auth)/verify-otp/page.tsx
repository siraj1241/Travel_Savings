"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api-client";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-store";

function VerifyOtpForm() {
  const params = useSearchParams();
  const router = useRouter();
  const email = params.get("email") ?? "";
  const prefill = params.get("otp") ?? "";
  const [digits, setDigits] = useState<string[]>(prefill ? prefill.split("") : Array(6).fill(""));
  const [busy, setBusy] = useState(false);

  function setDigit(i: number, v: string) {
    const clean = v.replace(/\D/g, "");
    setDigits((d) => {
      const next = [...d];
      if (clean.length > 1) {
        clean.split("").slice(0, 6).forEach((c, idx) => (next[idx] = c));
        return next;
      }
      next[i] = clean;
      return next;
    });
    if (clean && i < 5) {
      document.getElementById(`otp-${i + 1}`)?.focus();
    }
  }

  async function verify() {
    const code = digits.join("");
    if (code.length !== 6) {
      toast.error("Enter the 6-digit code");
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/verify-otp", { email, code, purpose: "EMAIL" });
      toast.success("Email verified 🎉", "Sign in to start booking.");
      router.push("/login");
    } catch (err) {
      toast.error("Verification failed", err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    try {
      const data = await api.post<{ devOtp?: string }>("/auth/resend-otp", { email, purpose: "EMAIL" });
      toast.success("New OTP sent", data.devOtp ? `Your OTP: ${data.devOtp}` : "Check your inbox");
      if (data.devOtp) setDigits(data.devOtp.split(""));
    } catch (err) {
      toast.error("Could not resend", err instanceof Error ? err.message : undefined);
    }
  }

  return (
    <AuthShell
      title="Verify your email"
      subtitle={`We sent a 6-digit code to ${email || "your email"}. Enter it below to activate bookings.`}
      footer={
        <button onClick={resend} className="font-semibold text-brand-600 hover:underline">
          Didn&apos;t get the code? Resend
        </button>
      }
    >
      <div className="flex justify-between gap-2" role="group" aria-label="OTP digits">
        {digits.map((d, i) => (
          <input
            key={i}
            id={`otp-${i}`}
            value={d}
            onChange={(e) => setDigit(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[i] && i > 0) document.getElementById(`otp-${i - 1}`)?.focus();
            }}
            inputMode="numeric"
            maxLength={1}
            aria-label={`Digit ${i + 1}`}
            className="input-base h-14 text-center text-xl font-bold tracking-widest"
          />
        ))}
      </div>
      <Button block className="mt-5" onClick={verify} loading={busy}>
        Verify email
      </Button>
      <p className="mt-4 text-center text-sm text-slate-500">
        <Link href="/login" className="hover:underline">Skip for now</Link> — you can verify any time from your profile.
      </p>
    </AuthShell>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense>
      <VerifyOtpForm />
    </Suspense>
  );
}
