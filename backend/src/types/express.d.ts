import type { Role } from "@prisma/client";
import type { SessionUser } from "../lib/tokens";
import type { PublicUser } from "../modules/auth/auth.service";

/**
 * Express's own types do not know about the session we attach in `requireAuth`.
 * Declaring it here keeps `req.user` typed everywhere instead of casting at
 * each call site.
 *
 * `req.account` is the same user in its public shape, loaded by `loadSession`
 * in the query that verifies the token — so routes that only need to render
 * the account never touch the database a second time.
 */
declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
      account?: PublicUser;
    }
  }
}

export type { Role };
