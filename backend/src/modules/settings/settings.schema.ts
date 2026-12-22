import { z } from "zod";

/** GST slabs in India. The rate is a whole percent, stored as JSON in Setting. */
export const TAX_RATES = [0, 5, 12, 18, 28] as const;

export const settingsUpdateSchema = z
  .object({
    tax: z
      .object({
        enabled: z.boolean(),
        ratePercent: z.number().int().min(0, "GST cannot be negative.").max(28, "28% is the maximum slab."),
      })
      .partial()
      .strict()
      .optional(),
    store: z
      .object({
        name: z.string().trim().min(2).max(120),
        phone: z.string().trim().max(24),
        email: z.string().trim().toLowerCase().email("Check the email address.").max(160),
        gstin: z.string().trim().max(20),
      })
      .partial()
      .strict()
      .optional(),
    inventory: z
      .object({
        lowStockThreshold: z
          .number()
          .int("Use whole units.")
          .min(1, "Flag at least 1 unit.")
          .max(1000, "That threshold is too high."),
      })
      .partial()
      .strict()
      .optional(),
  })
  .strict();

export type SettingsUpdateInput = z.infer<typeof settingsUpdateSchema>;
