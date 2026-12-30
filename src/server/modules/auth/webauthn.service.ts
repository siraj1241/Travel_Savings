import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { ensureSeeded } from "@/server/db/seed";
import { getStore } from "@/server/db/store";
import { UnauthorizedError, NotFoundError, ValidationError } from "@/server/common/errors";
import { publicUser } from "./auth.service";
import type { DbUser } from "@/server/db/store";
import type { User } from "@/types";
import { randomBytes } from "crypto";

/**
 * Biometric sign-in (WebAuthn passkeys) — fingerprint / Face ID / Touch ID
 * via the device's platform authenticator.
 *
 * Flow:
 *  - Enroll: authenticated user requests registration options → the browser
 *    prompts the device biometric → the attestation is verified server-side
 *    and the credential's PUBLIC KEY is stored (private key never leaves the
 *    device).
 *  - Sign in: the browser prompts the biometric (discoverable credential —
 *    no username needed) → the assertion is verified against the stored
 *    public key → JWT session cookies are issued (same as password login).
 *
 * JWT access/refresh tokens remain the session mechanism; the biometric is
 * an additional, passwordless way to mint them.
 */

const CHALLENGE_TTL_MS = 5 * 60 * 1000;

export function rpFromRequest(req: Request): { rpID: string; origin: string } {
  const url = new URL(req.url);
  const forwardedHost = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? url.host;
  const rpID = forwardedHost.split(",")[0].trim().split(":")[0];
  const proto = req.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  return { rpID, origin: `${proto}://${forwardedHost.split(",")[0].trim()}` };
}

function rememberChallenge(purpose: "register" | "login", challenge: string, userId: string | null): void {
  const store = getStore();
  store.webauthnChallenges.set(challenge, {
    purpose,
    userId,
    expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS).toISOString(),
  });
  // keep the map small — drop expired entries opportunistically
  if (store.webauthnChallenges.size > 50) {
    const now = Date.now();
    for (const [k, v] of store.webauthnChallenges) {
      if (new Date(v.expiresAt).getTime() < now) store.webauthnChallenges.delete(k);
    }
  }
}

function consumeChallenge(challenge: string, purpose: "register" | "login"): { userId: string | null } {
  const store = getStore();
  const entry = store.webauthnChallenges.get(challenge);
  if (!entry || entry.purpose !== purpose) {
    throw new UnauthorizedError("Biometric request expired — try again");
  }
  store.webauthnChallenges.delete(challenge);
  if (new Date(entry.expiresAt).getTime() < Date.now()) {
    throw new UnauthorizedError("Biometric request expired — try again");
  }
  return { userId: entry.userId };
}

/* ── Registration (enroll a device) ──────────────────────────────── */

export async function registrationOptions(user: User, req: Request) {
  const { rpID } = rpFromRequest(req);
  const options = await generateRegistrationOptions({
    rpName: "TravelSaver",
    rpID,
    userID: new TextEncoder().encode(user.id),
    userName: user.email,
    userDisplayName: user.name,
    attestationType: "none",
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "required",
      authenticatorAttachment: "platform",
    },
    // Prevent re-registering an existing credential on the same device.
    excludeCredentials: getStore()
      .webauthnCredentials.filter((c) => c.userId === user.id)
      .map((c) => ({ id: c.id as string })),
  });
  rememberChallenge("register", options.challenge, user.id);
  return { options };
}

export async function verifyRegistration(
  user: User,
  req: Request,
  attestation: RegistrationResponseJSON,
  label?: string,
) {
  const { rpID, origin } = rpFromRequest(req);
  const expectedChallenge = attestation.response?.clientDataJSON
    ? extractChallenge(attestation.response.clientDataJSON)
    : null;
  if (!expectedChallenge) throw new ValidationError([{ path: "attestation", message: "Invalid biometric response" }]);
  consumeChallenge(expectedChallenge, "register");

  const verification = await verifyRegistrationResponse({
    response: attestation,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
  });
  if (!verification.verified || !verification.registrationInfo) {
    throw new UnauthorizedError("Device could not be verified");
  }

  const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
  const store = getStore();
  const record = {
    id: credential.id,
    userId: user.id,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    transports: credential.transports ?? [],
    deviceType: credentialDeviceType,
    backedUp: credentialBackedUp,
    label: label?.slice(0, 60) || "This device",
    createdAt: new Date().toISOString(),
  };
  store.webauthnCredentials.push(record);
  return { credentialId: record.id, label: record.label, deviceType: record.deviceType, backedUp: record.backedUp };
}

/* ── Authentication (biometric sign-in) ─────────────────────────── */

export async function authenticationOptions(req: Request) {
  const { rpID } = rpFromRequest(req);
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "required",
    // discoverable credentials → usernameless fingerprint/Face ID sign-in
  });
  rememberChallenge("login", options.challenge, null);
  return { options };
}

export async function verifyAuthentication(
  req: Request,
  assertion: AuthenticationResponseJSON,
): Promise<{ user: User; dbUser: DbUser }> {
  const { rpID, origin } = rpFromRequest(req);
  const store = getStore();
  const credentialId = assertion.id;
  const record = store.webauthnCredentials.find((c) => c.id === credentialId);
  if (!record) throw new UnauthorizedError("This device is not enrolled for biometric sign-in");

  const expectedChallenge = extractChallenge(assertion.response.clientDataJSON);
  if (!expectedChallenge) throw new ValidationError([{ path: "assertion", message: "Invalid biometric response" }]);
  consumeChallenge(expectedChallenge, "login");

  const verification = await verifyAuthenticationResponse({
    response: assertion,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
    credential: {
      id: record.id,
      publicKey: new Uint8Array(Buffer.from(record.publicKey, "base64url")),
      counter: record.counter,
      transports: record.transports as never,
    },
  });
  if (!verification.verified) {
    throw new UnauthorizedError("Biometric verification failed");
  }

  // Update the clone counter (replay protection).
  record.counter = verification.authenticationInfo.newCounter;

  const dbUser = store.users.find((u) => u.id === record.userId) as DbUser | undefined;
  if (!dbUser) throw new NotFoundError("Account not found");
  if (dbUser.status !== "ACTIVE") throw new UnauthorizedError("This account has been suspended. Contact support.");

  return { user: publicUser(dbUser), dbUser };
}

/* ── Management ─────────────────────────────────────────────────── */

export function listCredentials(user: User) {
  return getStore()
    .webauthnCredentials.filter((c) => c.userId === user.id)
    .map(({ id, label, deviceType, backedUp, createdAt }) => ({ id, label, deviceType, backedUp, createdAt }));
}

export function removeCredential(user: User, credentialId: string): void {
  const store = getStore();
  const idx = store.webauthnCredentials.findIndex((c) => c.id === credentialId && c.userId === user.id);
  if (idx === -1) throw new NotFoundError("Device not found");
  store.webauthnCredentials.splice(idx, 1);
}

/* ── Helpers ─────────────────────────────────────────────────────── */

/** clientDataJSON is base64url-encoded JSON containing the challenge. */
function extractChallenge(clientDataJSON: string): string | null {
  try {
    const decoded = Buffer.from(clientDataJSON, "base64url").toString("utf8");
    const parsed = JSON.parse(decoded) as { challenge?: string };
    return parsed.challenge ?? null;
  } catch {
    return null;
  }
}

/** Random challenge for the local App-Lock ceremony (client-side gate). */
export function localChallenge(): string {
  return randomBytes(32).toString("base64url");
}

// Re-exported so ensureSeeded() has a stable import site for tests.
export { ensureSeeded };
