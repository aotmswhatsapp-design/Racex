import { Router } from "express";
import type { EnquiryStatus } from "@prisma/client";
import { metaOf } from "../../lib/request";
import { adminOnly } from "../../middleware/auth";
import { validate, validatedQuery } from "../../middleware/validate";
import {
  enquiryListQuerySchema,
  idParamsSchema,
  updateEnquirySchema,
  type UpdateEnquiryInput,
} from "./enquiries.schema";
import { listEnquiries, updateEnquiry } from "./enquiries.service";

/** Staff-facing inbox for the landing-page form. */
export const adminEnquiriesRouter = Router();

adminEnquiriesRouter.get(
  "/",
  adminOnly,
  validate(enquiryListQuerySchema, "query"),
  async (req, res) => {
    const query = validatedQuery<{ status?: EnquiryStatus; take: number }>(req);
    const enquiries = await listEnquiries(query);

    res.json({ enquiries });
  },
);

adminEnquiriesRouter.patch(
  "/:id",
  adminOnly,
  validate(idParamsSchema, "params"),
  validate(updateEnquirySchema),
  async (req, res) => {
    const { id } = req.params as { id: string };
    const input = req.body as UpdateEnquiryInput;
    const staffId = req.user?.sub;

    if (!staffId) throw new Error("adminOnly ran without a session");

    const enquiry = await updateEnquiry(id, input, staffId, metaOf(req));

    res.json({ enquiry });
  },
);
