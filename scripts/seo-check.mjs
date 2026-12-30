// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Build-time SEO regression check, run by `npm run build` after `vite build`
// (so it gates CI). Reads only dist/ and public/sitemap.xml; no network.
// For every sitemap URL it asserts the prerendered document exists and is
// indexable, self-canonical, has one h1, a unique title and description,
// parseable JSON-LD with exactly one Person and one WebSite, and a share image
// that exists locally, states its size and stays under SHARE_IMAGE_MAX_BYTES (warning above 1 MB).
// It also checks: the h1's text is not doubled (e.g. a hidden twin), og:url /
// og:site_name / og:title agree with the head, same-site links in the markup
// resolve to a page or file, and the JSON-LD graph is consistent (unique @ids,
// resolving references, ordered on-site breadcrumbs, complete BlogPosting, no
// alumniOf for a degree journeyData still lists as in progress).
// It also fails if a dev-only report (stats.html) would be deployed.
// Link previews (D-186): every sitemap route and every private route carries
// each og:/twitter: tag exactly once; og:image is the page's own share image
// (D-234; the portrait on Home and private pages), secure_url and twitter:image
// the same URL, a JPEG whose real format, 1200×630 size and ≤ 200 KB match
// its tags; titles and descriptions agree between og: and twitter: and
// differ from route to route; private routes stay noindex.
// AI files, redirects, RSS and script sizes are checked too (D-234).

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { journeyData } from '../src/data/journeyData.js'
import { getPublishedBlogArchive } from '../src/data/blogsData.js'
import { projectsData } from '../src/data/projectsData.js'
import { SITE_URL, hasCover, markdownPath } from '../src/lib/seo.js'
import { allRouteSeo, sitemapPages } from '../src/lib/seoRoutes.js'
import OG_IMAGE from '../src/lib/ogImage.json' with { type: 'json' }
import { routeShellMarkup } from './route-shells.js'
import { shellContentProblems, staticShell } from './seo-shell-content.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const SITE = SITE_URL
// X rejects share images over 5 MB (Facebook: 8 MB); over 1 MB only warns.
const SHARE_IMAGE_MAX_BYTES = 5 * 1024 * 1024
const SHARE_IMAGE_WARN_BYTES = 1024 * 1024
const TITLE_MAX = 100
// D-182 budget: a route document carries only its own head and shell (largest
// ~31 KB). The old all-routes shell script made every document ~139 KB.
// Compressed, as it is sent: a whole prerendered page is 4-17 KB (D-182, D-234).
const DOCUMENT_MAX_BYTES = 20 * 1024

const VERCEL = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'))
const REDIRECTS = new Set(VERCEL.redirects.map(({ source }) => source))
const errors = []
const warnings = []
const fail = (route, message) => errors.push(`${route}: ${message}`)
const pick = (html, re) => html.match(re)?.[1] ?? null
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

const SITE_NAME = 'Gaurav Kumar Yadav'
const CARD_MAX_BYTES = 200 * 1024
const PORTRAIT_IMAGE = `${SITE}${OG_IMAGE.url}`
const HOME_SOCIAL_TITLE = 'Gaurav Kumar Yadav - Full Stack Developer | AI & ML'
const SOCIAL_TAGS = [
    ['property', 'og:type'], ['property', 'og:url'], ['property', 'og:title'], ['property', 'og:description'],
    ['property', 'og:site_name'], ['property', 'og:locale'], ['property', 'og:image'], ['property', 'og:image:secure_url'], ['property', 'og:image:type'],
    ['property', 'og:image:width'], ['property', 'og:image:height'], ['property', 'og:image:alt'],
    ['name', 'twitter:card'], ['name', 'twitter:site'], ['name', 'twitter:creator'], ['name', 'twitter:title'],
    ['name', 'twitter:description'], ['name', 'twitter:image'], ['name', 'twitter:image:alt'],
]
const tagValues = (html, attr, key) => [...html.matchAll(new RegExp(`<meta ${attr}="${key.replace(/\./g, '\\.')}" content="([^"]*)"`, 'g'))].map((m) => decode(m[1]))
const imageMeta = new Map()

