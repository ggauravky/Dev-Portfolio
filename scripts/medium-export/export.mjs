// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Medium export for one Engineering Notes article (local only; see
// docs/medium-export.md). Usage:
//
//   npm run export:medium -- <slug> [--scale=2|3]
//
// Reads src/data/blogs/<slug>.json (the structured source of truth) and writes
// exports/medium/<slug>/ (gitignored):
//   article.html    clean, Medium-compatible rich-text HTML (relative image paths)
//   preview.html    standalone page (images embedded) with a "Copy for Medium" button
//   article.md      Markdown backup, tables as real GFM tables
//   metadata.json   SEO title, description, topics/tags, canonical URL, image list
//   upload-checklist.md  every image in order, with the alt text and caption to set
//   images/         every image as its own file: SVG diagrams and tables as PNG at
//                   --scale (default 2), photographs as the original files
//
// Block types handled are the ones src/components/blog/StructuredArticleContent.jsx
// renders: paragraph, list, subheading, metric, note, table, image. Any other type
// stops the export, so new block types are never silently dropped.
// This file and its helpers live in scripts/ and are never imported by src/.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { getBlogBySlug } from '../../src/data/blogsData.js'
import { blogSeo, SITE_URL } from '../../src/lib/seo.js'
import { capture, launchChrome } from './chrome.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const KNOWN_BLOCKS = new Set(['paragraph', 'list', 'subheading', 'metric', 'note', 'table', 'image'])
const MEDIUM_MAX_TOPICS = 5

// Diagram palette, read from the article SVGs, so table images match the diagrams.
const PALETTE = { bg: '#0E0D0B', zone: '#13120F', rule: '#2A2824', ruleStrong: '#5A564E', text: '#EDEAE3', muted: '#9C978C' }

// ---------- arguments ----------
const args = process.argv.slice(2)
const slug = args.find((a) => !a.startsWith('--'))
const scaleArg = args.find((a) => a.startsWith('--scale='))
const scale = scaleArg ? Number(scaleArg.split('=')[1]) : 2
if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    console.error('Usage: npm run export:medium -- <slug> [--scale=2|3]')
    process.exit(1)
}
if (![1, 2, 3].includes(scale)) {
    console.error('medium-export: --scale must be 1, 2 or 3')
    process.exit(1)
}

const sourceFile = path.join(root, 'src/data/blogs', `${slug}.json`)
if (!fs.existsSync(sourceFile)) {
    console.error(`medium-export: no structured article at src/data/blogs/${slug}.json`)
    process.exit(1)
}
const article = JSON.parse(fs.readFileSync(sourceFile, 'utf8'))
const unknown = article.sections.flatMap((s) => s.blocks).filter((b) => !KNOWN_BLOCKS.has(b.type))
if (unknown.length) {
    console.error(`medium-export: unhandled block type(s): ${[...new Set(unknown.map((b) => b.type))].join(', ')}`)
    process.exit(1)
}
const normalized = getBlogBySlug(slug)
const seo = blogSeo(normalized)

const outDir = path.join(root, 'exports/medium', slug)
const imgDir = path.join(outDir, 'images')
fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(imgDir, { recursive: true })

