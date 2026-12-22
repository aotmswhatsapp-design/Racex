import { Router } from "express";
import type { ProductStatus } from "@prisma/client";
import { metaOf } from "../../lib/request";
import { adminOnly } from "../../middleware/auth";
import { validate, validatedQuery } from "../../middleware/validate";
import {
  productBulkActionSchema,
  productBulkDeleteSchema,
  productIdParamsSchema,
  productInputSchema,
  productListQuerySchema,
  productUpdateSchema,
  type ProductBulkAction,
  type ProductInput,
  type ProductSort,
  type ProductStockFilter,
  type ProductUpdateInput,
} from "./products.schema";
import {
  bulkUpdateProducts,
  createProduct,
  deleteProduct,
  deleteProducts,
  listProducts,
  updateProduct,
} from "./products.service";

/**
 * Product management. Everything here is staff-only and writes to the audit
 * log: this is the screen that changes what customers can buy.
 */
export const adminProductsRouter = Router();

adminProductsRouter.get(
  "/",
  adminOnly,
  validate(productListQuerySchema, "query"),
  async (req, res) => {
    const query = validatedQuery<{
      status?: ProductStatus;
      category?: string;
      featured?: "true";
      q?: string;
      stock: ProductStockFilter;
      sort: ProductSort;
      page: number;
      perPage: number;
    }>(req);

    const result = await listProducts({
      status: query.status,
      category: query.category,
      featured: query.featured === "true",
      q: query.q,
      stock: query.stock,
      sort: query.sort,
      page: query.page,
      perPage: query.perPage,
    });

    res.json({
      ...result,
      pages: Math.max(1, Math.ceil(result.total / result.perPage)),
    });
  },
);

adminProductsRouter.post("/", adminOnly, validate(productInputSchema), async (req, res) => {
  const input = req.body as ProductInput;
  const staffId = req.user?.sub;

  if (!staffId) throw new Error("adminOnly ran without a session");

  const product = await createProduct(input, staffId, metaOf(req));

  res.status(201).json({ product });
});

adminProductsRouter.patch(
  "/:id",
  adminOnly,
  validate(productIdParamsSchema, "params"),
  validate(productUpdateSchema),
  async (req, res) => {
    const { id } = req.params as { id: string };
    const input = req.body as ProductUpdateInput;
    const staffId = req.user?.sub;

    if (!staffId) throw new Error("adminOnly ran without a session");

    const product = await updateProduct(id, input, staffId, metaOf(req));

    res.json({ product });
  },
);

adminProductsRouter.delete(
  "/:id",
  adminOnly,
  validate(productIdParamsSchema, "params"),
  async (req, res) => {
    const { id } = req.params as { id: string };
    const staffId = req.user?.sub;

    if (!staffId) throw new Error("adminOnly ran without a session");

    await deleteProduct(id, staffId, metaOf(req));

    res.status(204).end();
  },
);

/** Bulk publish / unpublish / archive / feature / delete from the table. */
adminProductsRouter.post(
  "/bulk",
  adminOnly,
  validate(productBulkActionSchema),
  async (req, res) => {
    const staffId = req.user?.sub;

    if (!staffId) throw new Error("adminOnly ran without a session");

    const { ids, action } = req.body as { ids: string[]; action: ProductBulkAction };
    const result = await bulkUpdateProducts(ids, action, staffId, metaOf(req));

    res.json(result);
  },
);

/**
 * Bulk delete from the products table. Declared after `/:id` so a stray id can
 * never be read as this path, and ids are validated as uuids before anything is
 * removed.
 */
adminProductsRouter.post(
  "/bulk-delete",
  adminOnly,
  validate(productBulkDeleteSchema),
  async (req, res) => {
    const staffId = req.user?.sub;

    if (!staffId) throw new Error("adminOnly ran without a session");

    const { ids } = req.body as { ids: string[] };
    const result = await deleteProducts(ids, staffId, metaOf(req));

    res.json(result);
  },
);
