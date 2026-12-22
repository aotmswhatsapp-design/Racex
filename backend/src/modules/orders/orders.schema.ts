import { z } from "zod";

export const ORDER_STATUSES = ["NEW", "CONFIRMED", "READY", "COMPLETED", "CANCELLED"] as const;

const phone = z
  .string()
  .trim()
  .min(7, "Enter a phone number we can reach you on.")
  .max(20, "That phone number is too long.")
  .regex(/^\+?[0-9][0-9\s-]{5,18}$/, "Use digits only, with an optional +country code.");

/**
 * The cart sends ids and quantities only. Names and prices are read from the
 * database when the booking is written — a browser must never be able to set
 * what it pays.
 */
export const placeOrderSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Tell us your name.")
      .max(80, "Keep the name under 80 characters."),
    phone,
    email: z.string().trim().toLowerCase().email("Check the email address.").max(160).optional(),
    vehicle: z.string().trim().max(80, "Keep the vehicle under 80 characters.").optional(),
    notes: z.string().trim().max(1000, "Keep it under 1000 characters.").optional(),
    /**
     * Optional discount code. The amount is never sent by the browser — the
     * server re-prices the coupon when the booking is written.
     */
    couponCode: z.string().trim().toUpperCase().max(24, "That code is too long.").optional(),
    items: z
      .array(
        z.object({
          productId: z.string().uuid("Unknown product."),
          quantity: z.number().int().min(1, "At least one.").max(10, "Ten per item, please call us for more."),
        }),
      )
      .min(1, "Your cart is empty.")
      .max(20, "That is a lot of items — call the shop and we will help."),
  })
  .strict();

export const orderCodeParamsSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^HZ-[A-Z0-9]{4,8}$/i, "Unknown booking.")
    .transform((value) => value.toUpperCase()),
});

export const ORDER_SORTS = ["newest", "oldest", "value_desc"] as const;

/** Store time is Asia/Kolkata; a day filter is inclusive on both ends. */
const isoDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker.")
  .optional();

export const orderListQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  /** Matches the booking code, customer name or phone. */
  q: z.string().trim().max(80).optional(),
  from: isoDay,
  to: isoDay,
  sort: z.enum(ORDER_SORTS).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
});

export const orderIdParamsSchema = z.object({
  id: z.string().uuid("Unknown booking."),
});

export const updateOrderSchema = z
  .object({
    status: z.enum(ORDER_STATUSES).optional(),
    internalNotes: z.string().trim().max(4000, "Keep notes under 4000 characters.").nullable().optional(),
  })
  .strict()
  .refine((value) => value.status !== undefined || value.internalNotes !== undefined, {
    message: "Nothing to update.",
  });

/**
 * A walk-in booking taken at the counter. Prices, fitting and GST are still read
 * from the database and settings at write time — the form only picks products
 * and quantities, exactly like the storefront cart.
 */
export const manualOrderSchema = z
  .object({
    name: z.string().trim().min(2, "Tell us the customer's name.").max(80),
    phone,
    email: z.string().trim().toLowerCase().email("Check the email address.").max(160).optional(),
    vehicle: z.string().trim().max(80).optional(),
    notes: z.string().trim().max(1000).optional(),
    internalNotes: z.string().trim().max(4000).optional(),
    status: z.enum(["NEW", "CONFIRMED"]).default("NEW"),
    items: z
      .array(
        z.object({
          productId: z.string().uuid("Unknown product."),
          quantity: z.number().int().min(1).max(99),
        }),
      )
      .min(1, "Add at least one item.")
      .max(30),
  })
  .strict();

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
export type ManualOrderInput = z.infer<typeof manualOrderSchema>;
export type OrderSort = (typeof ORDER_SORTS)[number];
