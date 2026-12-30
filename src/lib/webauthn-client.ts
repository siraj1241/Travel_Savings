"use client";

import {
  startAuthentication,
  startRegistration,
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
} from "@simplewebauthn/browser";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/browser";
import { api } from "@/lib/api-client";
import type { User } from "@/types";

/**
 * Biometric sign-in client (WebAuthn passkeys): fingerprint, Face ID or
 * Touch ID via the device's platform authenticator. The private key never
 * leaves the device; the server stores only the public key.
 */

export interface BiometricSupport {
  supported: boolean;
  platformAvailable: boolean;
}

export async function biometricSupport(): Promise<BiometricSupport> {
  if (typeof window === "undefined") return { supported: false, platformAvailable: false };
  const supported = browserSupportsWebAuthn();
  const platformAvailable = supported ? await platformAuthenticatorIsAvailable() : false;
  return { supported, platformAvailable };
}

/** Enroll the current device (must be signed in with JWT session). */
export async function enrollBiometrics(): Promise<{ label: string; deviceType: string }> {
  const opts = await api.post<{ options: PublicKeyCredentialCreationOptionsJSON }>("/auth/webauthn/register/options", {
    label: defaultDeviceLabel(),
  });
  const attestation: RegistrationResponseJSON = await startRegistration({ optionsJSON: opts.options });
  return api.post<{ label: string; deviceType: string }>("/auth/webauthn/register/verify", {
    attestation,
    label: defaultDeviceLabel(),
  });
}

/** Passwordless biometric sign-in → JWT session cookies. */
export async function biometricLogin(): Promise<User> {
  const opts = await api.post<{ options: PublicKeyCredentialRequestOptionsJSON }>("/auth/webauthn/login/options");
  const assertion: AuthenticationResponseJSON = await startAuthentication({ optionsJSON: opts.options });
  const data = await api.post<{ user: User }>("/auth/webauthn/login/verify", { assertion });
  return data.user;
}

export interface EnrolledDevice {
  id: string;
  label: string;
  deviceType: string;
  backedUp: boolean;
  createdAt: string;
}

export async function listDevices(): Promise<EnrolledDevice[]> {
  return api.get<EnrolledDevice[]>("/auth/webauthn/credentials");
}

export async function forgetDevice(credentialId: string): Promise<void> {
  await api.delete(`/auth/webauthn/credentials/${credentialId}`);
}

/* ── App Lock (banking-style local gate) ─────────────────────────── */

const LOCK_KEY = "travelsaver-app-lock";

export function isAppLockEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(LOCK_KEY) === "enabled";
}

export function setAppLock(enabled: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCK_KEY, enabled ? "enabled" : "disabled");
  window.sessionStorage.removeItem("travelsaver-unlocked");
}

function defaultDeviceLabel(): string {
  if (typeof navigator === "undefined") return "This device";
  const ua = navigator.userAgent;
  if (/iPhone|iPad/i.test(ua)) return "iPhone / iPad (Face ID / Touch ID)";
  if (/Android/i.test(ua)) return "Android device (fingerprint)";
  if (/Macintosh/i.test(ua)) return "Mac (Touch ID)";
  if (/Windows/i.test(ua)) return "Windows PC (Windows Hello)";
  return "This device";
}

/**
 * Local WebAuthn ceremony for the App Lock screen: prompts the biometric
 * without contacting the server (the gate is UX-level, the session itself
 * is always JWT-verified server-side).
 */
export async function unlockLocally(): Promise<boolean> {
  try {
    if (!browserSupportsWebAuthn()) return false;
    const opts = await api.post<{ options: PublicKeyCredentialRequestOptionsJSON }>("/auth/webauthn/login/options");
    // Replace the server challenge with a local one — we only need the
    // biometric prompt, not a server-verifiable assertion here.
    const local: PublicKeyCredentialRequestOptionsJSON = {
      ...opts.options,
      challenge: Array.from(crypto.getRandomValues(new Uint8Array(32))).map((b) => String.fromCharCode(b)).join(""),
    };
    await startAuthentication({ optionsJSON: local });
    window.sessionStorage.setItem("travelsaver-unlocked", "1");
    return true;
  } catch {
    return false;
  }
}
