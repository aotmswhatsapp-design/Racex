import type { RequestHandler } from "express";
import { allowedOrigins } from "../config/env";
import { ApiError } from "../lib/errors";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Second line of CSRF defence behind `SameSite=Lax`.
 *
 * A browser always sends `Origin` on a state-changing fetch, so a request
 * carrying a foreign origin is rejected outright. Requests without `Origin`
 * (server-to-server, curl, native apps) are allowed — they present no cookie
 * unless the caller already had it.
 */
export const originGuard: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const origin = req.get("origin")?.trim().replace(/\/+$/, "");

  if (origin && !allowedOrigins.includes(origin)) {
    next(new ApiError(403, "FORBIDDEN_ORIGIN", "This origin is not allowed to make changes."));
    return;
  }

  next();
};
