import type { ErrorRequestHandler, RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { ApiError } from "../lib/errors";
import { logger } from "../lib/logger";
import { isProd } from "../config/env";

/**
 * Terminal handler. The contract is always the same shape so the frontend has
 * exactly one error format to parse:
 *   { error: { code, message, details? } }
 */
export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const requestId = res.getHeader("x-request-id");

  // Body-parser and multer failures carry a `type`/`code` instead of a class we
  // can import, and without this branch they would surface as a 500 — telling
  // the caller the server broke when in fact their request did.
  const transportError = error as { type?: string; name?: string; code?: string };

  if (transportError?.type === "entity.parse.failed") {
    res.status(400).json({
      error: { code: "INVALID_JSON", message: "The request body is not valid JSON." },
    });
    return;
  }

  if (transportError?.type === "entity.too.large" || transportError?.code === "LIMIT_FILE_SIZE") {
    res.status(413).json({
      error: { code: "PAYLOAD_TOO_LARGE", message: "That file or request body is too large." },
    });
    return;
  }

  if (transportError?.type === "encoding.unsupported") {
    res.status(415).json({
      error: { code: "UNSUPPORTED_ENCODING", message: "Unsupported request encoding." },
    });
    return;
  }

  if (transportError?.name === "MulterError") {
    const message =
      transportError.code === "LIMIT_FILE_COUNT"
        ? "Upload at most 8 images at a time."
        : transportError.code === "LIMIT_UNEXPECTED_FILE"
          ? "Unexpected file field. Send images under `files`."
          : "That upload could not be accepted.";

    res.status(400).json({ error: { code: transportError.code ?? "UPLOAD_FAILED", message } });
    return;
  }

  if (error instanceof ApiError) {
    if (error.status >= 500) {
      logger.error(error.message, { code: error.code, path: req.path, requestId });
    }

    res.status(error.status).json({
      error: { code: error.code, message: error.message, details: error.details },
    });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_FAILED",
        message: "Please check the highlighted fields.",
        details: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
    });
    return;
  }

  // Unique-constraint violations are user-visible (duplicate email, slug…),
  // so they get a 409 rather than a 500.
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const target = Array.isArray(error.meta?.target) ? error.meta.target.join(", ") : "value";
    res.status(409).json({
      error: { code: "DUPLICATE", message: `That ${target} is already in use.` },
    });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "That record no longer exists." } });
    return;
  }

  logger.error("unhandled error", {
    path: req.path,
    method: req.method,
    requestId,
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });

  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: isProd
        ? "Something went wrong on our side. Please try again."
        : error instanceof Error
          ? error.message
          : "Unknown error",
    },
  });
};

export const notFound: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`No route for ${req.method} ${req.originalUrl}.`));
};
