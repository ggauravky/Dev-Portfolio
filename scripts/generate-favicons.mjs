// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Favicons and app icons from the owner's portrait (public/images/profile.jpg).
// Run by hand after the portrait changes: `npm run generate:favicons`. The
// outputs are committed, keep their URLs (Google caches favicons by URL), and
// are not rebuilt on every `npm run build`.
//
// The Monograph arch (public/favicon.svg) stays in the site design; it is no
// longer linked as an icon, so it cannot compete with the portrait in Search.

import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pub = (name) => path.join(root, 'public', name)
const SOURCE = pub('images/profile.jpg') // 1122x1402 portrait

// Square head-and-shoulders crop: hair to collar, face centred, with the
// office background as natural padding. Measured on the 1122x1402 source.
const CROP = { left: 141, top: 0, width: 840, height: 840 }

const square = (size) => sharp(SOURCE)
    .extract(CROP)
    .resize(size, size, { kernel: 'lanczos3' })
    // A light sharpen keeps the eyes and jaw readable at 16-48px.
    .sharpen(size <= 48 ? { sigma: 0.6 } : undefined)
    // A photo as truecolour PNG is ~600 KB at 512px; a dithered 256-colour
    // palette is a fraction of that and indistinguishable at icon sizes.
    // The small favicons stay truecolour, where every pixel counts.
    .png(size > 48
        ? { compressionLevel: 9, palette: true, quality: 90, dither: 1, effort: 10 }
        : { compressionLevel: 9 })
    .toBuffer()

const OUTPUTS = [
    ['favicon-16.png', 16],
    ['favicon-32.png', 32],
    ['favicon-48.png', 48],
    ['favicon-96.png', 96],
    ['icon-192.png', 192],
    ['icon-512.png', 512],
    ['apple-touch-icon.png', 180],
]

/** A multi-resolution ICO with PNG-encoded entries (supported since Windows Vista and by every current browser). */
function ico(images) {
    const header = Buffer.alloc(6)
    header.writeUInt16LE(0, 0)
    header.writeUInt16LE(1, 2) // type: icon
    header.writeUInt16LE(images.length, 4)
    const dir = Buffer.alloc(16 * images.length)
    let offset = header.length + dir.length
    images.forEach(({ size, data }, i) => {
        const o = i * 16
        dir.writeUInt8(size >= 256 ? 0 : size, o)
        dir.writeUInt8(size >= 256 ? 0 : size, o + 1)
        dir.writeUInt8(0, o + 2) // palette colours
        dir.writeUInt8(0, o + 3) // reserved
        dir.writeUInt16LE(1, o + 4) // colour planes
        dir.writeUInt16LE(32, o + 6) // bits per pixel
        dir.writeUInt32LE(data.length, o + 8)
        dir.writeUInt32LE(offset, o + 12)
        offset += data.length
    })
    return Buffer.concat([header, dir, ...images.map((img) => img.data)])
}

const written = []
for (const [name, size] of OUTPUTS) {
    const data = await square(size)
    writeFileSync(pub(name), data)
    written.push(`${name} ${size}x${size} ${data.length} B`)
}
const icoData = ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await square(size) }))))
writeFileSync(pub('favicon.ico'), icoData)
written.push(`favicon.ico 16+32+48 ${icoData.length} B`)
console.log(written.join('\n'))
