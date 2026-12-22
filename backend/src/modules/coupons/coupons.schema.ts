import { z } from "zod";

export const DISCOUNT_TYPES = ["PERCENT", "FLAT"] as const;

/** Codes are typed by hand, so they are stored and compared upper-case. */
const code = z
  .string()
  .trim()
  .toUpperCase()
  .min(3, "Use at least 3 characters.")
  .max(24, "Keep the code under 24 characters.")
  .regex(/^[A-Z0-9_-]+$/, "Letters, numbers, - and _ only.");

const description = z.string().trim().max(160, "Keep it under 160 characters.");

const couponFields = {
  code,
  description,
  type: z.enum(DISCOUNT_TYPES),
  /** Whole percent, only read when `type` is PERCENT. */
  percentOff: z.number().int().min(1, "At least 1%.").max(90, "Ninety percent is the maximum."),
  /** Paise, only read when `type` is FLAT. */
  amountOff: z.number().int().min(100, "At least ₹1.").max(10_000_000, "That discount is too large."),
  /** Paise. The order's subtotal + fitting must reach this before the coupon applies. */
  minSubtotal: z.number().int().min(0).max(100_000_000),
  maxRedemptions: z.number().int().min(1, "At least one use.").max(100_000),
  startsAt: z.coerce.date(),
  expiresAt: z.coerce.date(),
  active: z.boolean(),
};

export const couponInputSchema = z
  .object({
    code: couponFields.code,
    description: couponFields.description.optional(),
    type: couponFields.type,
    percentOff: couponFields.percentOff.optional(),
    amountOff: couponFields.amountOff.optional(),
    minSubtotal: couponFields.minSubtotal.default(0),
    maxRedemptions: couponFields.maxRedemptions.optional(),
    startsAt: couponFields.startsAt.optional(),
    expiresAt: couponFields.expiresAt.optional(),
    active: couponFields.active.default(true),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.type === "PERCENT" && value.percentOff === undefined) {
      ctx.addIssue({ code: "custom", path: ["percentOff"], message: "Enter the percentage off." });
    }

    if (value.type === "FLAT" && value.amountOff === undefined) {
      ctx.addIssue({ code: "custom", path: ["amountOff"], message: "Enter the amount off." });
    }

    if (value.startsAt && value.expiresAt && value.expiresAt <= value.startsAt) {
      ctx.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "The end date must be after the start date.",
      });
    }
  });

/**
 * A partial edit. Values that can be cleared (description, limits, dates) accept
 * null explicitly so "remove the expiry" is expressible.
 */
export const couponUpdateSchema = z
  .object({
    code: couponFields.code.optional(),
    description: couponFields.description.nullable().optional(),
    type: couponFields.type.optional(),
    percentOff: couponFields.percentOff.nullable().optional(),
    amountOff: couponFields.amountOff.nullable().optional(),
    minSubtotal: couponFields.minSubtotal.optional(),
    maxRedemptions: couponFields.maxRedemptions.nullable().optional(),
    startsAt: couponFields.startsAt.nullable().optional(),
    expiresAt: couponFields.expiresAt.nullable().optional(),
    active: couponFields.active.optional(),
  })
  .strict();

export const couponIdParamsSchema = z.object({
  id: z.string().uuid("Unknown coupon."),
});

/** The cart asks "what would this code take off?" before anyone books. */
export const couponValidateSchema = z
  .object({
    code: z.string().trim().min(1, "Enter a coupon code.").max(24),
    /** Subtotal + fitting, in paise, exactly as the server will compute it. */
    base: z.number().int().min(0).max(1_000_000_000),
  })
  .strict();

export const couponListQuerySchema = z.object({
  take: z.coerce.number().int().min(1).max(200).default(100),
});

export type CouponInput = z.infer<typeof couponInputSchema>;
export type CouponUpdateInput = z.infer<typeof couponUpdateSchema>;
