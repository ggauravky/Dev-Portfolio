// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Part of the build, before the sitemap. Renders every public page once and writes
//   src/lib/pageDates.json   the day each page's text last changed (sitemap <lastmod>)
//   public/llms.txt, public/llms-full.txt and public/.well-known/llms.txt
// The per-page .md files are written into dist by scripts/route-heads.js from the
// same texts. Nothing here is edited by hand.

import crypto from 'node:crypto'
import fs from 'node:fs'
import { unavailableLinksIn } from '../src/lib/linkStatus.js'
import { SITE_URL } from '../src/lib/seo.js'
import { llmsFullTxt, llmsTxt, markdownFiles, pageTexts, renderPublicPages } from './ai-resources.js'

const DATES = new URL('../src/lib/pageDates.json', import.meta.url)
const today = new Date().toISOString().slice(0, 10)

const texts = pageTexts(await renderPublicPages())
const before = JSON.parse(fs.readFileSync(DATES, 'utf8'))
const dates = Object.fromEntries(Object.entries(texts).map(([path, { title, body }]) => {
    // The address and the words around links don't make a page new; its text does.
    const hash = crypto.createHash('sha256').update(`${title}\n${body}`.replaceAll(SITE_URL, '')).digest('hex').slice(0, 12)
    // A page that states its own date (the legal pages) is believed.
    const stated = body.match(/Last updated ([A-Z][a-z]+ \d{1,2}, \d{4})/)?.[1]
    if (stated) return [path, { hash, date: new Date(`${stated} UTC`).toISOString().slice(0, 10) }]
    return [path, before[path]?.hash === hash ? before[path] : { hash, date: today }]
}))
const changed = Object.keys(dates).filter((path) => dates[path].hash !== before[path]?.hash || dates[path].date !== before[path].date)
if (changed.length || Object.keys(before).length !== Object.keys(dates).length) fs.writeFileSync(DATES, `${JSON.stringify(dates, null, 4)}\n`)

const files = markdownFiles(texts, dates)
// A link known to be dead (src/lib/linkStatus.js) must not reach these files.
const dead = unavailableLinksIn(Object.values(files).join('\n'))
if (dead.length) { console.error(`ai-resources: a page links an unavailable address: ${[...new Set(dead)].join(', ')}`); process.exit(1) }

const write = (name, text) => fs.writeFileSync(new URL(`../public/${name}`, import.meta.url), text)
write('llms.txt', llmsTxt())
write('.well-known/llms.txt', llmsTxt())
write('llms-full.txt', llmsFullTxt(files))
console.log(`ai-resources: ${Object.keys(files).length} pages; ${changed.length ? `new text on ${changed.slice(0, 5).join(', ')}${changed.length > 5 ? ` and ${changed.length - 5} more` : ''}` : 'no text changed'}`)