/** The share tags of one built document (see the header). */
async function socialProblems(html, seo) {
    const out = []
    const tag = {}
    for (const [attr, key] of SOCIAL_TAGS) {
        const values = tagValues(html, attr, key)
        if (values.length !== 1) out.push(`${key} appears ${values.length} times`)
        tag[key] = values[0]
    }
    if (tag['twitter:card'] !== 'summary_large_image') out.push(`twitter:card is "${tag['twitter:card']}"`)
    if (tag['og:type'] !== (seo.type || 'website')) out.push('og:type does not match the route type')
    if (tag['og:url'] !== `${SITE}${seo.path}`) out.push('og:url does not match the route canonical')
    if (tag['og:title'] !== (seo.socialTitle || seo.title)) out.push('og:title does not match the route copy')
    if (tag['og:description'] !== (seo.socialDescription || seo.description)) out.push('og:description does not match the route copy')
    if (tag['og:title'] !== tag['twitter:title']) out.push('og:title and twitter:title differ')
    if (tag['og:description'] !== tag['twitter:description']) out.push('og:description and twitter:description differ')
    if ((tag['og:description'] || '').length > 200) out.push('og:description is over 200 characters')
    const image = tag['og:image'] || ''
    if (image !== (seo.ogImage?.url ?? PORTRAIT_IMAGE)) out.push(`og:image ${image} is not this page's share image`)
    if (seo.noindex && !hasCover(seo.path) && image !== PORTRAIT_IMAGE) out.push('a private page must use the portrait share image')
    if (seo.path && hasCover(seo.path) && !(seo.noindex && seo.path.startsWith('/blog/')) && image === PORTRAIT_IMAGE) out.push('a public page has no share image of its own')
    if (tag['og:image:secure_url'] !== image || tag['twitter:image'] !== image) out.push('og:image, og:image:secure_url and twitter:image differ')
    if (!image.startsWith(`${SITE}/`)) return out
    const local = path.join(dist, decodeURIComponent(new URL(image).pathname))
    if (!fs.existsSync(local)) { out.push(`${image} is not in dist/`); return out }
    if (!imageMeta.has(local)) imageMeta.set(local, { ...(await sharp(local).metadata()), bytes: fs.statSync(local).size })
    const meta = imageMeta.get(local)
    const mime = { jpeg: 'image/jpeg', png: 'image/png' }[meta.format]
    if (!mime) out.push(`${image} is ${meta.format}, not JPEG or PNG`)
    else if (tag['og:image:type'] !== mime) out.push(`og:image:type ${tag['og:image:type']} but the file is ${mime}`)
    if (meta.width !== 1200 || meta.height !== 630) out.push(`${image} is ${meta.width}×${meta.height}, not 1200×630`)
    if (String(meta.width) !== tag['og:image:width'] || String(meta.height) !== tag['og:image:height']) out.push('og:image:width/height do not match the file')
    if (meta.bytes > CARD_MAX_BYTES) out.push(`${image} is ${Math.round(meta.bytes / 1024)} KB (max 200)`)
    const alt = seo.ogImage?.alt ?? OG_IMAGE.alt
    if (tag['og:image:alt'] !== alt || tag['twitter:image:alt'] !== alt) out.push('image alt text does not describe this page\'s image')
    return out
}
const textOf = (html) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()
/** "AbcAbc" or "Abc Abc": a heading whose text is a copy of itself (e.g. an sr-only twin). */
const isRepeated = (text) => {
    const t = text.replace(/\s+/g, '')
    return t.length >= 4 && t.length % 2 === 0 && t.slice(0, t.length / 2) === t.slice(t.length / 2)
}
const routeFile = (route) => (route === '/' ? path.join(dist, 'index.html') : path.join(dist, route, 'index.html'))
const pageOrFileExists = (pathname) => {
    const clean = decodeURIComponent(pathname).replace(/\/+$/, '') || '/'
    if (fs.existsSync(routeFile(clean))) return true
    const file = path.join(dist, clean)
    return fs.existsSync(file) && fs.statSync(file).isFile()
}
const DEGREES_IN_PROGRESS = journeyData.filter((e) => e.status !== 'Completed' && /\b(bachelor|master|degree|diploma)\b/i.test(e.title))
const ISO_DATE =/^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/

