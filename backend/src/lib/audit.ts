import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { logger } from "./logger";

export type AuditMeta = { ip?: string | undefined; userAgent?: string | undefined };

/**
 * Append to the security trail. Shared by every module so the shape of an
 * audit row — and the rule that a failed write must never break the request
 * it describes — exists in exactly one place.
 */
export async function audit(
  action: string,
  meta: AuditMeta,
  options: { userId?: string | null; detail?: Record<string, unknown> } = {},
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        userId: options.userId ?? null,
        ip: meta.ip ?? null,
        userAgent: meta.userAgent ?? null,
        meta: (options.detail ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  } catch (error) {
    // Auditing must never break the request it is describing.
    logger.warn("audit write failed", { action, error: String(error) });
  }
}
