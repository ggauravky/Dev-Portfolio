// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Responsive image variants (D-159). For every source image in TARGET_DIRS:
// - AVIF and WebP at the 480 / 768 / 1200 tiers the site's srcsets use;
// - a tier is only written when it differs from the one below it: a source
//   narrower than a tier ends the list at its own width, so nothing is
//   upscaled and no byte-identical copies are written. The tiers a source
//   does not have are listed in src/lib/imageTiers.json for the srcsets;
// - one original-format (PNG/JPEG) file, -1200, only for images used as an
//   og:image (src/lib/seoRoutes.js): social crawlers want PNG/JPEG. Browsers
//   get AVIF/WebP, and the optimised original is the <img> fallback.
//
// Deterministic and incremental: scripts/image-variants.lock.json records a
// hash of each source and of the pipeline settings. A source whose hash,
// settings and outputs all match is skipped, whatever the file timestamps
// (a fresh Git clone on Vercel gives every file the same mtime, which made
// the old mtime check regenerate all ~980 files on every build).
//
//   node scripts/generate-image-variants.js           → update what changed
//   node scripts/generate-image-variants.js --force   → regenerate everything
//   node scripts/generate-image-variants.js --check   → fail if anything is stale
//   --from <dir>  read pixels from a copy of public/images (e.g. the untouched
//                 high-resolution originals) while hashing the files in public/

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { journeyData } from "../src/data/journeyData.js";
import { isBig, stripCopy, stripPhotoOf } from "../src/lib/journey.js";
import { SITE_URL } from "../src/lib/seo.js";
import { allRouteSeo } from "../src/lib/seoRoutes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const PUBLIC_IMAGES_DIR = path.join(ROOT, "public/images");
const LOCK_PATH = path.join(__dirname, "image-variants.lock.json");
const TIERS_PATH = path.join(ROOT, "src/lib/imageTiers.json");

// An article folder is listed here when its photos need variants (the -1200
// file is the og:image, see scripts/share-images.mjs).
const TARGET_DIRS = ["projects", "blogs", "blogs/irctc-tatkal", "journey"];
const WIDTHS = [480, 768, 1200];
const OG_WIDTH = 1200;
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
// Bump when encoder settings change: every source is regenerated once.
const PIPELINE = "2:webp80:avif50:png9-pal90-1mb:jpeg-src";

const args = process.argv.slice(2);
const force = args.includes("--force");
const check = args.includes("--check");
const fromIndex = args.indexOf("--from");
const FROM_DIR = fromIndex >= 0 ? path.resolve(args[fromIndex + 1]) : null;

const VARIANT_RE = /-(\d+)\.(png|jpe?g|webp|avif)$/i;
const isVariantFile = (fileName) => VARIANT_RE.test(fileName);
const toUrl = (file) => `/images/${path.relative(PUBLIC_IMAGES_DIR, file).split(path.sep).join("/")}`;
const sha1 = (buffer) => crypto.createHash("sha1").update(buffer).digest("hex");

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
  return sources.sort();
};

// Images used as an og:image: they keep a PNG/JPEG -1200 file.
const ogSources = () => {
  const set = new Set();
  for (const [, seo] of allRouteSeo()) {
    const source = seo.ogImage?.source;
    if (source?.startsWith(`${SITE_URL}/images/`)) set.add(decodeURIComponent(source.slice(SITE_URL.length)));
  }
  return set;
};

const variantPath = (sourcePath, width, format) => {
  const dir = path.dirname(sourcePath);
  const base = path.basename(sourcePath, path.extname(sourcePath));
  return path.join(dir, `${base}-${width}.${format}`);
};

// 480, then 768 and 1200 only while the source is wider than the tier below.
export const tiersFor = (sourceWidth) => {
  const tiers = [];
  let previous = 0;
  for (const width of WIDTHS) {
    if (sourceWidth && sourceWidth <= previous) break;
    tiers.push(width);
    previous = width;
  }
  return tiers;
};

// The PNG og:image stays within the 1 MB share-image budget checked by
// scripts/seo-check.mjs: a PNG that encodes larger is re-encoded with a
// palette. Same dimensions; screenshots stay visually intact.
const PNG_BUDGET_BYTES = 1024 * 1024;
const writeOriginalFormat = async (pipeline, outPath) => {
  if (/\.png$/i.test(outPath)) {
    let buffer = await pipeline.clone().png({ compressionLevel: 9 }).toBuffer();
    if (buffer.length > PNG_BUDGET_BYTES) {
      buffer = await pipeline.clone().png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 }).toBuffer();
    }
    fs.writeFileSync(outPath, buffer);
    return;
  }
  await pipeline.clone().flatten({ background: "#ffffff" }).jpeg({ quality: 82, mozjpeg: true }).toFile(outPath);
};

