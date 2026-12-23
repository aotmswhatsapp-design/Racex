import { Router } from "express";
import { prisma } from "./lib/prisma";
import { logger } from "./lib/logger";
import { adminSummaryRouter } from "./modules/admin/summary.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { adminCategoriesRouter } from "./modules/categories/admin-categories.routes";
import { categoriesRouter } from "./modules/categories/categories.routes";
import { adminCouponsRouter } from "./modules/coupons/admin-coupons.routes";
import { couponsRouter } from "./modules/coupons/coupons.routes";
import { adminCustomersRouter } from "./modules/customers/admin-customers.routes";
import { adminEnquiriesRouter } from "./modules/enquiries/admin-enquiries.routes";
import { enquiriesRouter } from "./modules/enquiries/enquiries.routes";
import { adminOrdersRouter } from "./modules/orders/admin-orders.routes";
import { ordersRouter } from "./modules/orders/orders.routes";
import { adminProductsRouter } from "./modules/products/admin-products.routes";
import { productsRouter } from "./modules/products/public-products.routes";
import { adminSettingsRouter } from "./modules/settings/admin-settings.routes";
import { settingsRouter } from "./modules/settings/settings.routes";
import { uploadsRouter } from "./modules/uploads/uploads.routes";

export const routes = Router();

/**
 * Liveness + readiness in one. The admin login screen calls this to tell the
 * operator whether the API is up or the database is unreachable, which is the
 * single most common cause of "sign in does nothing" in local setup.
 */
routes.get("/health", async (_req, res) => {
  let database: "up" | "down" = "up";

  try {
    await prisma.$runCommandRaw({ ping: 1 });
  } catch (error) {
    database = "down";
    logger.warn("health check: database unreachable", {
      error: error instanceof Error ? error.message : String(error),
    });
  }

  res.status(database === "up" ? 200 : 503).json({
    ok: database === "up",
    service: "hunterz-api",
    database,
    uptimeSeconds: Math.round(process.uptime()),
    time: new Date().toISOString(),
  });
});

routes.use("/auth", authRouter);

// Public: the landing-page enquiry form.
routes.use("/enquiries", enquiriesRouter);

// Public: the shop and its checkout. Prices are always read server-side.
routes.use("/products", productsRouter);
routes.use("/orders", ordersRouter);
routes.use("/categories", categoriesRouter);
routes.use("/coupons", couponsRouter);
routes.use("/settings", settingsRouter);

routes.use("/admin", adminSummaryRouter);
routes.use("/admin/enquiries", adminEnquiriesRouter);
routes.use("/admin/orders", adminOrdersRouter);
routes.use("/admin/products", adminProductsRouter);
routes.use("/admin/categories", adminCategoriesRouter);
routes.use("/admin/coupons", adminCouponsRouter);
routes.use("/admin/customers", adminCustomersRouter);
routes.use("/admin/settings", adminSettingsRouter);
routes.use("/admin/uploads", uploadsRouter);

// Phase 4: /payments/webhook
