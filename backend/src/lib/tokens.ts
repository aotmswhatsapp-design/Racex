import jwt, { type SignOptions } from "jsonwebtoken";
import type { CookieOptions, Response } from "express";
import type { Role } from "@prisma/client";
import { env, isProd } from "../config/env";
import { ApiError } from "./errors";

export const SESSION_COOKIE = "hz_session";

export type SessionPayload = {
  sub: string;
  role: Role;
  /** Mirrors User.tokenVersion so a password change can revoke live sessions. */
  ver: number;
};

export type SessionUser = SessionPayload & { iat: number; exp: number };

/**
 * "8h" / "30m" / "900" -> seconds. Kept deliberately small instead of pulling
 * in `ms`: the cookie's lifetime must match the token's, and a mismatch is how
 * you end up with a cookie that outlives the session it carries.
 */
export function durationToSeconds(value: string): number {
  const match = /^(\d+)\s*([smhd])?$/i.exec(value.trim());
  if (!match) return 8 * 60 * 60;

  const amount = Number(match[1]);
  const unit = (match[2] ?? "s").toLowerCase();
  const multiplier = unit === "d" ? 86400 : unit === "h" ? 3600 : unit === "m" ? 60 : 1;
  return amount * multiplier;
}

export function signSession(payload: SessionPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    algorithm: "HS256",
  };

  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifySession(token: string): SessionUser {
  try {
    return jwt.verify(token, env.JWT_SECRET) as SessionUser;
  } catch {
    throw ApiError.unauthorized("Your session has expired. Please sign in again.");
  }
}

/**
 * In production, storefront (Vercel) and API (Render) may sit on different
 * origins/sites, so default to `SameSite=None; Secure` (overridable via
 * `COOKIE_SAMESITE` when served behind a same-origin proxy). In local HTTP
 * development, stay on `SameSite=Lax` without `Secure`.
 */
function cookieOptions(): CookieOptions {
  const sameSite = env.COOKIE_SAMESITE ?? (isProd ? "none" : "lax");
  return {
    httpOnly: true,
    sameSite,
    secure: isProd || sameSite === "none",
    path: "/",
    maxAge: durationToSeconds(env.JWT_EXPIRES_IN) * 1000,
  };
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, cookieOptions());
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, { ...cookieOptions(), maxAge: undefined });
}