const plan = async (sourcePath, og) => {
  const pixelsFrom = FROM_DIR && fs.existsSync(path.join(FROM_DIR, path.relative(PUBLIC_IMAGES_DIR, sourcePath)))
    ? path.join(FROM_DIR, path.relative(PUBLIC_IMAGES_DIR, sourcePath))
    : sourcePath;
  // Tiers follow the optimised file in public/ (what a fresh clone sees), so
  // a run with --from and a run without it plan the same files.
  const meta = await sharp(sourcePath).metadata();
  const width = (meta.orientation || 1) >= 5 ? meta.height : meta.width;
  const tiers = tiersFor(width || 0);
  const ext = path.extname(sourcePath).slice(1).toLowerCase();
  const originalFormat = ext === "jpeg" ? "jpg" : ext;
  const outputs = [];
  for (const tier of tiers) {
    outputs.push({ tier, format: "webp", file: variantPath(sourcePath, tier, "webp") });
    outputs.push({ tier, format: "avif", file: variantPath(sourcePath, tier, "avif") });
    if (og && tier === OG_WIDTH && (originalFormat === "png" || originalFormat === "jpg")) {
      outputs.push({ tier, format: originalFormat, file: variantPath(sourcePath, tier, originalFormat) });
    }
  }
  return { pixelsFrom, tiers, outputs };
};

const generate = async ({ pixelsFrom, outputs }) => {
  for (const tier of [...new Set(outputs.map((o) => o.tier))]) {
    const pipeline = sharp(pixelsFrom).rotate().resize({ width: tier, withoutEnlargement: true, fit: "inside" });
    for (const output of outputs.filter((o) => o.tier === tier)) {
      if (output.format === "webp") await pipeline.clone().webp({ quality: 80 }).toFile(output.file);
      else if (output.format === "avif") await pipeline.clone().avif({ quality: 50 }).toFile(output.file);
      else await writeOriginalFormat(pipeline, output.file);
    }
  }
};

// Variant files that no source plans any more (an old PNG/JPEG tier, a tier
// that was an upscaled copy, the variants of a removed source).
const orphanVariants = (planned) => {
  const orphans = [];
  for (const dir of TARGET_DIRS) {
    const fullDir = path.join(PUBLIC_IMAGES_DIR, dir);
    if (!fs.existsSync(fullDir)) continue;
    for (const fileName of fs.readdirSync(fullDir)) {
      const match = fileName.match(VARIANT_RE);
      if (!match || !WIDTHS.includes(Number(match[1]))) continue;
      const full = path.join(fullDir, fileName);
      if (!planned.has(full)) orphans.push(full);
    }
  }
  return orphans;
};

// The small squares in the Journey page's strip (D-251), beside their photo.
const stripFiles = () => journeyData.filter(isBig).map(stripPhotoOf)
  .map((src) => [src, stripCopy(src)].map((url) => path.join(ROOT, "public", url)));
const makeStrip = async () => {
  for (const [source, out] of stripFiles()) {
    if (!force && fs.existsSync(out)) continue;
    await sharp(source).rotate().resize(96, 96, { fit: "cover" }).webp({ quality: 70 }).toFile(out);
    console.log(`Generated ${toUrl(out)}`);
  }
};

const run = async () => {
  const lock = fs.existsSync(LOCK_PATH) ? JSON.parse(fs.readFileSync(LOCK_PATH, "utf8")) : {};
  const og = ogSources();
  const sources = getSourceFiles();
  const nextLock = {};
  const tiersMap = {};
  const planned = new Set();
  let regenerated = 0;
  const stale = [];

  for (const sourcePath of sources) {
    const url = toUrl(sourcePath);
    const hash = sha1(fs.readFileSync(sourcePath));
    const isOg = og.has(url);
    const job = await plan(sourcePath, isOg);
    const entry = { hash, pipeline: PIPELINE, og: isOg, outputs: job.outputs.map((o) => path.basename(o.file)) };
    job.outputs.forEach((o) => planned.add(o.file));
    if (job.tiers.length !== WIDTHS.length) tiersMap[url] = job.tiers;

    const previous = lock[url];
    const upToDate = !force && previous && previous.hash === hash && previous.pipeline === PIPELINE
      && previous.og === isOg && job.outputs.every((o) => fs.existsSync(o.file))
      && previous.outputs.length === entry.outputs.length;
    nextLock[url] = entry;
    if (upToDate) continue;
    if (check) { stale.push(url); continue; }
    await generate(job);
    regenerated += 1;
    console.log(`Generated ${job.outputs.length} variants for ${url}`);
  }

  if (!check) await makeStrip();
  else stale.push(...stripFiles().filter(([, out]) => !fs.existsSync(out)).map(([, out]) => toUrl(out)));
  const orphans = orphanVariants(planned);
  const tiersJson = `${JSON.stringify(Object.fromEntries(Object.entries(tiersMap).sort()), null, 2)}\n`;
  const lockJson = `${JSON.stringify(Object.fromEntries(Object.entries(nextLock).sort()), null, 2)}\n`;

  if (check) {
    const tiersStale = !fs.existsSync(TIERS_PATH) || fs.readFileSync(TIERS_PATH, "utf8").replace(/\r\n/g, "\n") !== tiersJson;
    if (stale.length || orphans.length || tiersStale) {
      console.error(`image variants are stale: ${stale.length} sources, ${orphans.length} orphan files${tiersStale ? ", imageTiers.json" : ""}. Run \`node scripts/generate-image-variants.js\`.`);
      process.exit(1);
    }
    console.log(`image variants: ${sources.length} sources up to date`);
    return;
  }

  for (const file of orphans) fs.unlinkSync(file);
  fs.writeFileSync(TIERS_PATH, tiersJson);
  fs.writeFileSync(LOCK_PATH, lockJson);
  console.log(`Image variants: ${sources.length} sources, ${regenerated} regenerated, ${sources.length - regenerated} unchanged, ${orphans.length} orphan files removed.`);
};

try {
  await run();
} catch (error) {
  console.error("Failed to generate image variants:", error);
  process.exit(1);
}
