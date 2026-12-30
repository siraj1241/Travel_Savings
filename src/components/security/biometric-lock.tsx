"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Fingerprint, Lock } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { isAppLockEnabled, unlockLocally } from "@/lib/webauthn-client";
import { Button } from "@/components/ui/button";

/**
 * App Lock — banking-style biometric gate. When a signed-in user has
 * enabled the lock (Dashboard → Security → App Lock), opening the app
 * shows this full-screen overlay until the device fingerprint / Face ID
 * is presented. The session itself remains JWT-verified server-side;
 * this gate protects the screen contents on a shared/mobile device.
 */
export function BiometricLock() {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const [needsUnlock, setNeedsUnlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) return;
    if (!isAppLockEnabled()) return;
    if (window.sessionStorage.getItem("travelsaver-unlocked") === "1") return;
    setNeedsUnlock(true);
  }, [user, loading]);

  async function unlock() {
    setBusy(true);
    setFailed(false);
    const ok = await unlockLocally();
    setBusy(false);
    if (ok) setNeedsUnlock(false);
    else setFailed(true);
  }

  if (!needsUnlock) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex flex-col items-center justify-center gap-5 bg-gradient-to-b from-brand-700 to-brand-900 px-6 text-center text-white"
      role="alertdialog"
      aria-modal="true"
      aria-label="App locked — biometric verification required"
    >
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white/10 ring-4 ring-white/10">
        <Lock className="h-9 w-9" aria-hidden />
      </span>
      <div>
        <h1 className="text-xl font-extrabold">TravelSaver is locked</h1>
        <p className="mt-1.5 text-sm text-brand-100">
          Welcome back, {user?.name.split(" ")[0]}. Confirm your fingerprint or face to open the app.
        </p>
      </div>
      <button
        onClick={unlock}
        disabled={busy}
        className="flex h-24 w-24 items-center justify-center rounded-full bg-white text-brand-700 shadow-pop transition-transform hover:scale-105 active:scale-95 disabled:opacity-60"
        aria-label="Unlock with fingerprint or Face ID"
      >
        <Fingerprint className={busy ? "h-11 w-11 animate-pulse" : "h-11 w-11"} />
      </button>
      {failed && <p className="text-sm text-amber-300">Verification failed — try again.</p>}
      <p className="text-xs text-brand-200">Biometric data never leaves your device.</p>
      <Link href="/login" className="text-xs font-semibold text-brand-200 underline">
        Use password instead
      </Link>
    </div>
  );
}
