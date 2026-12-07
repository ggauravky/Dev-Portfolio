// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_IMAGES_DIR = path.join(__dirname, "../public/images");
// An article folder is listed here when its photos need variants (the -1200
// file is the og:image, see scripts/share-images.mjs).
const TARGET_DIRS = ["projects", "blogs", "blogs/irctc-tatkal", "journey"];
const WIDTHS = [480, 768, 1200];
const SUPPORTED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif"]);
const ORIGINAL_ONLY_BLOG_IMAGES = new Set([
  "cover.webp",
  "capacity.png",
  "client.png",
  "geospatial.png",
  "matchingengine.png",
  "kringsearch.png",
  "dynamicpricing.png",
]);

const isVariantFile = (fileName) => /-\d+\.(png|jpe?g|webp|avif)$/i.test(fileName);

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const getSourceFiles = () => {
  const sources = [];

  for (const dir of TARGET_DIRS) {
    const fullDir = path.join(PUBLIC_IMAGES_DIR, dir);
    if (!fs.existsSync(fullDir)) continue;

    for (const fileName of fs.readdirSync(fullDir)) {
      const ext = path.extname(fileName).toLowerCase();
      if (dir === "blogs" && ORIGINAL_ONLY_BLOG_IMAGES.has(fileName)) continue;
      if (!SUPPORTED_EXT.has(ext) || isVariantFile(fileName)) continue;
      sources.push(path.join(fullDir, fileName));
    }
  }


  return sources;
};

const buildVariantPath = (sourcePath, width, format) => {
  const dir = path.dirname(sourcePath);
  const base = path.basename(sourcePath, path.extname(sourcePath));
  return path.join(dir, `${base}-${width}.${format}`);
};

// The -1200 original-format variant is also the page's og:image
// (scripts/route-heads.js), so keep PNG variants within the 1 MB share-image
// budget checked by scripts/seo-check.mjs: a PNG that encodes larger is
// re-encoded with a palette. Same dimensions; screenshots stay visually intact.
const PNG_BUDGET_BYTES = 1024 * 1024;

const writeOriginalFormat = async (pipeline, outPath) => {
  if (!/\.png$/i.test(outPath)) return pipeline.clone().toFile(outPath);
  let buffer = await pipeline.clone().png({ compressionLevel: 9 }).toBuffer();
  if (buffer.length > PNG_BUDGET_BYTES) {
    buffer = await pipeline.clone().png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 }).toBuffer();
  }
  fs.writeFileSync(outPath, buffer);
};

const generateForSource = async (sourcePath) => {
  const metadata = await sharp(sourcePath).metadata();
  const originalWidth = metadata.width || 0;
  const ext = path.extname(sourcePath).slice(1).toLowerCase();
  const sourceModifiedAt = fs.statSync(sourcePath).mtimeMs;
  const isJourneyImage = path.dirname(sourcePath) === path.join(PUBLIC_IMAGES_DIR, "journey");
  const widths = isJourneyImage
      ? WIDTHS
      : WIDTHS.filter((width) => !originalWidth || width <= originalWidth);

  if (!widths.length && originalWidth) widths.push(originalWidth);

  let created = 0;

  for (const width of widths) {
    const originalOut = buildVariantPath(sourcePath, width, ext === "jpeg" ? "jpg" : ext);
    const webpOut = buildVariantPath(sourcePath, width, "webp");
    const avifOut = buildVariantPath(sourcePath, width, "avif");
    const outputs = [originalOut, webpOut, avifOut];
    const staleOutputs = outputs.filter((outputPath) => (
      !fs.existsSync(outputPath) || fs.statSync(outputPath).mtimeMs < sourceModifiedAt
    ));

    if (!staleOutputs.length) continue;

    const pipeline = sharp(sourcePath).rotate().resize({
      width,
      withoutEnlargement: true,
      fit: "inside",
    });

    if (staleOutputs.includes(originalOut)) await writeOriginalFormat(pipeline, originalOut);
    if (staleOutputs.includes(webpOut)) {
      await pipeline.clone().webp({ quality: 80 }).toFile(webpOut);
    }
    if (staleOutputs.includes(avifOut)) {
      await pipeline.clone().avif({ quality: 50 }).toFile(avifOut);
    }
    created += staleOutputs.length;
  }

  return created;
};

const run = async () => {
  ensureDir(PUBLIC_IMAGES_DIR);

  const sources = getSourceFiles();
  if (!sources.length) {
    console.log("No source images found for responsive variant generation.");
    return;
  }

  let totalCreated = 0;

  for (const src of sources) {
    const created = await generateForSource(src);
    totalCreated += created;
    console.log(`Generated variants for ${path.relative(PUBLIC_IMAGES_DIR, src)} (${created} files)`);
  }

  console.log(`Responsive image variant generation complete. Files created: ${totalCreated}`);
};

try {
  await run();
} catch (error) {
  console.error("Failed to generate image variants:", error);
  process.exit(1);
}