/**
 * Structural checks on one page's @graph: unique @ids, every {"@id"} reference
 * resolves, breadcrumbs are ordered on-site pages that exist, articles carry
 * what Google needs, and the Person never claims an unfinished degree.
 */
function graphProblems(nodes, loc) {
    const out = []
    const ids = nodes.map((n) => n['@id']).filter(Boolean)
    if (new Set(ids).size !== ids.length) out.push('duplicate @id')
    const known = new Set(ids)
    const refs = []
    const walk = (v) => {
        if (Array.isArray(v)) v.forEach(walk)
        else if (v && typeof v === 'object') {
            if (Object.keys(v).length === 1 && v['@id']) refs.push(v['@id'])
            else Object.values(v).forEach(walk)
        }
    }
    nodes.forEach((n) => Object.entries(n).forEach(([k, v]) => k !== '@id' && walk(v)))
    for (const ref of refs) if (!known.has(ref)) out.push(`reference ${ref} has no node`)
    for (const n of nodes) {
        const types = [].concat(n['@type'])
        if (!n['@type']) out.push('node without @type')
        if (types.includes('BreadcrumbList')) {
            n.itemListElement.forEach((item, i) => {
                if (item.position !== i + 1) out.push(`breadcrumb position ${item.position} at index ${i}`)
                if (!item.name) out.push('breadcrumb item without name')
                const u = new URL(item.item)
                if (u.origin !== SITE || !pageOrFileExists(u.pathname)) out.push(`breadcrumb item ${item.item} is not a page`)
            })
            if (n.itemListElement.at(-1)?.item !== loc) out.push('last breadcrumb is not this page')
        }
        if (types.includes('BlogPosting')) {
            for (const key of ['headline', 'datePublished', 'author']) if (!n[key]) out.push(`BlogPosting without ${key}`)
            for (const key of ['datePublished', 'dateModified']) if (n[key] && !ISO_DATE.test(n[key])) out.push(`BlogPosting ${key} "${n[key]}" is not ISO 8601`)
        }
        if (types.includes('Person')) {
            // A degree still "In Progress" in journeyData is an affiliation, never alumniOf.
            // Names of one organisation, widened by any of the Person's organisations
            // sharing a name (so "BBD University" also matches "Babu Banarasi Das University").
            const orgs = [...[].concat(n.alumniOf || []), ...[].concat(n.affiliation || [])]
            const namesOf = (org) => [org.name, ...[].concat(org.alternateName || [])].filter(Boolean).map((s) => s.toLowerCase())
            const aliases = (org) => {
                const own = namesOf(org)
                return new Set(orgs.filter((o) => namesOf(o).some((x) => own.includes(x))).flatMap(namesOf))
            }
            for (const org of [].concat(n.alumniOf || [])) {
                const names = [...aliases(org)]
                const open = DEGREES_IN_PROGRESS.find((e) => names.some((name) => e.organization.toLowerCase().includes(name) || name.includes(e.organization.toLowerCase())))
                if (open) out.push(`Person.alumniOf ${org.name}, but "${open.title}" is ${open.status} (use affiliation)`)
            }
        }
    }
    return out
}

const sitemap = fs.readFileSync(path.join(root, 'public', 'sitemap.xml'), 'utf8')
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
if (!locs.length) fail('sitemap.xml', 'no <loc> entries')
const actualLocs = new Set(locs)
if (actualLocs.size !== locs.length) fail('sitemap.xml', 'duplicate <loc> entries')
const expectedPages = new Map(sitemapPages().map(({ path, lastmod }) => [`${SITE}${path}`, lastmod]))
for (const loc of expectedPages.keys()) {
    if (!actualLocs.has(loc)) fail('sitemap.xml', `missing canonical public URL ${loc}`)
}
for (const loc of actualLocs) {
    if (!expectedPages.has(loc)) fail('sitemap.xml', `unexpected or noncanonical URL ${loc}`)
}
for (const [, entry] of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = pick(entry, /<loc>([^<]+)<\/loc>/)
    const lastmod = pick(entry, /<lastmod>([^<]*)<\/lastmod>/)
    if (expectedPages.has(loc) && lastmod !== (expectedPages.get(loc) ?? null)) fail(loc, 'sitemap lastmod differs from the content date')
}

