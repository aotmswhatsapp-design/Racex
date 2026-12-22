import { Router } from "express";
import { metaOf } from "../../lib/request";
import { validate } from "../../middleware/validate";
import { enquiryLimiter } from "../../middleware/rateLimit";
import { createEnquirySchema, type CreateEnquiryInput } from "./enquiries.schema";
import { createEnquiry } from "./enquiries.service";

/**
 * Public enquiry intake. No session: the storefront's form is open to anyone,
 * which is why it is rate-limited per IP and validated field by field.
 */
export const enquiriesRouter = Router();

enquiriesRouter.post(
  "/",
  enquiryLimiter,
  validate(createEnquirySchema),
  async (req, res) => {
    const input = req.body as CreateEnquiryInput;
    const enquiry = await createEnquiry(input, metaOf(req));

    // The dashboard is the destination; the client already has everything it
    // needs for the WhatsApp hand-off, so only the id goes back.
    res.status(201).json({ id: enquiry.id });
  },
);
