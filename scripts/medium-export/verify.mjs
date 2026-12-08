// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Checks a Medium export against its source JSON (local only):
//
//   npm run verify:medium -- <slug>
//
// Loads exports/medium/<slug>/preview.html and article.html in headless Chrome
// and diffs them against src/data/blogs/<slug>.json: every title, paragraph,
// list item, note, metric, table caption/column/cell, image alt/caption/credit/
// source link, reference (title, publisher, URL) and the disclaimer must be in
// the article, every image must decode, and the element counts must match. The
// Markdown backup, metadata.json and the image files are checked too.
// Exits 1 on any missing text or image.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { launchChrome } from './chrome.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const slug = process.argv.slice(2).find((a) => !a.startsWith('--'))
if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    console.error('Usage: npm run verify:medium -- <slug>')
    process.exit(1)
}
const outDir = path.join(root, 'exports/medium', slug)
const article = JSON.parse(fs.readFileSync(path.join(root, 'src/data/blogs', `${slug}.json`), 'utf8'))
if (!fs.existsSync(path.join(outDir, 'preview.html'))) {
    console.error(`verify-medium: no export at ${path.relative(root, outDir)}; run npm run export:medium -- ${slug}`)
    process.exit(1)
}

const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const imagesById = new Map(article.images.map((img) => [img.id, img]))
const blocks = article.sections.flatMap((s) => s.blocks)

// ---------- expectations from the JSON ----------
const texts = [] // [label, text]
const add = (label, value) => { if (value !== undefined && value !== null && value !== '') texts.push([label, norm(value)]) }
add('title', article.title)
add('subtitle', article.subtitle)
article.sections.forEach((section, si) => {
    add(`section ${si + 1} title`, section.title)
    section.blocks.forEach((b, bi) => {
        const at = `section ${si + 1} block ${bi + 1} (${b.type})`
        if (b.type === 'paragraph' || b.type === 'subheading') add(at, b.text)
        if (b.type === 'list') b.items.forEach((item, i) => add(`${at} item ${i + 1}`, item))
        if (b.type === 'note') { add(`${at} title`, b.title); add(at, b.text) }
        if (b.type === 'metric') { add(`${at} label`, b.label); add(`${at} value`, b.value); add(`${at} context`, b.context) }
        if (b.type === 'table') {
            add(`${at} caption`, b.caption)
            b.columns.forEach((c, i) => add(`${at} column ${i + 1}`, c))
            b.rows.forEach((row, r) => row.forEach((cell, c) => add(`${at} cell ${r + 1}.${c + 1}`, cell)))
        }
    })
})
const shownImages = [
    imagesById.get(article.coverImageId),
    ...blocks.filter((b) => b.type === 'image' && b.imageId !== article.coverImageId).map((b) => imagesById.get(b.imageId)),
].filter(Boolean)
shownImages.forEach((img) => { add(`image ${img.id} caption`, img.caption); add(`image ${img.id} credit`, img.credit) })
article.references.forEach((r, i) => { add(`reference ${i + 1} title`, r.title); add(`reference ${i + 1} publisher`, r.publisher) })
add('disclaimer', article.disclaimer)

const tables = blocks.filter((b) => b.type === 'table')
const expected = {
    h1: 1,
    h2: article.sections.length + 1, // + "Sources and further reading"
    h3: blocks.filter((b) => b.type === 'subheading').length,
    figures: shownImages.length + tables.length,
    tables: tables.length,
    tableRows: tables.reduce((n, t) => n + t.rows.length, 0),
    blockquotes: blocks.filter((b) => b.type === 'note' || b.type === 'metric').length,
    lists: blocks.filter((b) => b.type === 'list').length + tables.length + 1, // + table text lists + references
    references: article.references.length,
}
const expectedAlts = [...shownImages.map((img) => img.alt), ...tables.map((t) => `Table: ${t.caption}.`)]
const expectedLinks = [...article.references.map((r) => r.url), ...shownImages.map((img) => img.sourceUrl)]

// ---------- read the export in Chrome ----------
const probe = `(() => {
  const root = document.querySelector('#medium-article') || document.querySelector('article')
  const imgs = [...root.querySelectorAll('img')]
  return Promise.all(imgs.map((img) => img.decode().then(() => true, () => false))).then((decoded) => ({
    text: root.textContent,
    counts: {
      h1: root.querySelectorAll('h1').length,
      h2: root.querySelectorAll('h2').length,
      h3: root.querySelectorAll('h3').length,
      figures: root.querySelectorAll('figure').length,
      tables: root.querySelectorAll('figure[data-kind="table"]').length,
      tableRows: [...root.querySelectorAll('ul[data-table-text]')].reduce((n, ul) => n + ul.children.length, 0),
      blockquotes: root.querySelectorAll('blockquote').length,
      lists: root.querySelectorAll('ul, ol').length,
      references: root.querySelector('h2:last-of-type + ol')?.children.length ?? 0,
    },
    images: imgs.map((img, i) => ({ alt: img.alt, file: img.dataset.file, ok: decoded[i] && img.naturalWidth > 0, w: img.naturalWidth })),
    links: [...root.querySelectorAll('a[href]')].map((a) => a.href),
    hasCopyButton: !!document.querySelector('#copy'),
  }))
})()`

