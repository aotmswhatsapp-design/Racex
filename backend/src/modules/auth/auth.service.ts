import type { Role, User } from "@prisma/client";
import { ApiError } from "../../lib/errors";
import { hashPassword, verifyPassword } from "../../lib/password";
import { prisma } from "../../lib/prisma";
import { audit, type AuditMeta } from "../../lib/audit";
import type { SignupInput } from "./auth.schema";

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  phone: string | null;
  role: Role;
  createdAt: string;
  lastLoginAt: string | null;
};

/** The only shape a user is ever allowed to leave this module in. */
type PublicUserInput = Pick<
  User,
  "id" | "email" | "name" | "avatarUrl" | "phone" | "role" | "createdAt" | "lastLoginAt"
>;

export function toPublicUser(user: PublicUserInput): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
  };
}

export type RequestMeta = AuditMeta;

/**
 * A pre-computed bcrypt hash used to keep the "no such user" path as slow as
 * the "wrong password" path. Without it, response timing tells an attacker
 * which emails have accounts.
 */
const DUMMY_HASH = "$2a$12$C6UzMDM.H6dfI/f/IKcEe.7pCkQ0Y5rIS1CJt8J6u1vVnQZQ9uFZG";

export async function login(
  input: { email: string; password: string },
  meta: RequestMeta,
): Promise<{ user: PublicUser; tokenVersion: number }> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  if (!user) {
    await verifyPassword(input.password, DUMMY_HASH);
    await audit("auth.login.failed", meta, { detail: { email: input.email, reason: "unknown" } });
    throw ApiError.unauthorized("Email or password is incorrect.");
  }

  if (!user.isActive) {
    await audit("auth.login.blocked", meta, { userId: user.id });
    throw ApiError.forbidden("This account has been deactivated. Contact the store owner.");
  }

  const valid = await verifyPassword(input.password, user.passwordHash);

  if (!valid) {
    await audit("auth.login.failed", meta, { userId: user.id, detail: { reason: "password" } });
    throw ApiError.unauthorized("Email or password is incorrect.");
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await audit("auth.login.succeeded", meta, { userId: user.id });

  return { user: toPublicUser(updated), tokenVersion: updated.tokenVersion };
}

/**
 * Public registration always creates a CUSTOMER. Role is never read from the
 * request body — that is the difference between a signup form and a privilege
 * escalation.
 */
export async function register(
  input: SignupInput,
  meta: RequestMeta,
): Promise<{ user: PublicUser; tokenVersion: number }> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });

  if (existing) {
    throw ApiError.conflict(
      "EMAIL_TAKEN",
      "An account with this email already exists. Try signing in instead.",
    );
  }

  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      phone: input.phone ?? null,
      passwordHash: await hashPassword(input.password),
      role: "CUSTOMER",
      lastLoginAt: new Date(),
    },
  });

  await audit("auth.signup", meta, { userId: user.id, detail: { provider: "credentials" } });

  return { user: toPublicUser(user), tokenVersion: user.tokenVersion };
}

export type GoogleProfile = {
  sub: string;
  email: string;
  name: string;
  picture?: string | undefined;
  emailVerified: boolean;
};

/**
 * Links a Google identity to a user, reusing an existing account with the same
 * email so an admin who signed up with a password keeps their role when they
 * later use Google.
 */
export async function loginWithGoogle(
  profile: GoogleProfile,
  meta: RequestMeta,
): Promise<{ user: PublicUser; tokenVersion: number }> {
  const email = profile.email.trim().toLowerCase();

  if (!profile.emailVerified) {
    throw ApiError.unauthorized("Google did not confirm this email address.");
  }

  const linked = await prisma.oAuthAccount.findUnique({
    where: { provider_providerAccountId: { provider: "GOOGLE", providerAccountId: profile.sub } },
    include: { user: true },
  });

  if (linked) {
    if (!linked.user.isActive) {
      await audit("auth.login.blocked", meta, { userId: linked.user.id });
      throw ApiError.forbidden("This account has been deactivated. Contact the store owner.");
    }

    const refreshed = await prisma.user.update({
      where: { id: linked.user.id },
      data: {
        lastLoginAt: new Date(),
        name: linked.user.name || profile.name,
        avatarUrl: linked.user.avatarUrl ?? profile.picture ?? null,
      },
    });

    await audit("auth.login.succeeded", meta, {
      userId: refreshed.id,
      detail: { provider: "google" },
    });

    return { user: toPublicUser(refreshed), tokenVersion: refreshed.tokenVersion };
  }

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing && !existing.isActive) {
    throw ApiError.forbidden("This account has been deactivated. Contact the store owner.");
  }

  const user = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: {
          lastLoginAt: new Date(),
          avatarUrl: existing.avatarUrl ?? profile.picture ?? null,
          emailVerifiedAt: existing.emailVerifiedAt ?? new Date(),
        },
      })
    : await prisma.user.create({
        data: {
          email,
          name: profile.name || email.split("@")[0] || "Hunterz customer",
          avatarUrl: profile.picture ?? null,
          role: "CUSTOMER",
          emailVerifiedAt: new Date(),
          lastLoginAt: new Date(),
        },
      });

  await prisma.oAuthAccount.create({
    data: {
      userId: user.id,
      provider: "GOOGLE",
      providerAccountId: profile.sub,
      email,
    },
  });

  await audit("auth.login.succeeded", meta, {
    userId: user.id,
    detail: { provider: "google", newAccount: !existing },
  });

  return { user: toPublicUser(user), tokenVersion: user.tokenVersion };
}

export async function markSignedOut(userId: string, meta: RequestMeta): Promise<void> {
  await audit("auth.logout", meta, { userId });
}
