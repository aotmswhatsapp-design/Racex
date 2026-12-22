import type { Coupon } from "@prisma/client";
import { audit, type AuditMeta } from "../../lib/audit";
import { ApiError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import type { CouponInput, CouponUpdateInput } from "./coupons.schema";

export type CouponDto = {
  id: string;
  code: string;
  description: string | null;
  type: Coupon["type"];
  percentOff: number | null;
  amountOff: number | null;
  minSubtotal: number;
  maxRedemptions: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  active: boolean;
  createdAt: string;
};

export type AppliedCoupon = {
  id: string;
  code: string;
  description: string | null;
  /** Paise taken off the order. */
  discount: number;
};

export function toCouponDto(row: Coupon): CouponDto {
  return {
    id: row.id,
    code: row.code,
    description: row.description,
    type: row.type,
    percentOff: row.percentOff,
    amountOff: row.amountOff,
    minSubtotal: row.minSubtotal,
    maxRedemptions: row.maxRedemptions,
    usedCount: row.usedCount,
    startsAt: row.startsAt?.toISOString() ?? null,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    active: row.active,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Messages are read by a shopper, so they are in rupees, not paise. */
function rupees(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export async function listCoupons(take: number): Promise<CouponDto[]> {
  const rows = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" }, take });

  return rows.map(toCouponDto);
}

/**
 * Explains why a coupon cannot be used, or returns null when it can.
 *
 * Kept separate from pricing so the cart preview and the booking use exactly the
 * same rules — a coupon that validates in the cart must still validate when the
 * order is written seconds later.
 */
function couponProblem(coupon: Coupon, base: number, now: Date): string | null {
  if (!coupon.active) return "That coupon is no longer active.";
  if (coupon.startsAt && coupon.startsAt > now) return "That coupon is not active yet.";
  if (coupon.expiresAt && coupon.expiresAt < now) return "That coupon has expired.";
  if (coupon.maxRedemptions !== null && coupon.usedCount >= coupon.maxRedemptions) {
    return "That coupon has been fully redeemed.";
  }
  if (base < coupon.minSubtotal) {
    return `Add ${rupees(coupon.minSubtotal - base)} more to use this coupon.`;
  }
  return null;
}

function discountFor(coupon: Coupon, base: number): number {
  const raw =
    coupon.type === "PERCENT"
      ? Math.round((base * (coupon.percentOff ?? 0)) / 100)
      : (coupon.amountOff ?? 0);

  // A flat coupon larger than the order must not turn the total negative.
  return Math.max(0, Math.min(raw, base));
}

/**
 * Prices a code against an order base (subtotal + fitting, in paise).
 *
 * Throws instead of returning null so every caller surfaces the same sentence
 * to the shopper; the cart shows it under the coupon field.
 */
export async function priceCoupon(rawCode: string, base: number): Promise<AppliedCoupon> {
  const code = rawCode.trim().toUpperCase();
  const invalid = (message: string) => ApiError.conflict("COUPON_INVALID", message);

  const coupon = await prisma.coupon.findUnique({ where: { code } });

  if (!coupon) throw invalid("That coupon code is not valid.");

  const problem = couponProblem(coupon, base, new Date());
  if (problem) throw invalid(problem);

  const discount = discountFor(coupon, base);

  if (discount <= 0) throw invalid("That coupon does not reduce this order.");

  return { id: coupon.id, code: coupon.code, description: coupon.description, discount };
}

/** Called inside the order transaction; the count is what caps redemptions. */
export async function redeemCoupon(tx: Pick<typeof prisma, "coupon">, couponId: string): Promise<void> {
  await tx.coupon.update({
    where: { id: couponId },
    data: { usedCount: { increment: 1 } },
  });
}

/** Cancelling a booking frees its coupon use. Never drops below zero. */
export async function releaseCoupon(couponCode: string): Promise<void> {
  await prisma.coupon.updateMany({
    where: { code: couponCode, usedCount: { gt: 0 } },
    data: { usedCount: { decrement: 1 } },
  });
}

export async function createCoupon(input: CouponInput, staffId: string, meta: AuditMeta): Promise<CouponDto> {
  const clash = await prisma.coupon.findUnique({ where: { code: input.code } });

  if (clash) throw ApiError.conflict("COUPON_EXISTS", `“${input.code}” already exists.`);

  const coupon = await prisma.coupon.create({
    data: {
      code: input.code,
      description: input.description ?? null,
      type: input.type,
      percentOff: input.type === "PERCENT" ? (input.percentOff ?? null) : null,
      amountOff: input.type === "FLAT" ? (input.amountOff ?? null) : null,
      minSubtotal: input.minSubtotal,
      maxRedemptions: input.maxRedemptions ?? null,
      startsAt: input.startsAt ?? null,
      expiresAt: input.expiresAt ?? null,
      active: input.active,
    },
  });

  await audit("coupon.created", meta, {
    userId: staffId,
    detail: { couponId: coupon.id, code: coupon.code, type: coupon.type },
  });

  return toCouponDto(coupon);
}

/**
 * Merges the edit onto the stored row before validating, so switching a coupon
 * from FLAT to PERCENT is checked against the value that will actually be used.
 */
export async function updateCoupon(
  id: string,
  input: CouponUpdateInput,
  staffId: string,
  meta: AuditMeta,
): Promise<CouponDto> {
  const existing = await prisma.coupon.findUnique({ where: { id } });

  if (!existing) throw ApiError.notFound("That coupon no longer exists.");

  const nextType = input.type ?? existing.type;
  const nextPercent = input.percentOff !== undefined ? input.percentOff : existing.percentOff;
  const nextAmount = input.amountOff !== undefined ? input.amountOff : existing.amountOff;

  if (nextType === "PERCENT" && !nextPercent) {
    throw ApiError.badRequest("VALIDATION_FAILED", "Enter the percentage off.", [
      { field: "percentOff", message: "Enter the percentage off." },
    ]);
  }

  if (nextType === "FLAT" && !nextAmount) {
    throw ApiError.badRequest("VALIDATION_FAILED", "Enter the amount off.", [
      { field: "amountOff", message: "Enter the amount off." },
    ]);
  }

  if (input.code && input.code !== existing.code) {
    const clash = await prisma.coupon.findUnique({ where: { code: input.code } });
    if (clash) throw ApiError.conflict("COUPON_EXISTS", `“${input.code}” already exists.`);
  }

  const coupon = await prisma.coupon.update({
    where: { id },
    data: {
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.percentOff !== undefined ? { percentOff: input.percentOff } : {}),
      ...(input.amountOff !== undefined ? { amountOff: input.amountOff } : {}),
      ...(input.minSubtotal !== undefined ? { minSubtotal: input.minSubtotal } : {}),
      ...(input.maxRedemptions !== undefined ? { maxRedemptions: input.maxRedemptions } : {}),
      ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
      ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
    },
  });

  await audit("coupon.updated", meta, {
    userId: staffId,
    detail: { couponId: id, code: coupon.code, active: coupon.active },
  });

  return toCouponDto(coupon);
}

export async function deleteCoupon(id: string, staffId: string, meta: AuditMeta): Promise<void> {
  const existing = await prisma.coupon.findUnique({ where: { id } });

  if (!existing) throw ApiError.notFound("That coupon no longer exists.");

  // Orders keep the code as a string snapshot, so removing the coupon row does
  // not rewrite what a customer already paid.
  await prisma.coupon.delete({ where: { id } });

  await audit("coupon.deleted", meta, {
    userId: staffId,
    detail: { couponId: id, code: existing.code, usedCount: existing.usedCount },
  });
}
