import sharp from "sharp";
import {
  MAX_FILE_SIZE_BYTES,
  detectCoverImageFormat,
} from "@/lib/validation/file-upload";

export const MAIN_COVER_MAX_WIDTH = 1600;
export const MAIN_COVER_MAX_HEIGHT = 2400;
export const MAIN_COVER_TARGET_MAX_BYTES = 350 * 1024; // 350 KB target ceiling

export const THUMB_COVER_MAX_WIDTH = 640;
export const THUMB_COVER_MAX_HEIGHT = 960;
export const THUMB_COVER_TARGET_MAX_BYTES = 80 * 1024; // 80 KB target ceiling

export interface CoverVariantOutput {
  buffer: Buffer;
  width: number;
  height: number;
  size: number;
  format: "webp";
  qualityUsed: number;
  hasAlpha: boolean;
}

export interface ProcessedCoverResult {
  main: CoverVariantOutput;
  thumbnail: CoverVariantOutput;
  originalFormat: "png" | "jpeg" | "webp";
}

/**
 * Validates raw buffer size and magic bytes before sharp processing.
 * Strictly permits PNG, JPEG, and WebP. Rejects SVG, executables, HTML, corrupted data.
 */
export function validateCoverBuffer(
  buffer: Buffer | Uint8Array
): { valid: boolean; format?: "png" | "jpeg" | "webp"; error?: string } {
  if (!buffer || buffer.length === 0) {
    return { valid: false, error: "The cover image buffer is empty." };
  }

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: "The maximum file size is 7.5 MiB per file (exceeds maximum allowed size).",
    };
  }

  const header = buffer.subarray(0, 16);
  const detectedFormat = detectCoverImageFormat(header);

  if (!detectedFormat) {
    return {
      valid: false,
      error:
        "Please select a supported cover image format (.png, .jpg, .jpeg, .webp). SVG and non-raster formats are not permitted.",
    };
  }

  return { valid: true, format: detectedFormat };
}

/**
 * Encodes an image variant with quality step-down logic.
 * Begins at 80 (visually lossless). If size > targetMaxBytes, steps down to 75, then 70.
 * Will never drop below quality 70.
 */
export async function encodeWebpWithQualityLadder(
  sharpPipeline: sharp.Sharp,
  targetMaxBytes: number,
  initialQuality = 80,
  minQuality = 70
): Promise<{ buffer: Buffer; qualityUsed: number }> {
  const qualitySteps = [initialQuality, 75, minQuality].filter(
    (q, idx, arr) => arr.indexOf(q) === idx && q >= minQuality
  );

  let lastBuffer: Buffer | null = null;
  let lastQuality = initialQuality;

  for (const quality of qualitySteps) {
    lastQuality = quality;
    lastBuffer = await sharpPipeline
      .clone()
      .webp({
        quality,
        effort: 5,
        alphaQuality: 100, // Preserve full fidelity of transparent channels if present
      })
      .toBuffer();

    if (lastBuffer.length <= targetMaxBytes) {
      return { buffer: lastBuffer, qualityUsed: quality };
    }
  }

  return { buffer: lastBuffer!, qualityUsed: lastQuality };
}

/**
 * Transforms an incoming cover image buffer into optimized WebP variants:
 * 1. Validates magic bytes (PNG, JPEG, WebP only; rejects SVG).
 * 2. Auto-rotates using EXIF orientation and strips all metadata (EXIF, GPS, ICC).
 * 3. Main cover: max 1600x2400 (aspect ratio strictly preserved, no upscaling).
 * 4. Thumbnail cover: max 640x960 (aspect ratio strictly preserved, no upscaling).
 * 5. Quality ladder: 80 -> 75 -> 70 to target <= 350 KB (main) and <= 80 KB (thumb).
 */
export async function processCoverImage(
  input: Buffer | Uint8Array
): Promise<ProcessedCoverResult> {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  const validation = validateCoverBuffer(buf);

  if (!validation.valid || !validation.format) {
    throw new Error(validation.error || "Invalid cover image.");
  }

  // Base sharp pipeline:
  // .rotate() applies EXIF orientation and clears the EXIF orientation tag.
  // By default, sharp strips all EXIF, GPS, and custom metadata unless .withMetadata() is explicitly called.
  const basePipeline = sharp(buf, { failOnError: true }).rotate();

  // Process Main Cover (max 1600x2400, inside, without enlargement)
  const mainPipeline = basePipeline.clone().resize({
    width: MAIN_COVER_MAX_WIDTH,
    height: MAIN_COVER_MAX_HEIGHT,
    fit: "inside",
    withoutEnlargement: true,
  });

  const { buffer: mainBuffer, qualityUsed: mainQuality } =
    await encodeWebpWithQualityLadder(mainPipeline, MAIN_COVER_TARGET_MAX_BYTES, 80, 70);

  const mainMeta = await sharp(mainBuffer).metadata();

  // Process Thumbnail Cover (max 640x960, inside, without enlargement)
  const thumbPipeline = basePipeline.clone().resize({
    width: THUMB_COVER_MAX_WIDTH,
    height: THUMB_COVER_MAX_HEIGHT,
    fit: "inside",
    withoutEnlargement: true,
  });

  const { buffer: thumbBuffer, qualityUsed: thumbQuality } =
    await encodeWebpWithQualityLadder(thumbPipeline, THUMB_COVER_TARGET_MAX_BYTES, 80, 70);

  const thumbMeta = await sharp(thumbBuffer).metadata();

  return {
    originalFormat: validation.format,
    main: {
      buffer: mainBuffer,
      width: mainMeta.width || 0,
      height: mainMeta.height || 0,
      size: mainBuffer.length,
      format: "webp",
      qualityUsed: mainQuality,
      hasAlpha: Boolean(mainMeta.hasAlpha),
    },
    thumbnail: {
      buffer: thumbBuffer,
      width: thumbMeta.width || 0,
      height: thumbMeta.height || 0,
      size: thumbBuffer.length,
      format: "webp",
      qualityUsed: thumbQuality,
      hasAlpha: Boolean(thumbMeta.hasAlpha),
    },
  };
}

/**
 * Generates secure, sanitized, UUID-based file paths ending in .webp for Supabase storage.
 */
export function generateCoverStoragePaths(baseName: string): {
  mainStoragePath: string;
  thumbStoragePath: string;
} {
  const cleanBase = baseName
    .replace(/\.[a-zA-Z0-9]+$/, "") // remove existing extension
    .replace(/[^a-zA-Z0-9_-]/g, "_") // sanitize to clean ASCII
    .toLowerCase()
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || "cover";

  const uuid = crypto.randomUUID();
  return {
    mainStoragePath: `${uuid}-${cleanBase}.webp`,
    thumbStoragePath: `${uuid}-${cleanBase}-thumb.webp`,
  };
}
