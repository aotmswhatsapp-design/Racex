import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { env, storageEnabled } from "../../config/env";
import { ApiError } from "../../lib/errors";
import { optimizeAndStore, removeStoredImage, type StoredImage } from "../../lib/storage";
import { adminOnly } from "../../middleware/auth";
import { validate, validatedQuery } from "../../middleware/validate";

/**
 * Admin media pipeline. Files never touch local disk: multer buffers them in
 * memory, `optimizeAndStore` re-encodes to WebP (main + thumbnail), and only the
 * resulting Supabase paths reach the client.
 */
export const uploadsRouter = Router();

/** The product form allows up to 8 images; the same ceiling applies per request. */
const MAX_FILES = 8;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.UPLOAD_MAX_BYTES, files: MAX_FILES },
});

/**
 * `folder` becomes a path segment inside the bucket, so it is validated
 * strictly here rather than trusted from the client.
 */
const uploadQuerySchema = z.object({
  folder: z
    .string()
    .trim()
    .regex(/^[a-z0-9][a-z0-9/_-]*$/i, "Use lowercase letters, digits, `/`, `_` or `-`.")
    .max(64, "Folder names are limited to 64 characters.")
    .default("products"),
});

const deleteQuerySchema = z.object({
  path: z.string().trim().min(1, "A storage path is required.").max(512),
});

function assertStorageConfigured(): void {
  if (!storageEnabled) {
    throw new ApiError(
      503,
      "STORAGE_NOT_CONFIGURED",
      "Image storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.",
    );
  }
}

/**
 * `POST /api/v1/admin/uploads?folder=products` — multipart, field `files`.
 * Responds with one entry per stored image, in the order the files were sent.
 */
uploadsRouter.post(
  "/",
  adminOnly,
  validate(uploadQuerySchema, "query"),
  upload.array("files", MAX_FILES),
  async (req, res) => {
    assertStorageConfigured();

    const files = (req.files as Express.Multer.File[] | undefined) ?? [];

    if (files.length === 0) {
      throw ApiError.badRequest("NO_FILES", "Choose at least one image to upload.");
    }

    const { folder } = validatedQuery<z.infer<typeof uploadQuerySchema>>(req);

    const stored: StoredImage[] = [];

    try {
      for (const file of files) {
        stored.push(await optimizeAndStore(file.buffer, { folder }));
      }
    } catch (error) {
      // A batch must be all-or-nothing: objects already written would otherwise
      // be orphaned in the bucket with nothing referencing them.
      await Promise.all(
        stored.flatMap((image) =>
          [image.path, image.thumbPath].map((path) => removeStoredImage(path)),
        ),
      );
      throw error;
    }

    res.status(201).json({ images: stored });
  },
);

/**
 * `DELETE /api/v1/admin/uploads?path=products/2026/12/<uuid>.webp`
 * Removing the display image also removes its derived thumbnail.
 */
uploadsRouter.delete("/", adminOnly, validate(deleteQuerySchema, "query"), async (req, res) => {
  assertStorageConfigured();

  const { path } = validatedQuery<z.infer<typeof deleteQuerySchema>>(req);

  await removeStoredImage(path);

  if (path.endsWith(".webp") && !path.endsWith("-thumb.webp")) {
    await removeStoredImage(path.replace(/\.webp$/, "-thumb.webp"));
  }

  res.status(204).end();
});
