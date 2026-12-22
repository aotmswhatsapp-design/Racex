import bcrypt from "bcryptjs";

/**
 * bcrypt at cost 12 is the documented policy. The hash is never logged,
 * never returned by any endpoint, and `passwordHash` is excluded from every
 * serializer in the auth module.
 */
const ROUNDS = 12;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS);
}

export function verifyPassword(plain: string, hash: string | null): Promise<boolean> {
  if (!hash) return Promise.resolve(false);
  return bcrypt.compare(plain, hash);
}