const linkedFromElsewhere = new Set()
const seenTitles = new Map()
const seenDescriptions = new Map()

for (const loc of locs) {
    if (!loc.startsWith(`${SITE}/`)) { fail(loc, 'not on the site origin'); continue }
    const route = new URL(loc).pathname
    const file = route === '/' ? path.join(dist, 'index.html') : path.join(dist, route, 'index.html')
    if (!fs.existsSync(file)) { fail(route, `no prerendered document (${path.relative(root, file)})`); continue }
    const html = fs.readFileSync(file, 'utf8')
    if (zlib.gzipSync(html).length > DOCUMENT_MAX_BYTES) fail(route, `document is ${zlib.gzipSync(html).length} bytes compressed, over the ${DOCUMENT_MAX_BYTES}-byte budget (D-182)`)
    if (html.includes('<!-- route-shell')) fail(route, 'route-shell marker left in the built document')
    // The baked shell must open #root, so React's mount replaces it (else two h1s after JS).
    if (html.includes('id="route-shell"') && !html.includes('<div id="root"><div class="App" id="route-shell">')) fail(route, 'route shell is not the first child of #root')

    const title = pick(html, /<title>([^<]*)<\/title>/)
    const description = pick(html, /<meta name="description" content="([^"]*)"/)
    const canonical = pick(html, /<link rel="canonical" href="([^"]*)"/)
    const robots = pick(html, /<meta name="robots" content="([^"]*)"/) || ''

    if (!title) fail(route, 'missing <title>')
    else if (decode(title).length > TITLE_MAX) fail(route, `title longer than ${TITLE_MAX} characters`)
    if (!description) fail(route, 'missing meta description')
    if (canonical !== loc) fail(route, `canonical ${canonical} does not match sitemap ${loc}`)
    if ([robots, ...tagValues(html, 'name', 'googlebot')].some((value) => /\b(?:noindex|none)\b/i.test(value))) fail(route, 'listed in the sitemap but noindex')
    for (const [name, re] of [
        ['title', /<title[\s>]/gi], ['description', /<meta\s+name="description"/gi],
        ['canonical', /<link\s+rel="canonical"/gi], ['robots', /<meta\s+name="robots"/gi],
    ]) {
        if ([...html.split('</head>')[0].matchAll(re)].length !== 1) fail(route, `expected exactly one ${name} in the head`)
    }
    if (title) { if (seenTitles.has(title)) fail(route, `title duplicates ${seenTitles.get(title)}`); else seenTitles.set(title, route) }
    if (description) { if (seenDescriptions.has(description)) fail(route, `description duplicates ${seenDescriptions.get(description)}`); else seenDescriptions.set(description, route) }

    // h1 count in the markup outside <script> (the baked route shell carries it, D-182).
    const markup = html.replace(/<script\b[\s\S]*?<\/script>/g, '')
    const h1 = (markup.match(/<h1[\s>]/g) || []).length
    if (h1 !== 1) fail(route, `expected one <h1>, found ${h1}`)
    // Its text as a crawler reads it (hidden copies included): once, not repeated.
    const h1Text = textOf(pick(markup, /<h1\b[^>]*>([\s\S]*?)<\/h1>/) || '')
    if (!h1Text) fail(route, 'empty <h1>')
    else if (route !== '/' && textOf(tagValues(html, 'property', 'og:title')[0] || '') !== `${h1Text} - Gaurav Kumar Yadav`) fail(route, `share: og:title is not the page's heading "${h1Text}"`)
    else if (isRepeated(h1Text)) fail(route, `<h1> text repeats itself: "${h1Text}"`)

    // Open Graph agrees with the head.
    if (pick(html, /<meta property="og:url" content="([^"]*)"/) !== canonical) fail(route, 'og:url is not the canonical URL')
    if (decode(pick(html, /<meta property="og:site_name" content="([^"]*)"/) || '') !== SITE_NAME) fail(route, `og:site_name is not "${SITE_NAME}"`)
    if (!pick(html, /<meta property="og:title" content="([^"]*)"/)) fail(route, 'missing og:title')

    // Same-site links in the prerendered markup (noscript included) resolve.
    for (const [, href] of markup.matchAll(/<a\b[^>]*\bhref="([^"#]+)/g)) {
        const target = new URL(decode(href), loc)
        if (target.origin !== SITE || target.pathname.startsWith('/api/')) continue
        if (!pageOrFileExists(target.pathname)) fail(route, `internal link to ${target.pathname} has no page`)
        if (target.pathname !== new URL(loc).pathname) linkedFromElsewhere.add(target.pathname.replace(/\/$/, '') || '/')
    }

    // A case study's no-JS copy carries its sections (most AI crawlers run no JS).
    const project = projectsData.find((p) => route === `/projects/${p.slug}`)
    if (project) {
        const text = textOf(markup)
        for (const field of ['problem', 'solution']) {
            if (project[field] && !text.includes(textOf(project[field]))) fail(route, `no-JS copy is missing the case study's ${field}`)
        }
        for (const item of [...project.howItWorks ?? [], ...project.limitations ?? []]) if (!text.includes(textOf(item))) fail(route, `no-JS copy is missing "${item}"`)
    }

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
    for (const problem of graphProblems(nodes, loc)) fail(route, `JSON-LD: ${problem}`)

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

// Link previews: each public page has its own image and copy (D-234).
const seenShareCopy = new Map()
const routeHeads = allRouteSeo()
const indexedRoutes = new Set(locs.map((loc) => new URL(loc).pathname))
for (const [route, seo] of routeHeads) {
    if (!fs.existsSync(routeFile(route))) { fail(route, 'no prerendered document'); continue }
    const html = fs.readFileSync(routeFile(route), 'utf8')
    for (const [, asset] of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="(\/(?:assets|fonts)\/[^"?#]+)"/g)) {
        if (!pageOrFileExists(decode(asset))) fail(route, `built script, stylesheet or font ${asset} has no file`)
    }
    const shell = staticShell(html)
    if (shell || route === '/' || routeShellMarkup(route)) {
        for (const problem of shellContentProblems(shell, route)) fail(route, problem)
        for (const [, src] of shell.matchAll(/<img\b[^>]*\bsrc="(\/[^"?#]+)"/g)) {
            if (!pageOrFileExists(decode(src))) fail(route, `shell image ${src} has no file`)
        }
    }
    if (zlib.gzipSync(html).length > DOCUMENT_MAX_BYTES && !indexedRoutes.has(route)) {
        fail(route, `document is over the ${DOCUMENT_MAX_BYTES}-byte budget (D-182)`)
    }
    if (pick(html, /<link rel="canonical" href="([^"]*)"/) !== `${SITE}${seo.path}`) fail(route, 'canonical does not match the route')
    if (seo.noindex && !/<meta name="robots" content="noindex/.test(html)) fail(route, 'protected route is not noindex')
    for (const problem of await socialProblems(html, seo)) fail(route, `share: ${problem}`)
    const ogTitle = tagValues(html, 'property', 'og:title')[0]
    if (route === '/' && ogTitle !== HOME_SOCIAL_TITLE) fail(route, `share: og:title is not "${HOME_SOCIAL_TITLE}"`)
    if (seo.noindex) continue
    // Services answer at two paths with one canonical; every other page has its own copy.
    const copy = `${ogTitle}
${tagValues(html, 'property', 'og:description')[0]}`
    if (seenShareCopy.has(copy) && seenShareCopy.get(copy) !== seo.path) fail(route, `share: same og:title and og:description as ${seenShareCopy.get(copy)}`)
    else seenShareCopy.set(copy, seo.path)
}

// Every sitemap URL is linked from another prerendered page, so crawlers that
// read the HTML without running JS can reach it (no orphans).
for (const loc of locs) {
    const pathname = new URL(loc).pathname.replace(/\/$/, '') || '/'
    if (pathname !== '/' && !linkedFromElsewhere.has(pathname)) fail(pathname, 'orphan: no other prerendered page links to it')
}

// robots.txt: a crawler obeys only the most specific group naming it (RFC 9309),
// so every group must carry the same /api/ rules.
const robotsTxt = fs.readFileSync(path.join(root, 'public', 'robots.txt'), 'utf8')
if (!robotsTxt.split(/\r?\n/).some((line) => line.trim() === `Sitemap: ${SITE}/sitemap.xml`)) fail('robots.txt', 'missing canonical sitemap declaration')
const robotGroups = robotsTxt.split(/\r?\n(?:\s*\r?\n)+/).filter((g) => /^User-agent:/im.test(g))
for (const group of robotGroups) {
    const agents = [...group.matchAll(/^User-agent:\s*(\S+)/gim)].map((m) => m[1]).join(', ')
    for (const rule of ['Disallow: /api/', 'Allow: /api/content']) {
        if (!new RegExp(`^${rule.replace(/[/]/g, '\\/')}\\s*$`, 'im').test(group)) fail('robots.txt', `group "${agents}" lacks "${rule}"`)
    }
}

// Markdown copies and llms files (D-234): one per sitemap page, the same text as
// the HTML, linked from it, and nothing private.
const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
const llmsFull = fs.readFileSync(path.join(dist, 'llms-full.txt'), 'utf8')
const llms = fs.readFileSync(path.join(dist, 'llms.txt'), 'utf8')
let markdownCount = 0
for (const [route, seo] of routeHeads) {
    const html = fs.existsSync(routeFile(route)) ? fs.readFileSync(routeFile(route), 'utf8') : ''
    const alternate = pick(html, /<link rel="alternate" type="text\/markdown" href="([^"]*)"/)
    const file = path.join(dist, markdownPath(route))
    if (!indexedRoutes.has(route)) {
        if (alternate || fs.existsSync(file)) fail(route, 'not in the sitemap, but has a Markdown copy')
        continue
    }
    if (alternate !== `${SITE}${markdownPath(route)}`) fail(route, 'no link to its Markdown copy')
    if (!fs.existsSync(file)) { fail(route, `no Markdown copy (${markdownPath(route)})`); continue }
    markdownCount += 1
    const text = fs.readFileSync(file, 'utf8')
    if (!/^# \S/.test(text) || !text.includes(`\n> ${seo.description}\n`)) fail(route, 'Markdown copy lacks its title or summary')
    if (/<\/?(?:div|span|p|a|section|svg)\b|\bundefined\b|\[object Object\]/.test(text)) fail(route, 'Markdown copy has leftover markup or an empty value')
    const body = text.split('\n').filter((row) => row.length > 60 && !row.startsWith('>') && !/^#|\]\(/.test(row))
    for (const row of body) if (!llmsFull.includes(row)) { fail(route, 'llms-full.txt is stale for this page; run the build again'); break }
    // Everything Markdown says is on the page.
    const onPage = new Set(words(textOf(html.replace(/<script\b[\s\S]*?<\/script>/g, ' ').replace(/></g, '> <'))))
    if (route !== '/') {
        const strange = body.filter((row) => !row.startsWith('- Page:')).flatMap(words).filter((word) => !/^\d+$/.test(word) && !onPage.has(word))
        if (strange.length > 3) fail(route, `Markdown copy says what the page does not: ${strange.slice(0, 5).join(', ')}`)
    }
    // The page's own text is in its HTML before any script, not only in <noscript>.
    const visible = words(textOf(staticShell(html).replace(/></g, '> <'))).length
    if (visible < 60) fail(route, `only ${visible} words in the HTML before JavaScript`)
    if (!llms.includes(`${SITE}${markdownPath(route)}`)) fail('llms.txt', `does not link ${markdownPath(route)}`)
}
if (!/^# .+\n\n> .+\n/.test(llms)) fail('llms.txt', 'must open with a title and a summary (llmstxt.org)')
for (const [, target] of `${llms}\n${llmsFull}`.matchAll(/\]\((https:[^)\s]+)\)/g)) {
    const url = new URL(target)
    if (url.origin === SITE && !pageOrFileExists(url.pathname) && !REDIRECTS.has(url.pathname)) fail('llms files', `link to ${url.pathname}, which does not exist`)
    if (/^\/(login|my-activity|payment-success|backend|api)(\/|$)/.test(url.pathname) && url.origin === SITE) fail('llms files', `link to the private ${url.pathname}`)
}
if (fs.readFileSync(path.join(dist, '.well-known/llms.txt'), 'utf8') !== llms) fail('.well-known/llms.txt', 'differs from llms.txt')

// Redirects are permanent, take one step and end at a real page; and no page
// links to an address that only redirects.
for (const { source, destination, permanent } of VERCEL.redirects) {
    const target = destination.split('#')[0] || '/'
    if (!permanent) fail(`redirect ${source}`, 'is not permanent')
    if (REDIRECTS.has(target)) fail(`redirect ${source}`, `leads to ${target}, which redirects again`)
    if (!pageOrFileExists(target)) fail(`redirect ${source}`, `leads to ${target}, which does not exist`)
}

// The RSS feed: one item per published note, in date order, with real links.
const rss = fs.readFileSync(path.join(dist, 'rss.xml'), 'utf8')
const items = [...rss.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1])
const itemDates = items.map((item) => Date.parse(pick(item, /<pubDate>([^<]+)</) || ''))
if (items.length !== getPublishedBlogArchive().length) fail('rss.xml', 'does not list every published note')
if (itemDates.some(Number.isNaN) || itemDates.some((date, i) => i && date > itemDates[i - 1])) fail('rss.xml', 'has a missing date or is out of order')
for (const item of items) {
    const url = pick(item, /<link>([^<]+)</)
    if (!url?.startsWith(`${SITE}/blog/`) || !pageOrFileExists(new URL(url).pathname)) fail('rss.xml', `item link ${url} is not a page`)
    if (!pick(item, /<title>([^<]+)</) || !pick(item, /<description>([^<]+)</)) fail('rss.xml', `${url} has no title or description`)
}

// Script size (gzip): what Home and any one page load before they work.
const gzip = new Map()
const gzipped = (file) => {
    if (!gzip.has(file)) gzip.set(file, zlib.gzipSync(fs.readFileSync(path.join(dist, 'assets', file))).length)
    return gzip.get(file)
}
const SCRIPT_BUDGET = [[/^vendor-(?!home|skill|botid)/, 72], [/^boot-/, 40], [/^index-/, 10]]
const scripts = fs.readdirSync(path.join(dist, 'assets')).filter((name) => name.endsWith('.js'))
for (const [pattern, kb] of SCRIPT_BUDGET) {
    for (const name of scripts.filter((file) => pattern.test(file))) if (gzipped(name) > kb * 1024) fail(`assets/${name}`, `${Math.round(gzipped(name) / 1024)} KB gzipped, over its ${kb} KB budget`)
}
for (const name of scripts) if (gzipped(name) > 75 * 1024) fail(`assets/${name}`, `${Math.round(gzipped(name) / 1024)} KB gzipped, over the 75 KB limit for one file`)

if (fs.existsSync(path.join(dist, 'stats.html'))) fail('dist/stats.html', 'bundle report would be deployed (it belongs in build-stats/)')

if (warnings.length) console.warn(`seo-check: ${warnings.length} warning(s)\n  ${warnings.join('\n  ')}`)
if (errors.length) {
    console.error(`seo-check: ${errors.length} problem(s)\n  ${errors.join('\n  ')}`)
    process.exit(1)
}
console.log(`seo-check: ${locs.length} sitemap URLs OK (canonical, indexable, heading, title/description, links, JSON-LD); ${routeHeads.length} route documents, ${markdownCount} Markdown copies`)
