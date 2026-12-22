import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import { logger } from "../lib/logger";

/**
 * One log line per request, with a request id the client can quote when
 * reporting a problem. The id is echoed in the `x-request-id` response header
 * and in every error payload logged by the error handler.
 */
export const requestLogger: RequestHandler = (req, res, next) => {
  const requestId = (req.get("x-request-id") ?? randomUUID()).slice(0, 64);
  const startedAt = process.hrtime.bigint();

  res.setHeader("x-request-id", requestId);

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;

    logger.info("request", {
      requestId,
      method: req.method,
      path: req.originalUrl.split("?")[0],
      status: res.statusCode,
      durationMs: Math.round(durationMs * 10) / 10,
    });
  });

  next();
};
