import type { Request } from "express";
import type { AuditMeta } from "./audit";

/** IP + user agent for an audit row, resolved the same way everywhere. */
export function metaOf(req: Request): AuditMeta {
  return { ip: req.ip, userAgent: req.get("user-agent") };
}
