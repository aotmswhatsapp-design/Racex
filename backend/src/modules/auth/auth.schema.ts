import { z } from "zod";

/** Emails are normalised to lower case so `A@x.com` and `a@x.com` are one account. */
export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(254)
  .email("Enter a valid email address.");

/**
 * bcrypt only reads the first 72 *bytes* of a password; capping here means a
 * user cannot set a 200-character password believing all of it is being used.
 */
export const passwordField = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.");

export const phoneField = z
  .string()
  .trim()
  .regex(/^[0-9+\-() ]{7,20}$/, "Enter a valid phone number.");

export const loginSchema = z
  .object({
    email: emailField,
    password: z.string().min(1, "Enter your password.").max(200),
  })
  .strict();

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name.").max(80, "That name is too long."),
    email: emailField,
    password: passwordField,
    phone: phoneField.optional(),
  })
  .strict();

export const googleStartSchema = z
  .object({
    /** Relative path to land on after the round-trip. Validated against open redirects. */
    next: z.string().max(300).optional(),
  })
  .strip();

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
