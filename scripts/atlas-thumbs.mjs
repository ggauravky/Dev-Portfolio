// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Atlas thumbnails (D-181). Doorway marks and list rows show each item at
// 42-56 CSS px; they used to download the 480px preview (7-29 KB each). This
// cuts one 192x136 WebP per item (3x a 56px row on high-DPI screens, 4.5x a
// 42px mark) from the item's own preview image, top-anchored like the tiles.
// Runs in `npm run build` after generate-image-variants (the 480 sources).
// Skips files that are newer than their source; `--check` only verifies.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { getAtlas, thumbPath } from '../src/lib/atlas.js'

const PUBLIC = path.resolve('public')
const SIZE = { width: 192, height: 136 }
const check = process.argv.includes('--check')

const atlas = getAtlas()
const items = [...atlas.collections.flatMap((c) => c.items), ...atlas.bridges]
const seen = new Set()
let made = 0
const missing = []

for (const item of items) {
    if (!item.image || !item.thumb || seen.has(item.thumb)) continue
    seen.add(item.thumb)
    const src = path.join(PUBLIC, item.image)
    const out = path.join(PUBLIC, item.thumb)
    if (item.thumb !== thumbPath(item.key)) throw new Error(`${item.key}: unexpected thumb path ${item.thumb}`)
    if (!fs.existsSync(src)) { missing.push(`${item.key}: source ${item.image} missing`); continue }
    const fresh = fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs
    if (fresh) continue
    if (check) { missing.push(`${item.key}: ${item.thumb} is missing or older than ${item.image}`); continue }
    fs.mkdirSync(path.dirname(out), { recursive: true })
    await sharp(src).resize({ ...SIZE, fit: 'cover', position: 'top' }).webp({ quality: 78, effort: 6 }).toFile(out)
    made++
}

if (missing.length) {
    console.error(`atlas-thumbs: ${missing.length} problem(s)\n  ${missing.join('\n  ')}`)
    process.exit(1)
}
console.log(`atlas-thumbs: ${seen.size} thumbnail(s) ok${made ? `, ${made} written` : ''}`)
