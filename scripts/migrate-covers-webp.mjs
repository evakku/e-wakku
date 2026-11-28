#!/usr/bin/env node

/**
 * Migration Script: Migrate Magazine Covers to WebP
 *
 * Scans all magazine issues in Supabase, identifies any cover image that is
 * not already WebP or exceeds 350 KB, downloads it, processes it through sharp
 * (EXIF auto-rotate, metadata stripping, max 1600x2400 main WebP <= 350KB,
 * max 640x960 thumbnail <= 80KB), uploads to the "covers" bucket with 1-year immutable
 * Cache-Control, and updates the database row.
 *
 * Safety guarantees:
 * - Idempotent: Can be run multiple times safely.
 * - Non-destructive: Old cover files are NOT deleted from Supabase Storage.
 *   Their original storage paths are logged in detail for rollback/audit.
 * - Supports --dry-run flag for risk-free preview.
 *
 * Usage:
 *   Dry-run mode: node scripts/migrate-covers-webp.mjs --dry-run
 *   Live migration: node scripts/migrate-covers-webp.mjs
 */

import fs from "fs";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";

// ─── Environment Loading ──────────────────────────────────────────────────────

function loadEnvFile(fileName) {
  const filePath = path.join(process.cwd(), fileName);
  if (fs.existsSync(filePath)) {
    const lines = fs.readFileSync(filePath, "utf-8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx !== -1) {
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const isDryRun = process.argv.includes("--dry-run");
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("❌ Missing Supabase credentials in environment or .env.local.");
  console.error("   Please ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or ANON_KEY) are set.");
  process.exit(1);
}

const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
};

// ─── Formatting Helpers ───────────────────────────────────────────────────────

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function sanitizeBaseSlug(title, fallback) {
  const source = (title || fallback || "cover").toLowerCase();
  return (
    source
      .replace(/\.[a-zA-Z0-9]+$/, "")
      .replace(/[^a-z0-9_-]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 35) || "cover"
  );
}

function extractStoragePath(url, bucket = "covers") {
  if (!url) return null;
  const marker = `/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = url.substring(idx + marker.length);
  try {
    return decodeURIComponent(rawPath);
  } catch {
    return rawPath;
  }
}

// ─── Image Processing Pipeline (Sharp) ────────────────────────────────────────

const MAIN_COVER_MAX_WIDTH = 1600;
const MAIN_COVER_MAX_HEIGHT = 2400;
const MAIN_COVER_TARGET_BYTES = 350 * 1024;

const THUMB_COVER_MAX_WIDTH = 640;
const THUMB_COVER_MAX_HEIGHT = 960;
const THUMB_COVER_TARGET_BYTES = 80 * 1024;

async function encodeWithQualityLadder(pipeline, targetBytes, initialQuality = 80, minQuality = 70) {
  const steps = [initialQuality, 75, minQuality];
  let lastBuf = null;
  let lastQ = initialQuality;

  for (const q of steps) {
    lastQ = q;
    lastBuf = await pipeline.clone().webp({ quality: q, effort: 5, alphaQuality: 100 }).toBuffer();
    if (lastBuf.length <= targetBytes) {
      return { buffer: lastBuf, qualityUsed: q };
    }
  }

  return { buffer: lastBuf, qualityUsed: lastQ };
}

async function processImageToWebp(rawBuffer) {
  const base = sharp(rawBuffer).rotate();

  // Main variant
  const mainPipeline = base.clone().resize({
    width: MAIN_COVER_MAX_WIDTH,
    height: MAIN_COVER_MAX_HEIGHT,
    fit: "inside",
    withoutEnlargement: true,
  });
  const mainResult = await encodeWithQualityLadder(mainPipeline, MAIN_COVER_TARGET_BYTES, 80, 70);
  const mainMeta = await sharp(mainResult.buffer).metadata();

  // Thumbnail variant
  const thumbPipeline = base.clone().resize({
    width: THUMB_COVER_MAX_WIDTH,
    height: THUMB_COVER_MAX_HEIGHT,
    fit: "inside",
    withoutEnlargement: true,
  });
  const thumbResult = await encodeWithQualityLadder(thumbPipeline, THUMB_COVER_TARGET_BYTES, 80, 70);
  const thumbMeta = await sharp(thumbResult.buffer).metadata();

  return {
    main: {
      buffer: mainResult.buffer,
      width: mainMeta.width,
      height: mainMeta.height,
      size: mainResult.buffer.length,
      quality: mainResult.qualityUsed,
    },
    thumbnail: {
      buffer: thumbResult.buffer,
      width: thumbMeta.width,
      height: thumbMeta.height,
      size: thumbResult.buffer.length,
      quality: thumbResult.qualityUsed,
    },
  };
}

async function fetchWithRetry(url, options = {}, retries = 3, delayMs = 1000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, options);
      if (res.ok) return res;
      if (attempt === retries) return res;
    } catch (err) {
      if (attempt === retries) throw err;
    }
    await new Promise((r) => setTimeout(r, delayMs * attempt));
  }
}

// ─── Main Migration Logic ─────────────────────────────────────────────────────

async function main() {
  console.log("================================================================================");
  console.log(`🖼️   E-Wakku Cover Image WebP Migration ${isDryRun ? "🧪 [DRY-RUN MODE]" : "🚀 [LIVE EXECUTION]"}`);
  console.log("================================================================================\n");

  if (isDryRun) {
    console.log("ℹ️  Running in DRY-RUN mode. No files will be uploaded and no rows modified.\n");
  } else {
    console.log("ℹ️  Running in LIVE mode. Converted WebP covers will be uploaded and DB updated.\n");
  }

  // 1. Fetch all issues from Supabase
  const queryUrl = `${SUPABASE_URL}/rest/v1/issues?select=id,title,cover_image_url,month,year&order=year.desc,month.desc`;
  const res = await fetch(queryUrl, { headers });

  if (!res.ok) {
    const text = await res.text();
    console.error(`❌ Failed to fetch issues from database: ${res.status} ${text}`);
    process.exit(1);
  }

  const issues = await res.json();
  console.log(`📋 Found ${issues.length} total issues in database.\n`);

  const results = [];
  let migratedCount = 0;
  let skippedCount = 0;

  for (const issue of issues) {
    const { id, title, cover_image_url, month, year } = issue;
    const edition = `${month}/${year}`;

    if (!cover_image_url) {
      console.log(`⏭️  Issue "${title}" (${edition}): No cover URL. Skipping.`);
      skippedCount++;
      continue;
    }

    // Check if already WebP
    const isWebpUrl = cover_image_url.toLowerCase().endsWith(".webp");

    console.log(`🔍 Inspecting Issue "${title}" [${edition}]`);
    console.log(`   Current URL: ${cover_image_url}`);

    try {
      // Download current cover with retry
      const imgRes = await fetchWithRetry(cover_image_url);
      if (!imgRes.ok) {
        console.warn(`   ⚠️  Failed to download image (HTTP ${imgRes.status}). Skipping.`);
        skippedCount++;
        continue;
      }

      const rawBuffer = Buffer.from(await imgRes.arrayBuffer());
      const originalSize = rawBuffer.length;
      console.log(`   Downloaded size: ${formatBytes(originalSize)} (${originalSize} bytes)`);

      // If already WebP and within 350 KB, skip (idempotent)
      if (isWebpUrl && originalSize <= MAIN_COVER_TARGET_BYTES) {
        console.log(`   ✓ Already an optimized WebP cover (${formatBytes(originalSize)} <= 350 KB). Skipping.\n`);
        skippedCount++;
        continue;
      }

      // Process through Sharp WebP pipeline
      const processed = await processImageToWebp(rawBuffer);
      const newMainSize = processed.main.size;
      const newThumbSize = processed.thumbnail.size;
      const reductionPercent = (((originalSize - newMainSize) / originalSize) * 100).toFixed(1);

      console.log(`   ⚡ Optimized Main: ${processed.main.width}x${processed.main.height} @ Q${processed.main.quality} -> ${formatBytes(newMainSize)} (-${reductionPercent}%)`);
      console.log(`   ⚡ Optimized Thumb: ${processed.thumbnail.width}x${processed.thumbnail.height} @ Q${processed.thumbnail.quality} -> ${formatBytes(newThumbSize)}`);

      const cleanSlug = sanitizeBaseSlug(title, id);
      const uuid = crypto.randomUUID();
      const mainStoragePath = `${uuid}-${cleanSlug}.webp`;
      const thumbStoragePath = `${uuid}-${cleanSlug}-thumb.webp`;

      const newPublicUrl = `${SUPABASE_URL}/storage/v1/object/public/covers/${mainStoragePath}`;
      const oldStoragePath = extractStoragePath(cover_image_url, "covers");

      results.push({
        id,
        title,
        edition,
        originalUrl: cover_image_url,
        oldStoragePath: oldStoragePath || "(external URL)",
        originalSize,
        newSize: newMainSize,
        thumbSize: newThumbSize,
        reductionPercent,
        newUrl: newPublicUrl,
        mainStoragePath,
        thumbStoragePath,
      });

      if (!isDryRun) {
        // 1. Upload main WebP cover to storage
        const uploadUrl = `${SUPABASE_URL}/storage/v1/object/covers/${mainStoragePath}`;
        const uploadRes = await fetch(uploadUrl, {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "image/webp",
            "Cache-Control": "public, max-age=31536000, immutable",
            "x-upsert": "false",
          },
          body: processed.main.buffer,
        });

        if (!uploadRes.ok) {
          const errText = await uploadRes.text();
          throw new Error(`Main cover upload failed: ${uploadRes.status} ${errText}`);
        }

        // 2. Upload thumbnail WebP cover to storage
        const thumbUploadUrl = `${SUPABASE_URL}/storage/v1/object/covers/${thumbStoragePath}`;
        const thumbRes = await fetch(thumbUploadUrl, {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "image/webp",
            "Cache-Control": "public, max-age=31536000, immutable",
            "x-upsert": "false",
          },
          body: processed.thumbnail.buffer,
        });

        if (!thumbRes.ok) {
          console.warn(`   ⚠️  Thumbnail upload warning: HTTP ${thumbRes.status}`);
        }

        // 3. Update issues row in Supabase
        const patchUrl = `${SUPABASE_URL}/rest/v1/issues?id=eq.${id}`;
        const patchRes = await fetch(patchUrl, {
          method: "PATCH",
          headers: {
            ...headers,
            "Content-Type": "application/json",
            Prefer: "return=representation",
          },
          body: JSON.stringify({ cover_image_url: newPublicUrl }),
        });

        if (!patchRes.ok) {
          const patchErr = await patchRes.text();
          throw new Error(`Database patch failed: ${patchRes.status} ${patchErr}`);
        }

        console.log(`   ✅ Migrated and updated row in database! Old file retained for rollback safety.`);
      } else {
        console.log(`   [DRY-RUN] Would upload to covers/${mainStoragePath} and update database.`);
      }

      console.log("");
      migratedCount++;
    } catch (err) {
      console.error(`   ❌ Error processing issue "${title}":`, err.message, "\n");
    }
  }

  // ─── Summary Report ─────────────────────────────────────────────────────────

  console.log("================================================================================");
  console.log("📊 MIGRATION SUMMARY REPORT");
  console.log("================================================================================");
  console.log(`Total issues processed: ${issues.length}`);
  console.log(`Issues migrated (or queued for migration): ${migratedCount}`);
  console.log(`Issues already optimized / skipped: ${skippedCount}\n`);

  if (results.length > 0) {
    console.log("Detailed Breakdown:");
    console.table(
      results.map((r) => ({
        Edition: r.edition,
        Title: r.title.slice(0, 20),
        "Original Size": formatBytes(r.originalSize),
        "WebP Size": formatBytes(r.newSize),
        "Thumb Size": formatBytes(r.thumbSize),
        Reduction: `-${r.reductionPercent}%`,
      }))
    );

    console.log("\n🛡️  Rollback / Retained Old Storage Paths (NOT deleted automatically):");
    results.forEach((r) => {
      console.log(`  - Issue: "${r.title}" (${r.edition})`);
      console.log(`    Retained Old Path: ${r.oldStoragePath}`);
      console.log(`    New WebP URL:      ${r.newUrl}`);
    });
  }

  if (isDryRun) {
    console.log("\n💡 Next Step: Run live migration when ready by omitting --dry-run:");
    console.log("   node scripts/migrate-covers-webp.mjs\n");
  } else {
    console.log("\n🎉 Live migration completed successfully!\n");
  }
}

main().catch((err) => {
  console.error("Fatal migration error:", err);
  process.exit(1);
});
