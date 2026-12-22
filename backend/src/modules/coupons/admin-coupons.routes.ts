import { Router } from "express";
import { metaOf } from "../../lib/request";
import { adminOnly } from "../../middleware/auth";
import { validate, validatedQuery } from "../../middleware/validate";
import {
  couponIdParamsSchema,
  couponInputSchema,
  couponListQuerySchema,
  couponUpdateSchema,
  type CouponInput,
  type CouponUpdateInput,
} from "./coupons.schema";
import { createCoupon, deleteCoupon, listCoupons, updateCoupon } from "./coupons.service";

/** Discount-code management for the shop. */
export const adminCouponsRouter = Router();

adminCouponsRouter.get(
  "/",
  adminOnly,
  validate(couponListQuerySchema, "query"),
  async (req, res) => {
    const { take } = validatedQuery<{ take: number }>(req);

    res.json({ coupons: await listCoupons(take) });
  },
);

adminCouponsRouter.post("/", adminOnly, validate(couponInputSchema), async (req, res) => {
  const staffId = req.user?.sub;

  if (!staffId) throw new Error("adminOnly ran without a session");

  const coupon = await createCoupon(req.body as CouponInput, staffId, metaOf(req));

  res.status(201).json({ coupon });
});

adminCouponsRouter.patch(
  "/:id",
  adminOnly,
  validate(couponIdParamsSchema, "params"),
  validate(couponUpdateSchema),
  async (req, res) => {
    const { id } = req.params as { id: string };
    const staffId = req.user?.sub;

    if (!staffId) throw new Error("adminOnly ran without a session");

    const coupon = await updateCoupon(id, req.body as CouponUpdateInput, staffId, metaOf(req));

    res.json({ coupon });
  },
);

adminCouponsRouter.delete(
  "/:id",
  adminOnly,
  validate(couponIdParamsSchema, "params"),
  async (req, res) => {
    const { id } = req.params as { id: string };
    const staffId = req.user?.sub;

    if (!staffId) throw new Error("adminOnly ran without a session");

    await deleteCoupon(id, staffId, metaOf(req));

    res.status(204).end();
  },
);