// ---------- helpers ----------
const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const mdEsc = (s) => String(s ?? '').replace(/([\\`*_[\]<>|])/g, '\\$1')
const mdCell = (s) => mdEsc(s).replace(/\n/g, ' ')
const pad2 = (n) => String(n).padStart(2, '0')
const imagesById = new Map(article.images.map((img) => [img.id, img]))
const publicPath = (src) => path.join(root, 'public', src.replace(/^\//, ''))
const liveUrl = (src) => `${SITE_URL}${src}`

// ---------- plan every image in reading order ----------
// Each figure: { n, kind: 'diagram'|'photo'|'table', file, alt, caption, credit?, sourceUrl?, usageRights?, liveSrc? }
const figures = []
const addFigure = (fig) => {
    fig.n = figures.length + 1
    figures.push(fig)
    return fig
}
const figureForImage = (img) => {
    const ext = path.extname(img.src).toLowerCase()
    const isSvg = ext === '.svg'
    return addFigure({
        kind: isSvg ? 'diagram' : 'photo',
        id: img.id,
        source: publicPath(img.src),
        file: `${pad2(figures.length + 1)}-${img.id}${isSvg ? '.png' : ext}`,
        alt: img.alt,
        caption: img.caption,
        credit: img.credit,
        sourceUrl: img.sourceUrl,
        usageRights: img.usageRights,
        // Photographs are already public on the site; Medium can import them by URL.
        liveSrc: isSvg ? null : liveUrl(img.src),
    })
}

const cover = imagesById.get(article.coverImageId)
const coverFigure = cover ? figureForImage(cover) : null
const blockFigures = new Map()
for (const section of article.sections) {
    let tableIndex = 0
    for (const block of section.blocks) {
        if (block.type === 'image') {
            if (block.imageId === article.coverImageId) continue // the renderer skips it too
            const img = imagesById.get(block.imageId)
            if (!img) throw new Error(`medium-export: image block points at unknown imageId "${block.imageId}"`)
            blockFigures.set(block, figureForImage(img))
        } else if (block.type === 'table') {
            tableIndex += 1
            blockFigures.set(block, addFigure({
                kind: 'table',
                id: `${section.id}-table-${tableIndex}`,
                file: `${pad2(figures.length + 1)}-table-${section.id}${tableIndex > 1 ? `-${tableIndex}` : ''}.png`,
                alt: `Table: ${block.caption}. Columns: ${block.columns.join(', ')}. The full data follows as text.`,
                caption: block.caption,
                table: block,
            }))
        }
    }
}

// ---------- HTML (Medium-compatible: h1/h2/h3, p, strong, em, a, ul/ol, blockquote, figure) ----------
const figcaptionHtml = (fig) => {
    if (fig.kind === 'table') return esc(fig.caption)
    const rights = fig.usageRights === 'unverified' ? ' · Usage rights unverified' : ''
    return `${esc(fig.caption)} Source: <a href="${esc(fig.sourceUrl)}">${esc(fig.credit)}</a>${rights}`
}
const figureHtml = (fig, srcFor) => [
    `<figure data-figure="${fig.n}" data-kind="${fig.kind}">`,
    `<img src="${esc(srcFor(fig))}" alt="${esc(fig.alt)}"${fig.liveSrc ? ` data-live-src="${esc(fig.liveSrc)}"` : ''} data-file="images/${esc(fig.file)}">`,
    `<figcaption>${figcaptionHtml(fig)}</figcaption>`,
    '</figure>',
].join('')

// Medium has no tables: every row becomes a list item that names its columns.
const tableAsTextHtml = (table) => {
    const [, ...rest] = table.columns
    const items = table.rows.map((row) => {
        const [head, ...cells] = row
        const parts = cells.map((cell, i) => `${esc(rest[i])}: ${esc(cell)}`)
        return `<li>${esc(table.columns[0])}: <strong>${esc(head)}</strong>. ${parts.join('; ')}</li>`
    })
    return `<ul data-table-text="${esc(table.caption)}">${items.join('')}</ul>`
}

const blockHtml = (block, srcFor) => {
    switch (block.type) {
        case 'paragraph': return `<p>${esc(block.text)}</p>`
        case 'subheading': return `<h3>${esc(block.text)}</h3>`
        case 'list': {
            const tag = block.ordered ? 'ol' : 'ul'
            return `<${tag}>${block.items.map((item) => `<li>${esc(item)}</li>`).join('')}</${tag}>`
        }
        case 'note': return `<blockquote>${block.title ? `<strong>${esc(block.title)}</strong><br>` : ''}${esc(block.text)}</blockquote>`
        case 'metric': return `<blockquote><strong>${esc(block.label)}</strong><br>${esc(block.value)}${block.context ? `<br>${esc(block.context)}` : ''}</blockquote>`
        case 'table': return `${figureHtml(blockFigures.get(block), srcFor)}${tableAsTextHtml(block)}`
        case 'image': {
            const fig = blockFigures.get(block)
            return fig ? figureHtml(fig, srcFor) : ''
        }
        default: throw new Error(`medium-export: unhandled block type "${block.type}"`)
    }
}

const articleHtml = (srcFor) => [
    `<h1>${esc(article.title)}</h1>`,
    article.subtitle ? `<p><em>${esc(article.subtitle)}</em></p>` : '',
    coverFigure ? figureHtml(coverFigure, srcFor) : '',
    ...article.sections.map((section) => [
        `<h2>${esc(section.title)}</h2>`,
        ...section.blocks.map((block) => blockHtml(block, srcFor)),
    ].join('\n')),
    '<h2>Sources and further reading</h2>',
    `<ol>${article.references.map((r) => `<li><a href="${esc(r.url)}">${esc(r.title)}</a>, ${esc(r.publisher)}</li>`).join('')}</ol>`,
    article.disclaimer ? `<p><em>${esc(article.disclaimer)}</em></p>` : '',
].filter(Boolean).join('\n')

// ---------- Markdown backup ----------
const mdTable = (table) => [
    `| ${table.columns.map(mdCell).join(' | ')} |`,
    `| ${table.columns.map(() => '---').join(' | ')} |`,
    ...table.rows.map((row) => `| ${row.map(mdCell).join(' | ')} |`),
].join('\n')
const mdFigure = (fig) => {
    const caption = fig.kind === 'table'
        ? fig.caption
        : `${fig.caption} Source: [${fig.credit}](${fig.sourceUrl})${fig.usageRights === 'unverified' ? ' · Usage rights unverified' : ''}`
    return `![${mdEsc(fig.alt)}](images/${fig.file})\n*${caption.replace(/\*/g, '\\*')}*`
}
const mdBlock = (block) => {
    switch (block.type) {
        case 'paragraph': return mdEsc(block.text)
        case 'subheading': return `### ${mdEsc(block.text)}`
        case 'list': return block.items.map((item, i) => `${block.ordered ? `${i + 1}.` : '-'} ${mdEsc(item)}`).join('\n')
        case 'note': return [block.title ? `> **${mdEsc(block.title)}**` : null, block.title ? '>' : null, `> ${mdEsc(block.text)}`].filter((l) => l !== null).join('\n')
        case 'metric': return [`> **${mdEsc(block.label)}**`, '>', `> ${mdEsc(block.value)}`, ...(block.context ? ['>', `> ${mdEsc(block.context)}`] : [])].join('\n')
        case 'table': return `${mdFigure(blockFigures.get(block))}\n\n**${mdEsc(block.caption)}**\n\n${mdTable(block)}`
        case 'image': { const fig = blockFigures.get(block); return fig ? mdFigure(fig) : '' }
        default: throw new Error(`medium-export: unhandled block type "${block.type}"`)
    }
}
const markdown = [
    `# ${mdEsc(article.title)}`,
    article.subtitle ? `*${mdEsc(article.subtitle)}*` : '',
    coverFigure ? mdFigure(coverFigure) : '',
    ...article.sections.map((section) => [`## ${mdEsc(section.title)}`, ...section.blocks.map(mdBlock)].filter(Boolean).join('\n\n')),
    '## Sources and further reading',
    article.references.map((r, i) => `${i + 1}. [${mdEsc(r.title)}](${r.url}), ${mdEsc(r.publisher)}`).join('\n'),
    article.disclaimer ? `*${mdEsc(article.disclaimer)}*` : '',
].filter(Boolean).join('\n\n') + '\n'

// ---------- table image page ----------
const geistUrl = pathToFileURL(path.join(root, 'public/fonts/geist-var.woff2')).href
const tablePageHtml = (table) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'Geist';font-weight:100 900;src:url('${geistUrl}') format('woff2')}
html,body{margin:0;background:${PALETTE.bg}}
body{width:960px;box-sizing:border-box;padding:40px 40px 36px;font-family:'Geist','Segoe UI',system-ui,sans-serif;color:${PALETTE.text};-webkit-font-smoothing:antialiased}
.cap{font-size:20px;font-weight:600;margin:0 0 20px;letter-spacing:-0.01em}
table{width:100%;border-collapse:collapse;font-size:15px;line-height:1.45}
thead th{font-size:12.5px;font-weight:500;color:${PALETTE.muted};text-align:left;padding:0 16px 10px 0;border-bottom:1px solid ${PALETTE.ruleStrong};font-family:ui-monospace,Consolas,'Liberation Mono',monospace;letter-spacing:0.02em}
tbody th,tbody td{text-align:left;vertical-align:top;padding:12px 16px 12px 0;border-bottom:1px solid ${PALETTE.rule}}
tbody th{font-weight:600;width:${table.columns.length > 2 ? '28%' : '40%'}}
tbody td{font-weight:400;color:${PALETTE.text}}
tbody td:last-child{color:${table.columns.length > 2 ? PALETTE.muted : PALETTE.text}}
tbody tr:last-child th,tbody tr:last-child td{border-bottom:0}
</style></head><body><p class="cap">${esc(table.caption)}</p><table><thead><tr>${table.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${table.rows.map((row) => `<tr>${row.map((cell, i) => (i === 0 ? `<th scope="row">${esc(cell)}</th>` : `<td>${esc(cell)}</td>`)).join('')}</tr>`).join('')}</tbody></table></body></html>`

// ---------- render images ----------
const tmpDir = path.join(outDir, '.tmp')
fs.mkdirSync(tmpDir, { recursive: true })
const { page, close } = await launchChrome()
try {
    for (const fig of figures) {
        const target = path.join(imgDir, fig.file)
        if (fig.kind === 'photo') {
            fs.copyFileSync(fig.source, target)
        } else if (fig.kind === 'diagram') {
            const svg = fs.readFileSync(fig.source, 'utf8')
            const open = svg.match(/<svg\b[^>]*>/)[0]
            const num = (attr) => Number((open.match(new RegExp(`\\b${attr}="([\\d.]+)"`)) || [])[1])
            const viewBox = (open.match(/viewBox="([^"]+)"/) || [])[1]?.split(/\s+/).map(Number)
            const width = Math.round(num('width') || viewBox?.[2])
            const height = Math.round(num('height') || viewBox?.[3])
            if (!width || !height) throw new Error(`medium-export: ${fig.source} has no size`)
            fig.cssWidth = width
            // An <img> wrapper renders the file exactly as the site's <img> does.
            const wrapper = path.join(tmpDir, `${fig.id}.html`)
            fs.writeFileSync(wrapper, `<!DOCTYPE html><html><body style="margin:0;background:${PALETTE.bg}"><img src="${pathToFileURL(fig.source).href}" width="${width}" height="${height}" style="display:block"></body></html>`)
            await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false })
            await page.goto(pathToFileURL(wrapper).href)
            await page.evaluate('document.images[0].decode().then(() => true)')
            const png = await capture(page, { width, height, scale })
            await sharp(png).png({ compressionLevel: 9 }).toFile(target)
        } else {
            const file = path.join(tmpDir, `${fig.id}.html`)
            fs.writeFileSync(file, tablePageHtml(fig.table))
            await page.send('Emulation.setDeviceMetricsOverride', { width: 960, height: 400, deviceScaleFactor: scale, mobile: false })
            await page.goto(pathToFileURL(file).href)
            const height = await page.evaluate('document.fonts.ready.then(() => Math.ceil(document.body.getBoundingClientRect().height))')
            fig.cssWidth = 960
            const png = await capture(page, { width: 960, height, scale })
            await sharp(png).png({ compressionLevel: 9 }).toFile(target)
        }
        const meta = await sharp(target).metadata()
        fig.width = meta.width
        fig.height = meta.height
        fig.bytes = fs.statSync(target).size
    }
} finally {
    await close()
    fs.rmSync(tmpDir, { recursive: true, force: true })
}

// ---------- write files ----------
const mime = (file) => ({ '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' })[path.extname(file).toLowerCase()]
const dataUri = (fig) => `data:${mime(fig.file)};base64,${fs.readFileSync(path.join(imgDir, fig.file)).toString('base64')}`
const relSrc = (fig) => `images/${fig.file}`

const articleBody = articleHtml(relSrc)
fs.writeFileSync(path.join(outDir, 'article.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(article.title)}</title>
<link rel="canonical" href="${esc(absoluteCanonical())}">
</head>
<body>
<article>
${articleBody}
</article>
</body>
</html>
`)

