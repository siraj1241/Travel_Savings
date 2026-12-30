"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Fingerprint } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { isAppLockEnabled, unlockLocally } from "@/lib/webauthn-client";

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
  const [attempts, setAttempts] = useState(0);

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
    else {
      setFailed(true);
      setAttempts((a) => a + 1);
    }
  }

  if (!needsUnlock) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex flex-col items-center justify-center gap-4 bg-ink px-6 text-center text-paper-card"
      role="alertdialog"
      aria-modal="true"
      aria-label="App locked — biometric verification required"
    >
      <Image src="/images/banana.png" alt="" width={56} height={56} className="h-14 w-14 rounded-full" />
      <div>
        <h1 className="text-h2">meel is locked</h1>
        <p className="mt-1.5 text-body text-paper-card/75">
          Welcome back, {user?.name.split(" ")[0]}. Confirm your fingerprint or face to open the app.
        </p>
      </div>
      <button
        onClick={unlock}
        disabled={busy}
        className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 transition-transform hover:scale-105 active:scale-95 disabled:opacity-60"
        aria-label="Unlock with fingerprint or Face ID"
      >
        <Fingerprint className={busy ? "h-8 w-8 animate-pulse text-honey-400" : "h-8 w-8 text-honey-400"} />
      </button>
      {failed && <p className="text-small font-semibold text-honey-300">Verification failed — try again.</p>}
      {attempts > 0 && (
        <p className="text-small text-paper-card/60">
          Failed unlock attempts: <span className="num">{attempts}</span>
        </p>
      )}
      <p className="text-small text-paper-card/60">Biometric data never leaves your device.</p>
      <Link href="/login" className="text-small font-semibold text-paper-card/80 underline underline-offset-2 hover:text-paper-card">
        Enter passcode instead
      </Link>
    </div>
  );
}
