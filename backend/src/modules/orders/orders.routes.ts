import { Router } from "express";
import { metaOf } from "../../lib/request";
import { requireAuth } from "../../middleware/auth";
import { orderLimiter, orderLookupLimiter } from "../../middleware/rateLimit";
import { validate, validatedQuery } from "../../middleware/validate";
import {
  orderCodeParamsSchema,
  orderListQuerySchema,
  placeOrderSchema,
  type PlaceOrderInput,
} from "./orders.schema";
import { getOrderByCode, listOrdersForCustomer, placeOrder } from "./orders.service";

/**
 * Checkout belongs to a signed-in shopper: an account is what makes a booking
 * findable later under "My orders", and what the shop calls back on. Browsing,
 * the cart itself and the confirmation link stay open.
 */
export const ordersRouter = Router();

ordersRouter.post("/", orderLimiter, requireAuth, validate(placeOrderSchema), async (req, res) => {
  const input = req.body as PlaceOrderInput;
  const customerId = req.user?.sub;

  if (!customerId) throw new Error("requireAuth ran without a session");

  const order = await placeOrder(input, metaOf(req), customerId);

  res.status(201).json({ order });
});

/**
 * The shopper's own bookings, newest first. Declared before `/:code` so a bare
 * `/orders` is a list and not a booking lookup with an empty code.
 */
ordersRouter.get(
  "/",
  requireAuth,
  validate(orderListQuerySchema, "query"),
  async (req, res) => {
    const { take } = validatedQuery<{ take: number }>(req);
    const customerId = req.user?.sub;

    if (!customerId) throw new Error("requireAuth ran without a session");

    res.json({ orders: await listOrdersForCustomer(customerId, take) });
  },
);

/**
 * The reference is the only thing a customer needs to see their booking, so it
 * doubles as the confirmation URL: `/booking/HZ-7K3M9`.
 */
ordersRouter.get(
  "/:code",
  orderLookupLimiter,
  validate(orderCodeParamsSchema, "params"),
  async (req, res) => {
    const { code } = req.params as { code: string };
    const order = await getOrderByCode(code);

    res.json({ order });
  },
);
