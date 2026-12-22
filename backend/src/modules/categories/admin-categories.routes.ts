import { Router } from "express";
import { metaOf } from "../../lib/request";
import { adminOnly } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import {
  categoryIdParamsSchema,
  categoryInputSchema,
  categoryUpdateSchema,
  type CategoryInput,
  type CategoryUpdateInput,
} from "./categories.schema";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "./categories.service";

/** Category management: the list every product dropdown is built from. */
export const adminCategoriesRouter = Router();

adminCategoriesRouter.get("/", adminOnly, async (_req, res) => {
  res.json({ categories: await listCategories() });
});

adminCategoriesRouter.post("/", adminOnly, validate(categoryInputSchema), async (req, res) => {
  const staffId = req.user?.sub;

  if (!staffId) throw new Error("adminOnly ran without a session");

  const category = await createCategory(req.body as CategoryInput);

  res.status(201).json({ category });
});

adminCategoriesRouter.patch(
  "/:id",
  adminOnly,
  validate(categoryIdParamsSchema, "params"),
  validate(categoryUpdateSchema),
  async (req, res) => {
    const { id } = req.params as { id: string };
    const staffId = req.user?.sub;

    if (!staffId) throw new Error("adminOnly ran without a session");

    const category = await updateCategory(id, req.body as CategoryUpdateInput, staffId, metaOf(req));

    res.json({ category });
  },
);

adminCategoriesRouter.delete(
  "/:id",
  adminOnly,
  validate(categoryIdParamsSchema, "params"),
  async (req, res) => {
    const { id } = req.params as { id: string };
    const staffId = req.user?.sub;

    if (!staffId) throw new Error("adminOnly ran without a session");

    await deleteCategory(id, staffId, metaOf(req));

    res.status(204).end();
  },
);
