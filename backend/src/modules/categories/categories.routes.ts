import { Router } from "express";
import { listCategories } from "./categories.service";

/**
 * Public category list: feeds the storefront filter bar and the admin product
 * form. Names and slugs are not sensitive.
 */
export const categoriesRouter = Router();

categoriesRouter.get("/", async (_req, res) => {
  res.json({ categories: await listCategories() });
});
