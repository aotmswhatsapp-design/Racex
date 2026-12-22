import { Router } from "express";
import { metaOf } from "../../lib/request";
import { adminOnly } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { settingsUpdateSchema, type SettingsUpdateInput } from "./settings.schema";
import { getSettings, updateSettings } from "./settings.service";

/** GST and store details. Editing these changes what every future cart charges. */
export const adminSettingsRouter = Router();

adminSettingsRouter.get("/", adminOnly, async (_req, res) => {
  res.json(await getSettings());
});

adminSettingsRouter.patch("/", adminOnly, validate(settingsUpdateSchema), async (req, res) => {
  const staffId = req.user?.sub;

  if (!staffId) throw new Error("adminOnly ran without a session");

  const settings = await updateSettings(req.body as SettingsUpdateInput, staffId, metaOf(req));

  res.json(settings);
});
