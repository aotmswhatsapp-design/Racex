import type { RequestHandler } from "express";
import type { Role } from "@prisma/client";
import { ApiError } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { clearSessionCookie, SESSION_COOKIE, verifySession } from "../lib/tokens";
import { toPublicUser } from "../modules/auth/auth.service";

/**
 * Reads the session cookie and re-checks the user against the database.
 *
 * The extra query is deliberate: it means deactivating a user or bumping
 * `tokenVersion` revokes access immediately, instead of leaving a stolen token
 * valid until it expires.
 *
 * The same query also loads everything a client needs to render the account
 * chip, and stashes it on `req.account`. `/auth/me` and `/auth/session` then
 * answer without a second round trip — which matters because the storefront
 * navbar asks on every page load, and a second query doubles the wait.
 */
export const loadSession: RequestHandler = async (req, res, next) => {
  const token = req.cookies?.[SESSION_COOKIE] as string | undefined;

  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifySession(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        phone: true,
        role: true,
        createdAt: true,
        lastLoginAt: true,
        tokenVersion: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive || user.tokenVersion !== payload.ver) {
      // A dead cookie would otherwise keep satisfying the frontend proxy's
      // presence check, so drop it and let this request continue anonymously.
      clearSessionCookie(res);
      next();
      return;
    }

    req.user = { ...payload, role: user.role };
    req.account = toPublicUser(user);
    next();
  } catch {
    // A malformed or expired cookie is not an error — the cookie is cleared
    // and `requireAuth` decides what an anonymous request may do.
    clearSessionCookie(res);
    next();
  }
};

export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(ApiError.unauthorized());
    return;
  }

  next();
};

/** Guards /admin/*. STAFF cannot reach OWNER-only routes. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(ApiError.unauthorized());
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(ApiError.forbidden());
      return;
    }

    next();
  };
}

export const adminOnly = requireRole("ADMIN", "STAFF");
export const ownerOnly = requireRole("ADMIN");
