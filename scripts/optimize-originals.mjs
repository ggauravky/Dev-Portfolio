// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Shrinks oversized original images in public/images in place (same path,
// same URL, same format family), so every deployment stops carrying camera
// files and 2800px screenshots. The site displays the responsive variants
// (scripts/generate-image-variants.js); an original is only the <img>
// fallback, the Journey "full size" link, the Medium export source and, for a
// few, the og:image. Run it when you add images:
//
//   node scripts/optimize-originals.mjs            → optimise in place
//   node scripts/optimize-originals.mjs --dry-run  → report only
//   node scripts/optimize-originals.mjs --check    → fail if any file needs it
//
// Rules (chosen from a measured trial, see docs/DECISIONS.md D-159):
// - Longest edge capped: Journey photos 1800px, article figures and diagrams
//   2000px, everything else 1600px. Never enlarged.
// - Photos (JPEG): EXIF orientation baked into the pixels, ICC profile kept,
//   other metadata (GPS, camera) dropped; mozjpeg quality 82.
// - PNG: lossless unless a 256-colour palette is at least 15% smaller AND
//   stays >= 44 dB PSNR against the lossless image (text and UI stay crisp).
//   Transparency is kept whenever any pixel is not fully opaque.
// - A ".jpg" that is really a PNG becomes a real JPEG (URL unchanged).
// - A file is only rewritten when the result is at least 10% smaller, so the
//   script is idempotent: a second run changes nothing.
// Originals before this change are in git history (and were backed up outside
// the repo when it was first run).

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const IMAGES = path.join(root, 'public', 'images')
const dryRun = process.argv.includes('--dry-run')
const check = process.argv.includes('--check')

const VARIANT = /-\d+\.(png|jpe?g|webp|avif)$/i
const MIN_GAIN = 0.9 // rewrite only when the new file is <= 90% of the old one
const PALETTE_MIN_PSNR = 44
// JPEGs already within the cap are re-encoded only above this density, so a
// second run never recompresses an already optimised photo.
const JPEG_MAX_BYTES_PER_PIXEL = 0.35

const capFor = (rel) => {
    if (rel.startsWith('journey/')) return 1800
    if (/^blogs\/(?!blog\d+\.)/.test(rel)) return 2000 // article figures and diagrams
    return 1600
}

const listOriginals = () => {
    const out = []
    const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name)
            if (entry.isDirectory()) walk(full)
            else if (/\.(png|jpe?g)$/i.test(entry.name) && !VARIANT.test(entry.name)) out.push(full)
        }
    }
    walk(IMAGES)
    return out.sort()
}

const psnr = async (a, b, width, height) => {
    const [x, y] = await Promise.all([
        sharp(a).flatten({ background: '#ffffff' }).removeAlpha().resize(width, height).raw().toBuffer(),
        sharp(b).flatten({ background: '#ffffff' }).removeAlpha().resize(width, height).raw().toBuffer(),
    ])
    let sum = 0
    for (let i = 0; i < x.length; i += 1) { const d = x[i] - y[i]; sum += d * d }
    const mse = sum / x.length
    return mse === 0 ? 99 : 10 * Math.log10((255 * 255) / mse)
}

const optimise = async (file) => {
    const rel = path.relative(IMAGES, file).split(path.sep).join('/')
    const input = fs.readFileSync(file)
    const meta = await sharp(input).metadata()
    const cap = capFor(rel)
    const oriented = (meta.orientation || 1) >= 5 ? { w: meta.height, h: meta.width } : { w: meta.width, h: meta.height }
    const oversize = Math.max(oriented.w, oriented.h) > cap
    const base = () => sharp(input).rotate().resize({ width: cap, height: cap, fit: 'inside', withoutEnlargement: true }).keepIccProfile()
    const wantsJpeg = /\.jpe?g$/i.test(file)

    let output
    let how
    if (wantsJpeg) {
        const dense = input.length / (oriented.w * oriented.h) > JPEG_MAX_BYTES_PER_PIXEL
        const rotated = (meta.orientation || 1) > 1
        if (meta.format === 'jpeg' && !oversize && !dense && !rotated) return { rel, skipped: 'already optimal', before: input.length }
        output = await base().flatten({ background: '#ffffff' }).jpeg({ quality: meta.format === 'jpeg' ? 82 : 86, mozjpeg: true }).toBuffer()
        how = meta.format === 'jpeg' ? 'jpeg q82' : `${meta.format} → jpeg q86`
    } else {
        const { isOpaque } = await sharp(input).stats()
        const keepAlpha = meta.hasAlpha && !isOpaque
        const pipe = keepAlpha ? base() : base().removeAlpha()
        const lossless = await pipe.clone().png({ compressionLevel: 9, adaptiveFiltering: true, effort: 10 }).toBuffer()
        const palette = await pipe.clone().png({ compressionLevel: 9, palette: true, quality: 90, effort: 10, dither: 1 }).toBuffer()
        output = lossless
        how = `png lossless${keepAlpha ? ' (alpha kept)' : ''}`
        // An image that is already a palette PNG is never quantised again, so
        // repeated runs cannot stack losses.
        const alreadyPalette = Boolean(meta.isPalette || meta.paletteBitDepth)
        if (!alreadyPalette && palette.length <= lossless.length * 0.85) {
            const { width, height } = await sharp(lossless).metadata()
            const score = await psnr(lossless, palette, width, height)
            if (score >= PALETTE_MIN_PSNR) {
                output = palette
                how = `png palette (${score.toFixed(1)} dB)${keepAlpha ? ' (alpha kept)' : ''}`
            }
        }
    }

    if (output.length > input.length * MIN_GAIN) return { rel, skipped: 'no meaningful gain', before: input.length }
    const { width, height } = await sharp(output).metadata()
    if (!dryRun && !check) fs.writeFileSync(file, output)
    return { rel, before: input.length, after: output.length, how, from: `${oriented.w}x${oriented.h}`, to: `${width}x${height}` }
}

const results = []
for (const file of listOriginals()) results.push(await optimise(file))

const mb = (n) => `${(n / 1048576).toFixed(2)} MB`
const changed = results.filter((r) => r.after !== undefined)
for (const r of changed) console.log(`${mb(r.before)} → ${mb(r.after)}  ${r.rel}  ${r.from} → ${r.to}  ${r.how}`)
const before = results.reduce((s, r) => s + r.before, 0)
const after = results.reduce((s, r) => s + (r.after ?? r.before), 0)
console.log(`\n${changed.length} of ${results.length} originals ${dryRun || check ? 'would change' : 'optimised'}: ${mb(before)} → ${mb(after)}`)
if (check && changed.length) {
    console.error('optimize-originals: some originals are oversized; run `node scripts/optimize-originals.mjs`')
    process.exit(1)
}
