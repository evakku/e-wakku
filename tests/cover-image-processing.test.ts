import { describe, it, expect } from "vitest";
import sharp from "sharp";
import {
  processCoverImage,
  validateCoverBuffer,
  generateCoverStoragePaths,
  encodeWebpWithQualityLadder,
  MAIN_COVER_MAX_WIDTH,
  MAIN_COVER_MAX_HEIGHT,
  THUMB_COVER_MAX_WIDTH,
  THUMB_COVER_MAX_HEIGHT,
} from "@/lib/utils/cover-optimizer";
import { MAX_FILE_SIZE_BYTES } from "@/lib/validation/file-upload";

describe("Cover Image Processing Pipeline (sharp WebP conversion)", () => {
  it("converts a PNG image to WebP format with significant size reduction", async () => {
    // Read the real magazine cover from public/images/august-2024.png (~253 KB PNG)
    const fs = await import("fs");
    const path = await import("path");
    const coverPath = path.join(process.cwd(), "public/images/august-2024.png");
    const rawPng = fs.readFileSync(coverPath);

    expect(rawPng.length).toBeGreaterThan(100 * 1024);

    const result = await processCoverImage(rawPng);

    expect(result.originalFormat).toBe("png");
    expect(result.main.format).toBe("webp");
    expect(result.thumbnail.format).toBe("webp");

    // Dimensions constrained to max 1600x2400 (aspect ratio 1800:2400 -> 3:4 -> 1600:2133 or 1600x2400 constraint)
    expect(result.main.width).toBeLessThanOrEqual(MAIN_COVER_MAX_WIDTH);
    expect(result.main.height).toBeLessThanOrEqual(MAIN_COVER_MAX_HEIGHT);

    // Thumbnail constrained to max 640x960
    expect(result.thumbnail.width).toBeLessThanOrEqual(THUMB_COVER_MAX_WIDTH);
    expect(result.thumbnail.height).toBeLessThanOrEqual(THUMB_COVER_MAX_HEIGHT);

    // WebP size target
    expect(result.main.size).toBeLessThan(350 * 1024);
    expect(result.thumbnail.size).toBeLessThan(80 * 1024);
  });

  it("converts a JPEG image to WebP format", async () => {
    const rawJpeg = await sharp({
      create: {
        width: 1200,
        height: 1600,
        channels: 3,
        background: { r: 50, g: 150, b: 200 },
      },
    })
      .jpeg({ quality: 95 })
      .toBuffer();

    const result = await processCoverImage(rawJpeg);

    expect(result.originalFormat).toBe("jpeg");
    expect(result.main.format).toBe("webp");
    expect(result.main.width).toBe(1200);
    expect(result.main.height).toBe(1600);
    expect(result.thumbnail.width).toBe(640);
  });

  it("never upscales images smaller than target boundaries (withoutEnlargement)", async () => {
    const smallPng = await sharp({
      create: {
        width: 500,
        height: 700,
        channels: 3,
        background: { r: 255, g: 255, b: 255 },
      },
    })
      .png()
      .toBuffer();

    const result = await processCoverImage(smallPng);

    // Main should keep original dimensions and NOT enlarge to 1600x2400
    expect(result.main.width).toBe(500);
    expect(result.main.height).toBe(700);

    // Thumbnail should also keep original dimensions (500x700 is smaller than 640x960)
    expect(result.thumbnail.width).toBe(500);
    expect(result.thumbnail.height).toBe(700);
  });

  it("preserves alpha channel / transparency in PNG inputs", async () => {
    const transparentPng = await sharp({
      create: {
        width: 300,
        height: 300,
        channels: 4,
        background: { r: 255, g: 0, b: 0, alpha: 0.5 },
      },
    })
      .png()
      .toBuffer();

    const result = await processCoverImage(transparentPng);

    expect(result.main.hasAlpha).toBe(true);
    expect(result.thumbnail.hasAlpha).toBe(true);
  });

  it("auto-rotates based on EXIF orientation and strips metadata", async () => {
    // Create an image with EXIF orientation 6 (90 degrees CW)
    const imageWithExif = await sharp({
      create: {
        width: 600,
        height: 400,
        channels: 3,
        background: { r: 10, g: 20, b: 30 },
      },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();

    const result = await processCoverImage(imageWithExif);

    // Orientation 6 rotates width <-> height, so width becomes 400, height 600
    expect(result.main.width).toBe(400);
    expect(result.main.height).toBe(600);

    // Check that EXIF metadata is stripped from output
    const outMeta = await sharp(result.main.buffer).metadata();
    expect(outMeta.exif).toBeUndefined();
    expect(outMeta.icc).toBeUndefined();
    expect(outMeta.orientation).toBeUndefined();
  });

  it("steps down quality to 75 or 70 if encoded WebP exceeds size ceiling and never drops below 70", async () => {
    // Pipeline with detailed image
    const pipeline = sharp({
      create: {
        width: 1200,
        height: 1600,
        channels: 3,
        background: { r: 120, g: 60, b: 200 },
      },
    });

    // Check baseline at quality 80
    const q80Buf = await pipeline.clone().webp({ quality: 80 }).toBuffer();

    // Set target slightly below q80Buf length so it must step down to 75
    const targetBetween80and75 = q80Buf.length - 1;
    const res75 = await encodeWebpWithQualityLadder(pipeline, targetBetween80and75, 80, 70);
    expect(res75.qualityUsed).toBeLessThanOrEqual(75);
    expect(res75.qualityUsed).toBeGreaterThanOrEqual(70);

    // Set target very small so it tries 75, then 70, and stops at 70 without dropping below
    const impossibleTarget = 100; // 100 bytes
    const resFloor = await encodeWebpWithQualityLadder(pipeline, impossibleTarget, 80, 70);
    expect(resFloor.qualityUsed).toBe(70);
  });

  it("rejects invalid magic bytes (e.g. SVG, HTML, text, or corrupted bytes)", async () => {
    const svgBuffer = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="40"/></svg>`
    );

    const validation = validateCoverBuffer(svgBuffer);
    expect(validation.valid).toBe(false);
    expect(validation.error).toContain("SVG and non-raster formats are not permitted");

    await expect(processCoverImage(svgBuffer)).rejects.toThrow();

    const textBuffer = Buffer.from("Hello world not an image");
    await expect(processCoverImage(textBuffer)).rejects.toThrow();

    const emptyBuffer = Buffer.alloc(0);
    await expect(processCoverImage(emptyBuffer)).rejects.toThrow();
  });

  it("rejects files exceeding 7.5 MiB maximum limit", async () => {
    // Fake buffer exceeding 7.5 MiB with PNG header
    const oversizedHeader = Buffer.alloc(MAX_FILE_SIZE_BYTES + 100);
    oversizedHeader[0] = 0x89;
    oversizedHeader[1] = 0x50;
    oversizedHeader[2] = 0x4e;
    oversizedHeader[3] = 0x47;
    oversizedHeader[4] = 0x0d;
    oversizedHeader[5] = 0x0a;
    oversizedHeader[6] = 0x1a;
    oversizedHeader[7] = 0x0a;

    const validation = validateCoverBuffer(oversizedHeader);
    expect(validation.valid).toBe(false);
    expect(validation.error).toContain("7.5 MiB");

    await expect(processCoverImage(oversizedHeader)).rejects.toThrow();
  });

  it("generates sanitized, UUID-based file paths ending in .webp", () => {
    const paths = generateCoverStoragePaths("October 2026 Issue (Special Edition) #1.png");

    expect(paths.mainStoragePath).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-october_2026_issue_special_edition_1\.webp$/
    );
    expect(paths.thumbStoragePath).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-october_2026_issue_special_edition_1-thumb\.webp$/
    );
  });
});
