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
 * `sameSite: "lax"` (not "none") is what keeps this cookie first-party: the
 * browser only ever talks to the storefront origin, which proxies /api/* to
 * this service. Nothing about the admin panel requires a cross-site cookie.
 */
function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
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
