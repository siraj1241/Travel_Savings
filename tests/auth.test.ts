import { describe, it, expect, beforeEach } from "vitest";
import * as auth from "@/server/modules/auth/auth.service";
import { createEmptyStore, getStore } from "@/server/db/store";
import { seedStore } from "@/server/db/seed";
import { registerSchema, loginSchema } from "@/server/modules/auth/auth.validation";
import { ValidationError } from "@/server/common/errors";

/**
 * Auth service tests — registration, OTP verification, login,
 * refresh-token rotation and password flows.
 */

function resetStore() {
  const fresh = seedStore();
  const g = globalThis as typeof globalThis & { __travelSaverDb?: ReturnType<typeof createEmptyStore> };
  g.__travelSaverDb = fresh;
}

const NEW_USER = {
  name: "Vitest Traveller",
  email: "vitest@example.com",
  phone: "+919812345611",
  password: "Strong@123",
};

describe("auth validation schemas", () => {
  it("rejects a weak password", () => {
    expect(registerSchema.safeParse({ ...NEW_USER, password: "weak" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...NEW_USER, password: "NoDigits@here" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...NEW_USER, password: "Strong@123" }).success).toBe(true);
  });

  it("rejects invalid Indian phone numbers", () => {
    expect(registerSchema.safeParse({ ...NEW_USER, phone: "12345" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...NEW_USER, phone: "+919812345611" }).success).toBe(true);
  });

  it("requires email + password on login", () => {
    expect(loginSchema.safeParse({ email: "not-an-email", password: "x" }).success).toBe(false);
  });
});

describe("registration + OTP", () => {
  beforeEach(resetStore);

  it("registers a new user with a dev OTP", async () => {
    const result = await auth.register(NEW_USER);
    expect(result.user.email).toBe(NEW_USER.email);
    expect(result.user.role).toBe("USER");
    expect(result.devOtp).toMatch(/^\d{6}$/);
  });

  it("prevents duplicate email registration", async () => {
    await auth.register(NEW_USER);
    await expect(auth.register(NEW_USER)).rejects.toThrow(/already exists/i);
  });

  it("verifies email with the issued OTP exactly once", async () => {
    const { devOtp } = await auth.register(NEW_USER);
    const verified = await auth.verifyOtp({ email: NEW_USER.email, code: devOtp!, purpose: "EMAIL" });
    expect(verified.user.emailVerified).toBe(true);
    // Reusing a consumed OTP must fail.
    await expect(auth.verifyOtp({ email: NEW_USER.email, code: devOtp!, purpose: "EMAIL" })).rejects.toThrow();
  });

  it("rejects a wrong OTP", async () => {
    await auth.register(NEW_USER);
    await expect(auth.verifyOtp({ email: NEW_USER.email, code: "000000", purpose: "EMAIL" })).rejects.toThrow(ValidationError);
  });
});

describe("login & sessions", () => {
  beforeEach(resetStore);

  it("signs in with valid credentials and rotates refresh tokens", async () => {
    const login1 = await auth.login({ email: "demo@travelsaver.dev", password: "Demo@12345" }, "test-ip");
    expect(login1.user.emailVerified).toBe(true);

    const rotated = await auth.refresh(login1.refreshToken);
    expect(rotated.accessToken).toBeTruthy();

    // The first refresh token is revoked after rotation.
    await expect(auth.refresh(login1.refreshToken)).rejects.toThrow();
  });

  it("rejects invalid credentials with a uniform message", async () => {
    await expect(auth.login({ email: "demo@travelsaver.dev", password: "Wrong@123" }, "test-ip")).rejects.toThrow(/Invalid email or password/);
    await expect(auth.login({ email: "ghost@nowhere.dev", password: "Whatever@1" }, "test-ip")).rejects.toThrow(/Invalid email or password/);
  });

  it("locks the account after repeated failures", async () => {
    for (let i = 0; i < 6; i++) {
      await expect(auth.login({ email: "demo@travelsaver.dev", password: "Wrong@123" }, "test-ip")).rejects.toThrow();
    }
    await expect(auth.login({ email: "demo@travelsaver.dev", password: "Demo@12345" }, "test-ip")).rejects.toThrow(/Too many failed attempts/);
  });

  it("revokes all sessions on logout-everywhere", async () => {
    const login1 = await auth.login({ email: "demo@travelsaver.dev", password: "Demo@12345" }, "a");
    const login2 = await auth.login({ email: "demo@travelsaver.dev", password: "Demo@12345" }, "b");
    auth.logoutAll(login1.user.id);
    await expect(auth.refresh(login1.refreshToken)).rejects.toThrow();
    await expect(auth.refresh(login2.refreshToken)).rejects.toThrow();
  });
});

describe("password flows", () => {
  beforeEach(resetStore);

  it("resets a password with a valid token and invalidates sessions", async () => {
    const login = await auth.login({ email: "demo@travelsaver.dev", password: "Demo@12345" }, "x");
    const { resetToken } = auth.forgotPassword("demo@travelsaver.dev");
    expect(resetToken).toBeTruthy();

    await auth.resetPassword({ token: resetToken!, password: "NewPass@123" });
    // Old refresh token is revoked.
    await expect(auth.refresh(login.refreshToken)).rejects.toThrow();
    // New password signs in; old one no longer does.
    await expect(auth.login({ email: "demo@travelsaver.dev", password: "Demo@12345" }, "x")).rejects.toThrow();
    const fresh = await auth.login({ email: "demo@travelsaver.dev", password: "NewPass@123" }, "x");
    expect(fresh.accessToken).toBeTruthy();
  });

  it("does not enumerate accounts on forgot-password", () => {
    const known = auth.forgotPassword("demo@travelsaver.dev");
    const unknown = auth.forgotPassword("nobody@nowhere.dev");
    expect(Object.keys(known)).toEqual(Object.keys(unknown));
  });

  it("changes password only with the correct current password", async () => {
    await expect(
      auth.changePassword("usr_demo", "WrongCurrent@1", "Brand@New123"),
    ).rejects.toThrow(ValidationError);
    await auth.changePassword("usr_demo", "Demo@12345", "Brand@New123");
    const relog = await auth.login({ email: "demo@travelsaver.dev", password: "Brand@New123" }, "x");
    expect(relog.user.id).toBe("usr_demo");
  });
});
