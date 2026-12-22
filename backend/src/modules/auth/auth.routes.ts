import { Router } from "express";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { env, googleEnabled } from "../../config/env";
import { ApiError } from "../../lib/errors";
import { logger } from "../../lib/logger";
import {
  clearSessionCookie,
  setSessionCookie,
  signSession,
} from "../../lib/tokens";
import { loadSession, requireAuth } from "../../middleware/auth";
import { loginLimiter, oauthLimiter, signupLimiter } from "../../middleware/rateLimit";
import type { RequestMeta } from "./auth.service";
import {
  login,
  loginWithGoogle,
  markSignedOut,
  register,
} from "./auth.service";
import { googleStartSchema, loginSchema, signupSchema } from "./auth.schema";
import { validate } from "../../middleware/validate";

export const authRouter = Router();

function metaOf(req: {
  ip?: string | undefined;
  get: (name: string) => string | undefined;
}): RequestMeta {
  return { ip: req.ip, userAgent: req.get("user-agent") };
}

/** Only same-site absolute paths are acceptable redirect targets. */
function safeNext(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.includes("://") || value.includes("\\")) return fallback;
  return value;
}

function loginPathFor(next: string): string {
  return next.startsWith("/admin") ? "/admin/login" : "/login";
}

authRouter.use(loadSession);

/** Which sign-in methods the UI should offer. Keeps the Google button honest. */
authRouter.get("/providers", (_req, res) => {
  res.json({ google: googleEnabled });
});

authRouter.post("/login", loginLimiter, validate(loginSchema), async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  const { user, tokenVersion } = await login({ email, password }, metaOf(req));

  setSessionCookie(res, signSession({ sub: user.id, role: user.role, ver: tokenVersion }));
  res.json({ user });
});

authRouter.post("/signup", signupLimiter, validate(signupSchema), async (req, res) => {
  const body = req.body as { name: string; email: string; password: string; phone?: string };
  const { user, tokenVersion } = await register(body, metaOf(req));

  setSessionCookie(res, signSession({ sub: user.id, role: user.role, ver: tokenVersion }));
  res.status(201).json({ user });
});

authRouter.post("/logout", requireAuth, async (req, res) => {
  if (req.user) await markSignedOut(req.user.sub, metaOf(req));
  clearSessionCookie(res);
  res.status(204).end();
});

authRouter.get("/me", requireAuth, (req, res) => {
  // `loadSession` already verified the token against the database and loaded
  // the public fields, so this costs nothing extra.
  res.json({ user: req.account });
});

/**
 * The storefront navbar asks who is signed in on every page, including for
 * visitors who are not signed in at all. Answering those with a 401 would drop
 * a failed request into the console of every anonymous page view, so this
 * variant answers 200 with a null user. `/me` keeps its strict contract for
 * callers that genuinely need a session.
 */
authRouter.get("/session", (req, res) => {
  res.json({ user: req.account ?? null });
});

// ── Google ───────────────────────────────────────────────────────────────────
//
// A full-page redirect flow rather than a client-side popup: the button can be
// styled however we like, no Google script is loaded on the storefront, and the
// session cookie is set by a top-level navigation — which is the most
// compatible way to set a cookie.

type GoogleState = { purpose: "google-oauth"; next: string };

authRouter.get("/google/start", oauthLimiter, (req, res) => {
  if (!googleEnabled) {
    throw new ApiError(
      503,
      "GOOGLE_DISABLED",
      "Google sign-in is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.",
    );
  }

  const parsed = googleStartSchema.safeParse(req.query);
  const next = safeNext(parsed.success ? parsed.data.next : undefined, "/");

  const state = jwt.sign(
    { purpose: "google-oauth", next } satisfies GoogleState,
    env.JWT_SECRET,
    { expiresIn: "10m" },
  );

  const client = new OAuth2Client({
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUri: env.GOOGLE_REDIRECT_URI,
  });

  const url = client.generateAuthUrl({
    // `email profile` gives us the name and picture; `openid` is required for an id_token.
    scope: ["openid", "email", "profile"],
    state,
    prompt: "select_account",
    access_type: "online",
  });

  res.redirect(url);
});

authRouter.get("/google/callback", oauthLimiter, async (req, res) => {
  const code = typeof req.query.code === "string" ? req.query.code : undefined;
  const state = typeof req.query.state === "string" ? req.query.state : undefined;

  let next = "/";
  let failurePath = "/login";

  try {
    if (!googleEnabled) {
      throw new ApiError(503, "GOOGLE_DISABLED", "Google sign-in is not configured.");
    }

    if (!state) throw ApiError.badRequest("OAUTH_STATE_MISSING", "Sign-in state was missing.");

    // The signed state is the CSRF token for the round-trip; it also carries
    // where the user was headed, so no server-side session store is needed.
    const decoded = jwt.verify(state, env.JWT_SECRET) as GoogleState;
    if (decoded.purpose !== "google-oauth") {
      throw ApiError.badRequest("OAUTH_STATE_INVALID", "Sign-in state was invalid.");
    }

    next = safeNext(decoded.next, "/");
    failurePath = loginPathFor(next);

    if (!code) {
      throw ApiError.badRequest("OAUTH_CODE_MISSING", "Google did not return an authorisation code.");
    }

    const client = new OAuth2Client({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      redirectUri: env.GOOGLE_REDIRECT_URI,
    });

    const { tokens } = await client.getToken(code);

    if (!tokens.id_token) {
      throw ApiError.unauthorized("Google did not return an identity token.");
    }

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload?.sub || !payload.email) {
      throw ApiError.unauthorized("Google did not return an email address.");
    }

    const { user, tokenVersion } = await loginWithGoogle(
      {
        sub: payload.sub,
        email: payload.email,
        name: payload.name ?? payload.email.split("@")[0] ?? "Hunterz customer",
        picture: payload.picture ?? undefined,
        emailVerified: Boolean(payload.email_verified),
      },
      metaOf(req),
    );

    setSessionCookie(res, signSession({ sub: user.id, role: user.role, ver: tokenVersion }));
    res.redirect(`${env.FRONTEND_URL}${next}`);
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "Google sign-in failed. Please try again.";

    if (!(error instanceof ApiError)) {
      logger.error("google oauth failed", {
        error: error instanceof Error ? error.message : String(error),
      });
    }

    res.redirect(
      `${env.FRONTEND_URL}${failurePath}?error=${encodeURIComponent("google_failed")}&message=${encodeURIComponent(message)}`,
    );
  }
});
