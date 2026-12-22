import { Router } from "express";
import type { OrderStatus } from "@prisma/client";
import { metaOf } from "../../lib/request";
import { adminOnly } from "../../middleware/auth";
import { validate, validatedQuery } from "../../middleware/validate";
import {
  manualOrderSchema,
  orderIdParamsSchema,
  orderListQuerySchema,
  updateOrderSchema,
  type ManualOrderInput,
  type OrderSort,
  type UpdateOrderInput,
} from "./orders.schema";
import {
  createManualOrder,
  getOrderById,
  listOrders,
  updateOrderDetails,
} from "./orders.service";

/** Staff-facing booking queue: what the storefront cart and the counter produced. */
export const adminOrdersRouter = Router();

adminOrdersRouter.get(
  "/",
  adminOnly,
  validate(orderListQuerySchema, "query"),
  async (req, res) => {
    const query = validatedQuery<{
      status?: OrderStatus;
      q?: string;
      from?: string;
      to?: string;
      sort: OrderSort;
      page: number;
      perPage: number;
    }>(req);

    const result = await listOrders(query);

    res.json({
      ...result,
      pages: Math.max(1, Math.ceil(result.total / result.perPage)),
    });
  },
);

/** A walk-in booking written at the counter. */
adminOrdersRouter.post("/", adminOnly, validate(manualOrderSchema), async (req, res) => {
  const input = req.body as ManualOrderInput;
  const staffId = req.user?.sub;

  if (!staffId) throw new Error("adminOnly ran without a session");

  const order = await createManualOrder(input, staffId, metaOf(req));

  res.status(201).json({ order });
});

adminOrdersRouter.get(
  "/:id",
  adminOnly,
  validate(orderIdParamsSchema, "params"),
  async (req, res) => {
    const { id } = req.params as { id: string };

    res.json({ order: await getOrderById(id) });
  },
);

adminOrdersRouter.patch(
  "/:id",
  adminOnly,
  validate(orderIdParamsSchema, "params"),
  validate(updateOrderSchema),
  async (req, res) => {
    const { id } = req.params as { id: string };
    const input = req.body as UpdateOrderInput;
    const staffId = req.user?.sub;

    if (!staffId) throw new Error("adminOnly ran without a session");

    const order = await updateOrderDetails(id, input, staffId, metaOf(req));

    res.json({ order });
  },
);
