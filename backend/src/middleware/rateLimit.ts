import rateLimit from "express-rate-limit";
import { ApiError } from "../lib/errors";

/**
 * Behind a proxy (Render, Vercel, Cloudflare) the client IP only resolves
 * correctly when `trust proxy` is set — see app.ts. Without it every request
 * shares one bucket and the first few logins lock out the whole site.
 */
const common = {
  standardHeaders: "draft-7" as const,
  legacyHeaders: false,
  handler: () => {
    throw ApiError.tooMany("Too many attempts. Please wait a few minutes and try again.");
  },
};

/** Sign-in: 10 attempts per 15 minutes per IP. */
export const loginLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
});

/** Sign-up: 5 new accounts per hour per IP — plenty for a real shop, hostile to scripts. */
export const signupLimiter = rateLimit({
  ...common,
  windowMs: 60 * 60 * 1000,
  limit: 5,
});

/** OAuth round-trips: enough for a retry, not for enumeration. */
export const oauthLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 20,
});

/**
 * Public enquiry form: a real customer may submit twice while deciding, so the
 * ceiling is generous enough for a family sharing one connection and still far
 * below what a spam script needs.
 */
export const enquiryLimiter = rateLimit({
  ...common,
  windowMs: 10 * 60 * 1000,
  limit: 8,
});

/**
 * Checkout: a shopper places one booking, maybe retries once. Capping at ten
 * leaves room for a family on one connection without inviting order spam.
 */
export const orderLimiter = rateLimit({
  ...common,
  windowMs: 10 * 60 * 1000,
  limit: 10,
});

/**
 * Booking lookup by reference. Generous enough for a customer refreshing the
 * confirmation page, tight enough that guessing a `HZ-XXXXX` code is not worth
 * the effort.
 */
export const orderLookupLimiter = rateLimit({
  ...common,
  windowMs: 10 * 60 * 1000,
  limit: 60,
});

/**
 * Coupon previews. A shopper may try two or three codes; the cap keeps the
 * endpoint from being used to brute-force the code space.
 */
export const couponLimiter = rateLimit({
  ...common,
  windowMs: 10 * 60 * 1000,
  limit: 20,
});
