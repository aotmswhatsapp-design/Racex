import { z } from "zod";

export const customerListQuerySchema = z.object({
  /** Name, email or phone, case-insensitive. */
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
});

/** Walk-in rows are addressed by phone digits: `guest-9381414268`. */
const GUEST_ID = /^guest-\d{6,15}$/;

export const customerIdParamsSchema = z.object({
  id: z
    .string()
    .refine((value) => GUEST_ID.test(value) || z.string().uuid().safeParse(value).success, {
      message: "Unknown customer.",
    }),
});
