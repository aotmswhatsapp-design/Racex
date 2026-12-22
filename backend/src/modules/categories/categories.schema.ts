import { z } from "zod";

/**
 * Categories are a small, editable vocabulary. Products store the category
 * *name*, so the same 60-character ceiling applies in both places.
 */
export const categoryInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Give the category a name.")
      .max(60, "Keep the category under 60 characters."),
    /** Manual position in the storefront filter bar; lower comes first. */
    sortOrder: z.number().int().min(0).max(999).default(0),
  })
  .strict();

export const categoryUpdateSchema = categoryInputSchema.partial();

export const categoryIdParamsSchema = z.object({
  id: z.string().uuid("Unknown category."),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
