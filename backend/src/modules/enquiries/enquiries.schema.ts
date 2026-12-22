import { z } from "zod";

/**
 * The eight services the storefront currently offers. `service` is validated
 * against a plain string, not an enum: adding a ninth service page must not
 * require a backend deploy before it can take enquiries.
 */
export const ENQUIRY_SERVICES = [
  "Paint Protection Film (PPF)",
  "Ceramic Coating",
  "Alloy Wheels & Tyres",
  "4x4 Modification",
  "Interior Upgrades",
  "Car Accessories",
  "Thar Mods",
  "Sound Proofing",
] as const;

export const ENQUIRY_STATUSES = ["NEW", "CONTACTED", "QUOTED", "WON", "LOST"] as const;

/**
 * Phone numbers are typed by humans: spaces, a leading +, dashes. Accept those
 * but require enough digits that the shop can actually ring back.
 */
const phone = z
  .string()
  .trim()
  .min(7, "Enter a phone number we can reach you on.")
  .max(20, "That phone number is too long.")
  .regex(/^\+?[0-9][0-9\s-]{5,18}$/, "Use digits only, with an optional +country code.");

export const createEnquirySchema = z
  .object({
    name: z.string().trim().min(2, "Tell us your name.").max(80, "Keep the name under 80 characters."),
    phone,
    email: z.string().trim().toLowerCase().email("Check the email address.").max(160).optional(),
    vehicle: z.string().trim().max(80, "Keep the vehicle under 80 characters.").optional(),
    service: z.string().trim().min(2, "Pick a service.").max(80),
    requirement: z.string().trim().max(1000, "Keep it under 1000 characters.").optional(),
    /** Route the form was submitted from, e.g. `/services/ceramic-coating`. */
    source: z.string().trim().max(120).optional(),
  })
  .strict();

export const updateEnquirySchema = z
  .object({
    status: z.enum(ENQUIRY_STATUSES),
    notes: z.string().trim().max(2000, "Keep notes under 2000 characters.").optional(),
  })
  .strict();

export const enquiryListQuerySchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  take: z.coerce.number().int().min(1).max(200).default(100),
});

export const idParamsSchema = z.object({
  id: z.string().uuid("Unknown enquiry."),
});

export type CreateEnquiryInput = z.infer<typeof createEnquirySchema>;
export type UpdateEnquiryInput = z.infer<typeof updateEnquirySchema>;
