// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Writes src/lib/shareImages.json: for every page image used as og:image
// (project and post images, from src/lib/seoRoutes.js), the share file and its
// size. seo.js reads it, so the prerendered head (scripts/route-heads.js) and
// the client (useSEO) emit the same og:image, og:image:width and :height.
// The share file is the 1200px original-format variant from
// generate-image-variants.js when it exists, else the image itself.
// Runs in `npm run build` after the variants; `--check` fails if it is stale.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { SITE_URL } from '../src/lib/seo.js'
import { allRouteSeo } from '../src/lib/seoRoutes.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')
const outPath = path.join(root, 'src', 'lib', 'shareImages.json')
const check = process.argv.includes('--check')

const sources = new Set()
for (const [, seo] of allRouteSeo()) {
    const source = seo.ogImage?.source
    if (source?.startsWith(`${SITE_URL}/images/`)) sources.add(source.slice(SITE_URL.length))
}

const entries = {}
for (const source of [...sources].sort()) {
    const file = path.join(publicDir, decodeURIComponent(source))
    if (!fs.existsSync(file)) throw new Error(`share-images: ${source} is not in public/`)
    const variant = source.replace(/\.(png|jpe?g)$/i, '-1200.$1')
    const chosen = variant !== source && fs.existsSync(path.join(publicDir, decodeURIComponent(variant))) ? variant : source
    const { width, height } = await sharp(path.join(publicDir, decodeURIComponent(chosen))).metadata()
    entries[source] = { url: chosen, width, height }
}

const json = `${JSON.stringify(entries, null, 2)}\n`
if (check) {
    const current = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : ''
    if (current.replace(/\r\n/g, '\n') !== json) {
        console.error('share-images: src/lib/shareImages.json is stale; run `node scripts/share-images.mjs`')
        process.exit(1)
    }
    console.log(`share-images: ${Object.keys(entries).length} entries up to date`)
} else {
    fs.writeFileSync(outPath, json)
    console.log(`share-images: wrote ${Object.keys(entries).length} entries to src/lib/shareImages.json`)
}