fs.writeFileSync(path.join(outDir, 'article.md'), markdown)

function absoluteCanonical() { return `${SITE_URL}${seo.path}` }

const metadata = {
    slug,
    source: `src/data/blogs/${slug}.json`,
    exportedAt: new Date().toISOString(),
    title: article.title,
    subtitle: article.subtitle || null,
    seoTitle: seo.title,
    seoDescription: seo.description,
    excerpt: article.excerpt,
    canonicalUrl: absoluteCanonical(),
    author: article.author,
    category: article.category,
    status: article.status,
    publishedDate: article.publishedDate,
    updatedDate: article.updatedDate,
    readTime: normalized.readTime,
    wordCount: normalized.wordCount,
    tags: article.tags,
    mediumTopics: article.tags.slice(0, MEDIUM_MAX_TOPICS),
    coverImage: coverFigure ? `images/${coverFigure.file}` : null,
    imageScale: scale,
    images: figures.map((fig) => ({
        n: fig.n,
        file: `images/${fig.file}`,
        kind: fig.kind,
        width: fig.width,
        height: fig.height,
        cssWidth: fig.cssWidth || null,
        bytes: fig.bytes,
        alt: fig.alt,
        caption: fig.caption,
        credit: fig.credit || null,
        sourceUrl: fig.sourceUrl || null,
        usageRights: fig.usageRights || null,
        liveUrl: fig.liveSrc,
    })),
    counts: {
        sections: article.sections.length,
        blocks: article.sections.reduce((n, s) => n + s.blocks.length, 0),
        figures: figures.length,
        tables: figures.filter((f) => f.kind === 'table').length,
        references: article.references.length,
    },
}
fs.writeFileSync(path.join(outDir, 'metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`)

fs.writeFileSync(path.join(outDir, 'upload-checklist.md'), [
    `# Medium upload checklist: ${article.title}`,
    '',
    `Canonical URL (Story settings > Advanced settings > "This story was originally published elsewhere"): ${absoluteCanonical()}`,
    `Topics (Medium allows ${MEDIUM_MAX_TOPICS}): ${metadata.mediumTopics.join(', ')}`,
    `SEO title: ${seo.title}`,
    `SEO description: ${seo.description}`,
    '',
    'Images in reading order. If an image did not come through the paste, upload the file at that spot,',
    'paste the caption under it, and set the alt text (image toolbar > "Alt text").',
    '',
    ...figures.map((fig) => [
        `## ${fig.n}. images/${fig.file} (${fig.kind}, ${fig.width}x${fig.height})`,
        '',
        `Alt text: ${fig.alt}`,
        '',
        `Caption: ${fig.kind === 'table' ? fig.caption : `${fig.caption} Source: ${fig.credit} (${fig.sourceUrl})`}`,
        '',
    ].join('\n')),
].join('\n'))

// ---------- preview.html: standalone, images embedded ----------
const previewBody = articleHtml(dataUri)
fs.writeFileSync(path.join(outDir, 'preview.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Medium preview: ${esc(article.title)}</title>
<style>
  :root{color-scheme:light}
  body{margin:0;background:#fff;color:#242424;font:20px/1.58 Georgia,Cambria,'Times New Roman',serif}
  .bar{position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px 24px;background:#f7f7f5;border-bottom:1px solid #e6e6e6;font:14px/1.4 system-ui,'Segoe UI',sans-serif}
  .bar button{font:inherit;padding:8px 16px;border:1px solid #1a8917;border-radius:4px;background:#1a8917;color:#fff;cursor:pointer}
  .bar button.alt{background:#fff;color:#1a8917}
  .bar button:focus-visible{outline:2px solid #242424;outline-offset:2px}
  .bar output{color:#555}
  .meta{max-width:680px;margin:24px auto 0;padding:0 24px;font:14px/1.5 system-ui,'Segoe UI',sans-serif;color:#555}
  .meta dt{font-weight:600;color:#242424}
  .meta dd{margin:0 0 8px}
  article{max-width:680px;margin:0 auto;padding:24px 24px 96px}
  h1{font:700 42px/1.2 system-ui,'Segoe UI',sans-serif;letter-spacing:-0.016em;margin:32px 0 8px}
  h2{font:700 28px/1.25 system-ui,'Segoe UI',sans-serif;margin:48px 0 8px}
  h3{font:700 22px/1.3 system-ui,'Segoe UI',sans-serif;margin:32px 0 8px}
  p,li{margin:0 0 20px}
  ul,ol{padding-left:28px}
  li{margin-bottom:10px}
  blockquote{margin:24px 0;padding-left:20px;border-left:3px solid #242424;font-style:italic}
  figure{margin:40px 0}
  figure img{display:block;width:100%;height:auto}
  figcaption{margin-top:10px;text-align:center;font:14px/1.4 system-ui,'Segoe UI',sans-serif;color:#6b6b6b}
  a{color:inherit}
</style>
</head>
<body>
<div class="bar" role="toolbar" aria-label="Export actions">
  <button type="button" id="copy">Copy for Medium</button>
  <button type="button" id="copy-markers" class="alt">Copy with image markers</button>
  <output id="status" aria-live="polite">Click “Copy for Medium”, then paste into a new Medium story.</output>
</div>
<dl class="meta">
  <dt>Canonical URL</dt><dd><a href="${esc(metadata.canonicalUrl)}">${esc(metadata.canonicalUrl)}</a></dd>
  <dt>Topics</dt><dd>${esc(metadata.mediumTopics.join(', '))}</dd>
  <dt>SEO title</dt><dd>${esc(seo.title)}</dd>
  <dt>SEO description</dt><dd>${esc(seo.description)}</dd>
</dl>
<article id="medium-article">
${previewBody}
</article>
<script>
(() => {
  const article = document.getElementById('medium-article')
  const status = document.getElementById('status')
  // Photographs point at their public copy on the live site, which Medium can
  // import; generated diagrams and tables stay embedded.
  const payload = (markers) => {
    const clone = article.cloneNode(true)
    clone.querySelectorAll('img').forEach((img) => {
      if (markers) {
        const p = document.createElement('p')
        const b = document.createElement('strong')
        b.textContent = '[Upload ' + img.dataset.file + ' here]'
        p.appendChild(b)
        img.replaceWith(p)
        return
      }
      if (img.dataset.liveSrc) img.src = img.dataset.liveSrc
      img.removeAttribute('data-file'); img.removeAttribute('data-live-src')
    })
    clone.querySelectorAll('[data-figure],[data-kind],[data-table-text]').forEach((el) => {
      el.removeAttribute('data-figure'); el.removeAttribute('data-kind'); el.removeAttribute('data-table-text')
    })
    return { html: clone.innerHTML.trim(), text: article.innerText.trim() }
  }
  const fallback = (html) => {
    // execCommand copies the rendered selection as rich text where the Clipboard API is unavailable.
    const holder = document.createElement('div')
    holder.innerHTML = html
    holder.style.position = 'fixed'; holder.style.left = '-99999px'
    document.body.appendChild(holder)
    const range = document.createRange(); range.selectNodeContents(holder)
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range)
    const ok = document.execCommand('copy')
    sel.removeAllRanges(); holder.remove()
    return ok
  }
  const copy = async (markers) => {
    const { html, text } = payload(markers)
    try {
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') throw new Error('Clipboard API unavailable')
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([text], { type: 'text/plain' }),
      })])
      status.textContent = 'Copied as rich text (text/html + text/plain). Paste into a new Medium story.'
    } catch (error) {
      status.textContent = fallback(html)
        ? 'Copied with the browser fallback. Paste into a new Medium story.'
        : 'Copy failed: ' + error.message + '. Select the article and copy by hand.'
    }
  }
  document.getElementById('copy').addEventListener('click', () => copy(false))
  document.getElementById('copy-markers').addEventListener('click', () => copy(true))
})()
</script>
</body>
</html>
`)

// ---------- report ----------
const kb = (n) => `${Math.round(n / 1024)} KB`
console.log(`medium-export: ${slug} -> ${path.relative(root, outDir)}`)
for (const f of ['article.html', 'preview.html', 'article.md', 'metadata.json', 'upload-checklist.md']) {
    console.log(`  ${f.padEnd(20)} ${kb(fs.statSync(path.join(outDir, f)).size)}`)
}
for (const fig of figures) console.log(`  images/${fig.file.padEnd(40)} ${fig.kind.padEnd(8)} ${fig.width}x${fig.height} ${kb(fig.bytes)}`)
console.log(`  ${metadata.counts.sections} sections, ${metadata.counts.blocks} blocks, ${figures.length} images (${metadata.counts.tables} tables), ${metadata.counts.references} references`)
