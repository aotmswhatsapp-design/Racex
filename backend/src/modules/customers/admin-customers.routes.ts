import { Router } from "express";
import { adminOnly } from "../../middleware/auth";
import { validate, validatedQuery } from "../../middleware/validate";
import { customerIdParamsSchema, customerListQuerySchema } from "./customers.schema";
import { getCustomer, listCustomers } from "./customers.service";

/** Read-only customer profiles built from accounts, bookings and enquiries. */
export const adminCustomersRouter = Router();

adminCustomersRouter.get(
  "/",
  adminOnly,
  validate(customerListQuerySchema, "query"),
  async (req, res) => {
    const query = validatedQuery<{ q?: string; page: number; perPage: number }>(req);
    const result = await listCustomers(query);

    res.json({
      ...result,
      pages: Math.max(1, Math.ceil(result.total / result.perPage)),
    });
  },
);

adminCustomersRouter.get(
  "/:id",
  adminOnly,
  validate(customerIdParamsSchema, "params"),
  async (req, res) => {
    const { id } = req.params as { id: string };

    res.json(await getCustomer(id));
  },
);
