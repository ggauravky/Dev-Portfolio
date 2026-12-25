// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The share images. Every public page has its own (D-234, scripts/og/covers.mjs);
// Home and the private pages use the portrait cover (D-186).
//
//   npm run og:render                 render scripts/og/template.mjs in local
//                                     Chrome → public/og/portfolio-<hash8>.jpg and
//                                     public/og/<version>/<page>.jpg
//   node scripts/og-image.mjs --check (in `npm run build`, no Chrome) fails
//                                     when the template changed or the file
//                                     is missing
//
// The file is named by its bytes, so a new image is a new URL and the old one stays: images are
// served `immutable` for a year (vercel.json) and platforms cache per URL.
// src/lib/ogImage.json records { url, alt, input, bytes, pages }; `input` hashes
// the template, and `pages` the page covers' text too (it is their folder name),
// so --check knows when either is stale. 1200×630 JPEG (mozjpeg, 4:4:4
// chroma so small type stays crisp), ≤ 200 KB.

import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')
const outDir = path.join(publicDir, 'og')
const manifestPath = path.join(root, 'src', 'lib', 'ogImage.json')
const templatePath = path.join(root, 'scripts', 'og', 'template.mjs')
const MAX_BYTES = 200 * 1024
const args = process.argv.slice(2)

const { coverHtml, pageCoverHtml, ALT, FONTS, PHOTO } = await import(pathToFileURL(templatePath).href)
const assetName = (bytes) => `portfolio-${crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.jpg`
const input = (() => {
    const template = fs.readFileSync(templatePath, 'utf8').replace(/\r\n/g, '\n')
    const h = crypto.createHash('sha256').update(template)
    for (const f of [PHOTO, ...Object.values(FONTS).map((name) => `fonts/${name}`)]) h.update(fs.readFileSync(path.join(publicDir, f)))
    return h.digest('hex').slice(0, 16)
})()
const { covers } = await import('./og/covers.mjs')
const pageCovers = covers().map(({ file, ...cover }) => ({ name: path.basename(file), ...cover }))
const pagesVersion = crypto.createHash('sha256').update(input + JSON.stringify(pageCovers)).digest('hex').slice(0, 8)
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
        : manifest.pages !== pagesVersion ? 'a page title or summary changed since its image was rendered'
        : pageCovers.some(({ name }) => !fs.existsSync(path.join(outDir, pagesVersion, name))) ? 'a page has no share image'
        : null
    if (problem) {
        console.error(`og-image: ${problem}; run \`npm run og:render\` (needs local Chrome)`)
        process.exit(1)
    }
    console.log(`og-image: ${manifest.url} and ${pageCovers.length} page images up to date`)
    process.exit(0)
}

const sharp = (await import('sharp')).default
const { launchChrome } = await import('./chrome.mjs')

/** Render the cover to a JPEG buffer. */
async function render(page, tmp, html) {
    const file = path.join(tmp, 'cover.html')
    fs.writeFileSync(file, html)
    const loaded = page.once('Page.loadEventFired', 20000)
    await page.send('Page.navigate', { url: pathToFileURL(file).href })
    await loaded
    const fonts = await page.evaluate(`document.fonts.ready
        .then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
        .then(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))`)
    for (const family of Object.keys(FONTS)) {
        if (!fonts.includes(family)) throw new Error(`og-image: ${family} did not load (${fonts.join(', ')})`)
    }
    const { data } = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } })
    // Nothing may be cut: two lines at most for the title and the line, and one for the address.
    const cut = await page.evaluate(`(() => {
        const at = (q) => document.querySelector(q)
        const box = (q) => at(q)?.getBoundingClientRect()
        const lines = (q) => at(q) ? Math.round(at(q).offsetHeight / parseFloat(getComputedStyle(at(q)).lineHeight)) : 0
        const wide = [...document.querySelectorAll('h1, .line, .role, .foot')].some((e) => e.scrollWidth > e.clientWidth)
        const above = box('.who') || box('.photo'), foot = box('.foot'), last = box('.line') || box('.role') || box('h1')
        return lines('h1') > 2 || lines('.line') > 2 || lines('.role') > 2 || wide
            || box('h1').top < above.bottom + 16 || last.bottom > foot.top - 8 || foot.bottom > 600
    })()`)
    if (cut) throw new Error(`og-image: the text does not fit: ${await page.evaluate(`document.querySelector('h1').textContent`)}`)
    let quality = 90
    let jpeg
    do {
        jpeg = await sharp(Buffer.from(data, 'base64')).jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer()
        quality -= 4
    } while (jpeg.length > MAX_BYTES && quality >= 66)
    return jpeg
}

const browser = await launchChrome({ tool: 'og-image', windowSize: '1200,630', args: ['--allow-file-access-from-files', '--hide-scrollbars', '--force-color-profile=srgb'] })
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'og-image-'))
try {
    await browser.page.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false })
    const jpeg = await render(browser.page, tmp, coverHtml(publicDir))
    if (jpeg.length > MAX_BYTES) throw new Error('og-image: the rendered JPEG exceeds 200 KiB')
    const name = assetName(jpeg)
    fs.mkdirSync(outDir, { recursive: true })
    // Publish one current URL in the manifest. Older URLs may still be cached.
    fs.writeFileSync(path.join(outDir, name), jpeg)
    fs.writeFileSync(manifestPath, `${JSON.stringify({ url: `/og/${name}`, alt: ALT, input, bytes: jpeg.length, pages: pagesVersion }, null, 2)}\n`)
    console.log(`og-image: /og/${name} (${Math.round(jpeg.length / 1024)} KB)`)

    const folder = path.join(outDir, pagesVersion)
    fs.mkdirSync(folder, { recursive: true })
    let total = 0
    for (const cover of pageCovers) {
        const image = await render(browser.page, tmp, pageCoverHtml(publicDir, cover))
        fs.writeFileSync(path.join(folder, cover.name), image)
        total += image.length
    }
    // Earlier folders stay: links shared before still ask for their images (D-252).
    console.log(`og-image: ${pageCovers.length} page images in /og/${pagesVersion} (${Math.round(total / 1024)} KB)`)
} finally {
    await browser.close()
    fs.rmSync(tmp, { recursive: true, force: true })
}
