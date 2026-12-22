import { Router } from "express";
import { getStorefrontSettings } from "./settings.service";

/**
 * The only setting the public needs: the GST rate the cart should show. Store
 * details stay in the admin response.
 */
export const settingsRouter = Router();

settingsRouter.get("/storefront", async (_req, res) => {
  res.json(await getStorefrontSettings());
});