const failures = []
const fail = (msg) => failures.push(msg)
const { page, close } = await launchChrome()
const results = {}
try {
    for (const file of ['preview.html', 'article.html']) {
        await page.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false })
        await page.goto(pathToFileURL(path.join(outDir, file)).href)
        results[file] = await page.evaluate(probe)
    }
} finally {
    await close()
}

for (const [file, res] of Object.entries(results)) {
    const text = norm(res.text)
    const missing = texts.filter(([, t]) => !text.includes(t))
    missing.forEach(([label, t]) => fail(`${file}: missing ${label}: "${t.slice(0, 90)}"`))
    for (const [key, want] of Object.entries(expected)) {
        if (res.counts[key] !== want) fail(`${file}: ${key} count ${res.counts[key]}, expected ${want}`)
    }
    res.images.filter((img) => !img.ok).forEach((img) => fail(`${file}: image did not load: ${img.file}`))
    expectedAlts.forEach((alt) => { if (!res.images.some((img) => norm(img.alt).startsWith(norm(alt)))) fail(`${file}: no image with alt "${alt.slice(0, 60)}"`) })
    expectedLinks.forEach((url) => { if (!res.links.includes(new URL(url).href)) fail(`${file}: missing link ${url}`) })
    if (file === 'preview.html' && !res.hasCopyButton) fail('preview.html: no "Copy for Medium" button')
    console.log(`  ${file.padEnd(13)} ${texts.length - missing.length}/${texts.length} text fragments, ${res.images.filter((i) => i.ok).length}/${expected.figures} images decoded, ${res.links.length} links`)
}

// ---------- Markdown, metadata, files ----------
const md = fs.readFileSync(path.join(outDir, 'article.md'), 'utf8')
const mdText = norm(md.replace(/\\([\\`*_[\]<>|])/g, '$1'))
const mdMissing = texts.filter(([, t]) => !mdText.includes(t))
mdMissing.forEach(([label, t]) => fail(`article.md: missing ${label}: "${t.slice(0, 90)}"`))
const mdImages = [...md.matchAll(/!\[[^\]]*\]\((images\/[^)]+)\)/g)].map((m) => m[1])
if (mdImages.length !== expected.figures) fail(`article.md: ${mdImages.length} images, expected ${expected.figures}`)
const mdTables = (md.match(/^\|(?: --- \|)+$/gm) || []).length
if (mdTables !== tables.length) fail(`article.md: ${mdTables} GFM tables, expected ${tables.length}`)
expectedLinks.forEach((url) => { if (!md.includes(`](${url})`)) fail(`article.md: missing link ${url}`) })
console.log(`  article.md    ${texts.length - mdMissing.length}/${texts.length} text fragments, ${mdImages.length} images, ${mdTables} tables`)

const meta = JSON.parse(fs.readFileSync(path.join(outDir, 'metadata.json'), 'utf8'))
for (const key of ['seoTitle', 'seoDescription', 'canonicalUrl', 'tags', 'mediumTopics']) if (!meta[key] || !meta[key].length) fail(`metadata.json: no ${key}`)
if (meta.canonicalUrl !== `https://ggauravky.vercel.app/blog/${slug}`) fail(`metadata.json: canonical ${meta.canonicalUrl}`)
if (JSON.stringify(meta.tags) !== JSON.stringify(article.tags)) fail('metadata.json: tags differ from the article')
if (meta.mediumTopics.length > 5) fail('metadata.json: more than 5 Medium topics')
if (meta.images.length !== expected.figures) fail(`metadata.json: ${meta.images.length} images, expected ${expected.figures}`)
for (const img of meta.images) {
    const file = path.join(outDir, img.file)
    if (!fs.existsSync(file) || fs.statSync(file).size === 0) fail(`missing image file ${img.file}`)
    if (img.kind !== 'photo' && img.width !== img.cssWidth * meta.imageScale) fail(`${img.file}: ${img.width}px wide, expected ${img.cssWidth} x ${meta.imageScale}`)
    if (img.kind !== 'photo' && meta.imageScale < 2) fail(`${img.file}: rendered below 2x`)
}
const onDisk = fs.readdirSync(path.join(outDir, 'images'))
if (onDisk.length !== expected.figures) fail(`images/: ${onDisk.length} files, expected ${expected.figures}`)
console.log(`  images/       ${onDisk.length} files; metadata.json ${meta.mediumTopics.length} topics, canonical ${meta.canonicalUrl}`)

if (failures.length) {
    console.error(`\nverify-medium: ${failures.length} problem(s)`)
    failures.forEach((f) => console.error(`  - ${f}`))
    process.exit(1)
}
console.log(`verify-medium: ${slug} OK — 0 missing text, 0 missing images (${texts.length} fragments, ${expected.figures} images, ${expected.tables} tables, ${expected.references} references)`)
