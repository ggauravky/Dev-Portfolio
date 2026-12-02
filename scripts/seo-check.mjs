// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Build-time SEO regression check, run by `npm run build` after `vite build`
// (so it gates CI). Reads only dist/ and public/sitemap.xml; no network.
// For every sitemap URL it asserts the prerendered document exists and is
// indexable, self-canonical, has one h1, a unique title and description,
// parseable JSON-LD with exactly one Person and one WebSite, and a share image
// that exists locally, states its size and stays under SHARE_IMAGE_MAX_BYTES (warning above 1 MB).
// It also fails if a dev-only report (stats.html) would be deployed.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const SITE = 'https://ggauravky.vercel.app'
// X rejects share images over 5 MB (Facebook: 8 MB); over 1 MB only warns.
const SHARE_IMAGE_MAX_BYTES = 5 * 1024 * 1024
const SHARE_IMAGE_WARN_BYTES = 1024 * 1024
const TITLE_MAX = 100

const errors = []
const warnings = []
const fail = (route, message) => errors.push(`${route}: ${message}`)
const pick = (html, re) => html.match(re)?.[1] ?? null
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

const sitemap = fs.readFileSync(path.join(root, 'public', 'sitemap.xml'), 'utf8')
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
if (!locs.length) fail('sitemap.xml', 'no <loc> entries')
if (new Set(locs).size !== locs.length) fail('sitemap.xml', 'duplicate <loc> entries')

const seenTitles = new Map()
const seenDescriptions = new Map()

for (const loc of locs) {
    if (!loc.startsWith(`${SITE}/`)) { fail(loc, 'not on the site origin'); continue }
    const route = new URL(loc).pathname
    const file = route === '/' ? path.join(dist, 'index.html') : path.join(dist, route, 'index.html')
    if (!fs.existsSync(file)) { fail(route, `no prerendered document (${path.relative(root, file)})`); continue }
    const html = fs.readFileSync(file, 'utf8')

    const title = pick(html, /<title>([^<]*)<\/title>/)
    const description = pick(html, /<meta name="description" content="([^"]*)"/)
    const canonical = pick(html, /<link rel="canonical" href="([^"]*)"/)
    const robots = pick(html, /<meta name="robots" content="([^"]*)"/) || ''

    if (!title) fail(route, 'missing <title>')
    else if (decode(title).length > TITLE_MAX) fail(route, `title longer than ${TITLE_MAX} characters`)
    if (!description) fail(route, 'missing meta description')
    if (canonical !== loc) fail(route, `canonical ${canonical} does not match sitemap ${loc}`)
    if (/noindex/i.test(robots)) fail(route, 'listed in the sitemap but noindex')
    if (title) { if (seenTitles.has(title)) fail(route, `title duplicates ${seenTitles.get(title)}`); else seenTitles.set(title, route) }
    if (description) { if (seenDescriptions.has(description)) fail(route, `description duplicates ${seenDescriptions.get(description)}`); else seenDescriptions.set(description, route) }

    // h1 count in the markup outside <script> (the route shells live in a script).
    const markup = html.replace(/<script\b[\s\S]*?<\/script>/g, '')
    const h1 = (markup.match(/<h1[\s>]/g) || []).length
    if (h1 !== 1) fail(route, `expected one <h1>, found ${h1}`)

    const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    if (!blocks.length) fail(route, 'no JSON-LD')
    const nodes = []
    for (const [, json] of blocks) {
        try {
            const data = JSON.parse(json)
            nodes.push(...(data['@graph'] || [data]))
        } catch (error) {
            fail(route, `JSON-LD does not parse: ${error.message}`)
        }
    }
    const count = (type) => nodes.filter((n) => [].concat(n['@type']).includes(type)).length
    if (nodes.length && count('Person') !== 1) fail(route, `expected one Person node, found ${count('Person')}`)
    if (nodes.length && count('WebSite') !== 1) fail(route, `expected one WebSite node, found ${count('WebSite')}`)

    const image = pick(html, /<meta property="og:image" content="([^"]*)"/)
    if (!image) { fail(route, 'missing og:image'); continue }
    if (!pick(html, /<meta name="twitter:image" content="([^"]*)"/)) fail(route, 'missing twitter:image')
    if (!pick(html, /<meta property="og:image:width" content="(\d+)"/) || !pick(html, /<meta property="og:image:height" content="(\d+)"/)) {
        fail(route, 'og:image has no width/height')
    }
    if (image.startsWith(`${SITE}/`)) {
        const local = path.join(dist, decodeURIComponent(new URL(image).pathname))
        if (!fs.existsSync(local)) fail(route, `og:image ${image} is not in dist/`)
        else {
            const size = fs.statSync(local).size
            const label = `og:image ${new URL(image).pathname} is ${(size / 1048576).toFixed(1)} MB`
            if (size > SHARE_IMAGE_MAX_BYTES) fail(route, `${label} (max 5 MB)`)
            else if (size > SHARE_IMAGE_WARN_BYTES) warnings.push(`${route}: ${label}`)
        }
    }
}

if (fs.existsSync(path.join(dist, 'stats.html'))) fail('dist/stats.html', 'bundle report would be deployed (it belongs in build-stats/)')

if (warnings.length) console.warn(`seo-check: ${warnings.length} warning(s)\n  ${warnings.join('\n  ')}`)
if (errors.length) {
    console.error(`seo-check: ${errors.length} problem(s)\n  ${errors.join('\n  ')}`)
    process.exit(1)
}
console.log(`seo-check: ${locs.length} sitemap URLs OK (canonical, indexable, one h1, unique title/description, JSON-LD, share image)`)
