import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { allowedOrigins, env, isProd } from "./config/env";
import { loadSession } from "./middleware/auth";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { originGuard } from "./middleware/originGuard";
import { requestLogger } from "./middleware/requestLogger";
import { routes } from "./routes";

/**
 * Middleware order is load-bearing:
 *   1. helmet / cors / cookies  — transport concerns
 *   2. request id + logging     — so even a 400 is traceable
 *   3. origin guard             — reject foreign state changes before any work
 *   4. body parsing             — JSON only; the Razorpay webhook gets raw body
 *                                 inside its own router (Phase 4) and must be
 *                                 mounted before this line when it lands
 *   5. session                  — populates req.user from the cookie
 *   6. routes
 *   7. 404, then the error handler (must be last, must take 4 args)
 */
export function createApp() {
  const app = express();

  // Required for correct client IPs (and therefore correct rate limiting)
  // behind Render / Vercel / Cloudflare.
  if (env.TRUST_PROXY || isProd) app.set("trust proxy", 1);

  app.disable("x-powered-by");

  app.use(
    helmet({
      // The API serves JSON and images, never HTML, so the default CSP would
      // only get in the way of the Supabase-hosted media redirects.
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.trim().replace(/\/+$/, "");
        callback(null, allowedOrigins.includes(normalized));
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      optionsSuccessStatus: 204,
    }),
  );

  app.use(cookieParser());
  app.use(requestLogger);
  app.use(originGuard);

  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: false, limit: "100kb" }));

  app.use(loadSession);

  app.use("/api/v1", routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
