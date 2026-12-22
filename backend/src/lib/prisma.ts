import { PrismaClient } from "@prisma/client";
import { isProd } from "../config/env";

/**
 * A single client for the process. In development the instance is cached on
 * `globalThis` so `tsx watch` reloads do not open a new pool on every save —
 * Supabase's pooler will start refusing connections if we leak them.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: isProd ? ["error"] : ["warn", "error"],
  });

if (!isProd) globalForPrisma.prisma = prisma;
