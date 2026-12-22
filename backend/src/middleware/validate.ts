import type { RequestHandler } from "express";
import type { ZodTypeAny, z } from "zod";
import { ApiError } from "../lib/errors";

type Source = "body" | "query" | "params";

/**
 * Replaces the incoming value with the parsed result, so downstream handlers
 * work with coerced, trimmed, defaulted data and never have to re-validate.
 * Unknown keys are rejected by the schemas themselves (`.strict()`).
 */
export function validate<T extends ZodTypeAny>(
  schema: T,
  source: Source = "body",
): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message,
      }));

      return next(
        ApiError.badRequest("VALIDATION_FAILED", "Please check the highlighted fields.", details),
      );
    }

    // Express 5 makes req.query a getter-only property; assigning the parsed
    // value would throw. Only body and params are writable.
    if (source === "query") {
      (req as unknown as { validatedQuery: z.infer<T> }).validatedQuery = result.data;
    } else {
      req[source] = result.data as never;
    }

    next();
  };
}

/** Typed accessor for a query that went through `validate(schema, "query")`. */
export function validatedQuery<T>(req: unknown): T {
  return (req as { validatedQuery: T }).validatedQuery;
}
