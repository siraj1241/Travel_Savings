import type { NextResponse } from "next/server";
import { isProd } from "@/server/config/env";

/**
 * Auth cookie configuration — HttpOnly, SameSite=Lax, Secure in
 * production. The frontend never reads tokens via JS; CSRF surface is
 * limited to SameSite protection (no cookie-based state-changing
 * cross-site form posts accepted by our JSON-only handlers).
 */

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export function setAuthCookies(res: NextResponse, tokens: TokenPair): NextResponse {
  res.cookies.set("ts_access", tokens.accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60, // 1h — matches access token lifetime
  });
  res.cookies.set("ts_refresh", tokens.refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7d
  });
  return res;
}

export function clearAuthCookies(res: NextResponse): NextResponse {
  res.cookies.set("ts_access", "", { httpOnly: true, path: "/", maxAge: 0 });
  res.cookies.set("ts_refresh", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
