import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { env } from "../config/env";
import { ApiError } from "./errors";
import { logger } from "./logger";
import { storageBucket, supabaseAdmin } from "./supabase";

const THUMB_EDGE = 480;
const THUMB_QUALITY = 70;

/** Formats we accept. Anything else is rejected before it reaches sharp. */
const ACCEPTED_FORMATS = new Set(["jpeg", "jpg", "png", "webp", "avif"]);

export type StoredImage = {
  path: string;
  url: string;
  thumbPath: string;
  thumbUrl: string;
  width: number;
  height: number;
  bytes: number;
};

function folderFor(folder: string): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const prefix = env.SUPABASE_STORAGE_PREFIX.replace(/^\/+|\/+$/g, "");
  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, "").replace(/^\/+|\/+$/g, "");

  return [prefix, safeFolder, String(year), month].filter(Boolean).join("/");
}

async function upload(key: string, body: Buffer): Promise<void> {
  const { error } = await supabaseAdmin()
    .storage.from(storageBucket)
    .upload(key, body, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    logger.error("supabase storage upload failed", { key, error: error.message });
    throw new ApiError(502, "STORAGE_FAILED", "Could not store the image. Please retry.");
  }
}

/**
 * Re-encodes an uploaded file to WebP and stores a display version and a
 * thumbnail.
 *
 * The output format is decided by sharp's *content* sniffing, never by the
 * client-supplied filename or Content-Type — a `.png` that is really an SVG or
 * a script never gets written. Sharp also applies EXIF rotation first, so phone
 * photos are not sideways.
 */
export async function optimizeAndStore(
  input: Buffer,
  options: { folder: string },
): Promise<StoredImage> {
  if (input.byteLength > env.UPLOAD_MAX_BYTES) {
    throw ApiError.badRequest(
      "FILE_TOO_LARGE",
      `Each image must be under ${Math.round(env.UPLOAD_MAX_BYTES / (1024 * 1024))} MB.`,
    );
  }

  let pipeline: sharp.Sharp;

  try {
    pipeline = sharp(input, { failOn: "error", limitInputPixels: 50_000_000 });
    const metadata = await pipeline.metadata();

    if (!metadata.format || !ACCEPTED_FORMATS.has(metadata.format)) {
      throw ApiError.badRequest(
        "UNSUPPORTED_IMAGE",
        "Upload a JPEG, PNG or WebP image.",
      );
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw ApiError.badRequest("UNSUPPORTED_IMAGE", "That file could not be read as an image.");
  }

  const base = `${folderFor(options.folder)}/${randomUUID()}`;

  const main = await sharp(input)
    .rotate()
    .resize({
      width: env.UPLOAD_MAX_EDGE,
      height: env.UPLOAD_MAX_EDGE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: env.UPLOAD_QUALITY, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  const thumb = await sharp(input)
    .rotate()
    .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: THUMB_QUALITY, effort: 4 })
    .toBuffer();

  const path = `${base}.webp`;
  const thumbPath = `${base}-thumb.webp`;

  await upload(path, main.data);

  try {
    await upload(thumbPath, thumb);
  } catch (error) {
    // Never leave a half-stored image behind.
    await removeStoredImage(path).catch(() => undefined);
    throw error;
  }

  return {
    path,
    url: publicUrl(path),
    thumbPath,
    thumbUrl: publicUrl(thumbPath),
    width: main.info.width,
    height: main.info.height,
    bytes: main.info.size,
  };
}

export function publicUrl(objectKey: string): string {
  const key = objectKey.replace(/^\/+/, "");
  const base = env.SUPABASE_URL.replace(/\/+$/, "");

  // Built by hand rather than via client.getPublicUrl(): a public object URL is
  // pure string arithmetic, so reading a catalogue never depends on the
  // service-role key being present.
  return `${base}/storage/v1/object/public/${storageBucket}/${key
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

export async function removeStoredImage(objectKey: string): Promise<void> {
  const { error } = await supabaseAdmin().storage.from(storageBucket).remove([objectKey]);

  if (error) {
    logger.warn("supabase storage delete failed", { objectKey, error: error.message });
  }
}
