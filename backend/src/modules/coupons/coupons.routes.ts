import { Router } from "express";
import { couponLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { couponValidateSchema } from "./coupons.schema";
import { priceCoupon } from "./coupons.service";

/**
 * Coupon preview for the cart. Prices are recomputed server-side when the
 * booking is written, so this endpoint only answers "what would it take off?".
 */
export const couponsRouter = Router();

couponsRouter.post("/validate", couponLimiter, validate(couponValidateSchema), async (req, res) => {
  const { code, base } = req.body as { code: string; base: number };
  const applied = await priceCoupon(code, base);

  res.json({
    coupon: {
      code: applied.code,
      description: applied.description,
      discount: applied.discount,
    },
  });
});
