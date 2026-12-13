// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The universal share image (D-186): every page's og:image and twitter:image.
// Pages differ only in their title and description; the picture is the same.
//
//   npm run og:render                 render scripts/og/template.mjs in local
//                                     Chrome → public/og/portfolio-<hash8>.jpg
//   node scripts/og-image.mjs --check (in `npm run build`, no Chrome) fails
//                                     when the template changed or the file
//                                     is missing
//   node scripts/og-image.mjs --explore <dir>
//                                     render every composition in the
//                                     template to <dir> for review
//
// The file is named by its bytes, so a new image is a new URL: images are
// served `immutable` for a year (vercel.json) and platforms cache per URL.
// src/lib/ogImage.json records { url, alt, input, bytes }; `input` hashes the
// template, so --check knows when it is stale. 1200×630 JPEG (mozjpeg, 4:4:4
// chroma so small type stays crisp), ≤ 200 KB.

import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { ARCH_PATH } from '../src/lib/arch.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')
const outDir = path.join(publicDir, 'og')
const manifestPath = path.join(root, 'src', 'lib', 'ogImage.json')
const templatePath = path.join(root, 'scripts', 'og', 'template.mjs')
const MAX_BYTES = 200 * 1024
const args = process.argv.slice(2)

const { coverHtml, ALT, CHOSEN, VARIANTS } = await import(pathToFileURL(templatePath).href)
const fontFiles = ['fraunces-var.woff2', 'fraunces-italic-sub.woff2', 'geist-var.woff2', 'geist-mono-var.woff2']
const assetName = (bytes) => `portfolio-${crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.jpg`
const input = (() => {
    const template = fs.readFileSync(templatePath, 'utf8').replace(/\r\n/g, '\n')
    const h = crypto.createHash('sha256').update(template).update(ARCH_PATH).update(ALT).update(CHOSEN)
    for (const f of fontFiles) h.update(fs.readFileSync(path.join(publicDir, 'fonts', f)))
    return h.digest('hex').slice(0, 16)
})()
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : null

if (args.includes('--check')) {
    const imagePath = /^\/og\/portfolio-[a-f0-9]{8}\.jpg$/.test(manifest?.url)
        ? path.join(publicDir, manifest.url)
        : null
    const bytes = imagePath && fs.existsSync(imagePath) ? fs.readFileSync(imagePath) : null
    const problem = !manifest ? 'src/lib/ogImage.json is missing'
        : manifest.input !== input ? 'the artwork or fonts changed since the image was rendered'
        : !bytes ? 'the versioned portfolio JPEG is missing'
        : manifest.url !== `/og/${assetName(bytes)}` ? 'the image bytes do not match its versioned filename'
        : manifest.bytes !== bytes.length || bytes.length > MAX_BYTES ? 'the image size is invalid'
        : manifest.alt !== ALT ? 'the alt text changed'
        : null
    if (problem) {
        console.error(`og-image: ${problem}; run \`npm run og:render\` (needs local Chrome)`)
        process.exit(1)
    }
    console.log(`og-image: ${manifest.url} up to date (${Math.round(manifest.bytes / 1024)} KB)`)
    process.exit(0)
}

const sharp = (await import('sharp')).default
const { launchChrome } = await import('./chrome.mjs')

/** Render one composition to a JPEG buffer. */
async function render(page, tmp, variant) {
    const file = path.join(tmp, `${variant}.html`)
    fs.writeFileSync(file, coverHtml(publicDir, variant))
    const loaded = page.once('Page.loadEventFired', 20000)
    await page.send('Page.navigate', { url: pathToFileURL(file).href })
    await loaded
    const fonts = await page.evaluate(`document.fonts.ready
        .then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
        .then(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))`)
    for (const family of variant === CHOSEN ? ['Fraunces', 'Geist', 'Geist Mono'] : ['Fraunces', 'Geist Mono']) {
        if (!fonts.includes(family)) throw new Error(`og-image: ${family} did not load (${fonts.join(', ')})`)
    }
    const { data } = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } })
    let quality = 90
    let jpeg
    do {
        jpeg = await sharp(Buffer.from(data, 'base64')).jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer()
        quality -= 4
    } while (jpeg.length > MAX_BYTES && quality >= 66)
    return jpeg
}

const exploreAt = args.indexOf('--explore')
const browser = await launchChrome({ tool: 'og-image', windowSize: '1200,630', args: ['--allow-file-access-from-files', '--hide-scrollbars', '--force-color-profile=srgb'] })
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'og-image-'))
try {
    await browser.page.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false })
    if (exploreAt >= 0) {
        const dir = path.resolve(args[exploreAt + 1] || path.join(os.tmpdir(), 'og-explore'))
        fs.mkdirSync(dir, { recursive: true })
        for (const variant of Object.keys(VARIANTS)) {
            const jpeg = await render(browser.page, tmp, variant)
            fs.writeFileSync(path.join(dir, `${variant}.jpg`), jpeg)
            console.log(`og-image: ${variant} → ${path.join(dir, `${variant}.jpg`)} (${Math.round(jpeg.length / 1024)} KB)`)
        }
    } else {
        const jpeg = await render(browser.page, tmp, CHOSEN)
        if (jpeg.length > MAX_BYTES) throw new Error('og-image: the rendered JPEG exceeds 200 KiB')
        const name = assetName(jpeg)
        fs.mkdirSync(outDir, { recursive: true })
        // Publish one current URL in the manifest. Older URLs may still be cached.
        fs.writeFileSync(path.join(outDir, name), jpeg)
        fs.writeFileSync(manifestPath, `${JSON.stringify({ url: `/og/${name}`, alt: ALT, input, bytes: jpeg.length }, null, 2)}\n`)
        console.log(`og-image: /og/${name} (${Math.round(jpeg.length / 1024)} KB)`)
    }
} finally {
    await browser.close()
    fs.rmSync(tmp, { recursive: true, force: true })
}
