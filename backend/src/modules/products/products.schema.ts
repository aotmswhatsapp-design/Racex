import { z } from "zod";
import { env } from "../../config/env";

/**
 * Images must be objects we stored ourselves. Accepting any URL would let an
 * admin paste a foreign host (a tracking pixel, or a link that dies when the
 * other site changes it) into a product card.
 */
const storagePrefix = env.SUPABASE_URL
  ? `${env.SUPABASE_URL.replace(/\/+$/, "")}/storage/v1/object/public/`
  : null;

const imageUrl = z
  .string()
  .trim()
  .url("That image URL is not valid.")
  .max(600)
  .refine(
    (value) => Boolean(storagePrefix) && value.startsWith(storagePrefix as string),
    "Upload images through the product form instead of linking them.",
  );

export const PRODUCT_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

/** Shared by create and update: the admin form submits one flat object. */
export const productInputSchema = z
  .object({
    name: z.string().trim().min(2, "Give the product a name.").max(120),
    /** Null clears the field, so the edit dialog can strip a stale line. */
    summary: z.string().trim().max(200, "Keep the summary under 200 characters.").nullable().optional(),
    description: z
      .string()
      .trim()
      .max(4000, "Keep the description under 4000 characters.")
      .nullable()
      .optional(),
    category: z.string().trim().max(60, "Keep the category under 60 characters.").nullable().optional(),
    /** Paise. The form converts rupees before submitting. */
    price: z
      .number()
      .int("Prices are stored in whole paise.")
      .min(0, "Price cannot be negative.")
      .max(100_000_000, "That price is too large."),
    fittingCharge: z.number().int().min(0).max(10_000_000).default(0),
    stock: z.number().int().min(0).max(100_000).default(0),
    /** False for made-to-order services: the shop never runs out of them. */
    trackStock: z.boolean().default(true),
    status: z.enum(PRODUCT_STATUSES).default("DRAFT"),
    /** Chosen by the shop: these products lead the landing-page shop strip. */
    featured: z.boolean().default(false),
    images: z.array(imageUrl).max(8, "Up to 8 photos per product.").default([]),
  })
  .strict();

/**
 * `images` is an ordered list where the first entry is the cover, so reordering
 * photos is just a resubmission of the same field.
 */
export const productUpdateSchema = productInputSchema.partial();

export const PRODUCT_SORTS = [
  "newest",
  "name",
  "price_asc",
  "price_desc",
  "stock_asc",
  "updated",
] as const;

/** `low` and `out` read the store-wide threshold from settings. */
export const PRODUCT_STOCK_FILTERS = ["all", "low", "out"] as const;

export const productListQuerySchema = z.object({
  status: z.enum(PRODUCT_STATUSES).optional(),
  category: z.string().trim().max(60).optional(),
  featured: z.literal("true").optional(),
  /** Name, slug (the SKU) or category, case-insensitive. */
  q: z.string().trim().max(80).optional(),
  stock: z.enum(PRODUCT_STOCK_FILTERS).default("all"),
  sort: z.enum(PRODUCT_SORTS).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(200).default(24),
});

/** Bulk delete from the products table; ids only. */
export const productBulkDeleteSchema = z
  .object({
    ids: z
      .array(z.string().uuid("Unknown product."))
      .min(1, "Select at least one product.")
      .max(100, "Delete at most 100 products at a time."),
  })
  .strict();

export const PRODUCT_BULK_ACTIONS = [
  "publish",
  "unpublish",
  "archive",
  "feature",
  "unfeature",
  "delete",
] as const;

/** One selection + one action, so the table cannot submit a half-applied mix. */
export const productBulkActionSchema = z
  .object({
    ids: z
      .array(z.string().uuid("Unknown product."))
      .min(1, "Select at least one product.")
      .max(100, "Update at most 100 products at a time."),
    action: z.enum(PRODUCT_BULK_ACTIONS),
  })
  .strict();

export type ProductStockFilter = (typeof PRODUCT_STOCK_FILTERS)[number];
export type ProductSort = (typeof PRODUCT_SORTS)[number];
export type ProductBulkAction = (typeof PRODUCT_BULK_ACTIONS)[number];

export const productIdParamsSchema = z.object({
  id: z.string().uuid("Unknown product."),
});

/** Storefront filters. `featured=true` drives the landing-page shop strip. */
export const catalogueQuerySchema = z.object({
  category: z.string().trim().max(60).optional(),
  featured: z.literal("true").optional(),
  take: z.coerce.number().int().min(1).max(60).default(60),
});

/**
 * The cart is a copy in the browser, so its ids are checked against the live
 * table in one call rather than trusted from storage.
 */
export const productAvailabilitySchema = z
  .object({
    ids: z
      .array(z.string().uuid("Unknown product."))
      .max(60, "Check at most 60 products at a time."),
  })
  .strict();

export const productSlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(80),
});

export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
