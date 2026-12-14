// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
// Read-only HTTP verification of the deployed sitemap and same-origin assets.

import { SITE_URL } from '../src/lib/seo.js'
import { sitemapPages } from '../src/lib/seoRoutes.js'
import { randomUUID } from 'node:crypto'

const origin = new URL(SITE_URL).origin
const sitemapUrl = `${origin}/sitemap.xml`
const browserAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const googlebot = 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
const representative = ['/', '/recruiter', '/about', '/journey', '/projects', '/blog', '/services']
const errors = []
const expectLocal = process.argv.includes('--expect-local')
const retried = new Set()
const fail = (url, problem) => errors.push(`${url}: ${problem}`)
const decode = (value) => value.replace(/&(?:amp|quot|apos|lt|gt|#39|nbsp);/g, (entity) => ({
    '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>', '&#39;': "'", '&nbsp;': ' ',
})[entity])

// The portfolio emits quoted attributes. Read the tag once so attribute order
// and the choice of quotes do not affect the checks.
function tags(html, names) {
    const re = new RegExp(`<(${names})\\b((?:"[^"]*"|'[^']*'|[^'">])*)>`, 'gi')
    return [...html.matchAll(re)].map(([, tag, source]) => [tag.toLowerCase(), Object.fromEntries(
        [...source.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
            .map(([, key, double, single]) => [key.toLowerCase(), decode(double ?? single)]),
    )])
}

function sameOrigin(value, base) {
    if (!value) return null
    try {
        const url = new URL(value, base)
        url.hash = ''
        return url.origin === origin ? url.href : null
    } catch { return null }
}

async function get(url, agent) {
    const headers = { 'cache-control': 'no-cache', pragma: 'no-cache', 'user-agent': agent || browserAgent }
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const result = await fetch(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(15000) })
            if (result.status === 200) return result
            await result.body?.cancel()
            if (attempt === 0 && [502, 503, 504].includes(result.status)) { retried.add(url); continue }
            fail(url, `HTTP ${result.status}${result.headers.has('location') ? ` → ${result.headers.get('location')}` : ''}`)
            return null
        } catch (error) {
            if (attempt === 0) { retried.add(url); continue }
            fail(url, error.message)
            return null
        }
    }
}

async function pool(items, run) {
    // Small batches bound the load against production and keep output stable.
    for (let i = 0; i < items.length; i += 10) await Promise.all(items.slice(i, i + 10).map(run))
}

const assetTypes = {
    js: /^(?:application|text)\/(?:java|ecma)script$/, mjs: /^(?:application|text)\/(?:java|ecma)script$/,
    css: /^text\/css$/, woff2: /^font\/woff2$/, woff: /^font\/woff$/,
    png: /^image\/png$/, jpg: /^image\/(?:jpeg|webp)$/, jpeg: /^image\/(?:jpeg|webp)$/,
    webp: /^image\/webp$/, avif: /^image\/avif$/, svg: /^image\/svg\+xml$/,
    gif: /^image\/gif$/, ico: /^image\/(?:x-icon|vnd.microsoft.icon)$/, json: /^application\/(?:manifest\+)?json$/,
    pdf: /^application\/pdf$/,
}
const mime = (result) => (result.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
const assetType = (url) => new URL(url).pathname.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase()
const noindex = (value) => /\b(?:noindex|none)\b/i.test(value || '')

function inspectPage(html, url, headerRobots) {
    const markup = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    const heads = tags(markup.split(/<\/head>/i)[0], 'meta|link')
    const meta = (name) => heads.filter(([tag, attr]) => tag === 'meta' && (attr.name || attr.property)?.toLowerCase() === name).map(([, attr]) => attr.content)
    const canonical = heads.filter(([tag, attr]) => tag === 'link' && attr.rel?.toLowerCase() === 'canonical').map(([, attr]) => attr.href)
    const title = [...markup.matchAll(/<title\b[^>]*>([^<]*)<\/title>/gi)].map(([, value]) => decode(value).trim())
    const description = meta('description')
    for (const [name, values] of Object.entries({ title, description, canonical, robots: meta('robots'),
        'og:title': meta('og:title'), 'og:description': meta('og:description'), 'og:image': meta('og:image'),
        'twitter:title': meta('twitter:title'), 'twitter:description': meta('twitter:description'), 'twitter:image': meta('twitter:image') })) {
        if (values.length !== 1 || !values[0]?.trim()) fail(url, `expected exactly one nonempty ${name}`)
    }
    if (canonical[0] !== url) fail(url, `canonical ${canonical[0] || '(missing)'} differs from request URL`)
    if (noindex(headerRobots) || [...meta('robots'), ...meta('googlebot')].some(noindex)) fail(url, 'noindex on sitemap URL')
    const heading = markup.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1].replace(/<[^>]*>/g, '').trim()
    if (!heading) fail(url, 'missing no-JavaScript page heading')

    const links = new Set()
    const assets = new Set()
    const addAsset = (value) => {
        const target = sameOrigin(value, url)
        if (target && assetTypes[assetType(target)] && !new URL(target).pathname.startsWith('/api/')) assets.add(target)
    }
    for (const [tag, attr] of tags(html.replace(/<!--[^]*?-->/g, ''), 'a|img|source|script|link')) {
        if (tag === 'a') {
            if (attr.href?.startsWith('#')) continue
            const target = sameOrigin(attr.href, url)
            if (target && !new URL(target).pathname.startsWith('/api/')) {
                if (assetTypes[assetType(target)]) addAsset(attr.href)
                else links.add(target)
            }
        } else if (tag === 'link') {
            if (/^(?:stylesheet|preload|modulepreload|icon|apple-touch-icon|manifest)$/i.test(attr.rel || '')) addAsset(attr.href)
        } else if (attr.src !== '/umami/script.js') addAsset(attr.src)
        if (attr.srcset) for (const candidate of attr.srcset.split(',')) addAsset(candidate.trim().split(/\s+/)[0])
    }
    addAsset(meta('og:image')[0])
    return { title: title[0], description: description[0], canonical: canonical[0], heading, links, assets }
}

async function audit() {
    const [sitemap, robots] = await Promise.all([get(sitemapUrl), get(`${origin}/robots.txt`)])
    if (!sitemap || !robots) return
    if (!/^(application|text)\/xml$/.test(mime(sitemap))) fail(sitemapUrl, `unexpected MIME ${mime(sitemap)}`)
    const xml = await sitemap.text()
    const robotText = await robots.text()
    if (mime(robots) !== 'text/plain' || !robotText.split(/\r?\n/).some((line) => line.trim() === `Sitemap: ${sitemapUrl}`)) fail(robots.url, 'expected text/plain with the production sitemap declaration')
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, value]) => decode(value.trim()))
    const pages = new Set(locs.filter((url) => url.startsWith(`${origin}/`) && sameOrigin(url, origin) === url && !new URL(url).search))
    if (!/<urlset\b/.test(xml) || !/<\/urlset>\s*$/.test(xml) || !pages.size || pages.size !== locs.length) fail(sitemapUrl, 'expected unique absolute production HTTPS URLs')
    if (expectLocal) {
        const expected = new Set(sitemapPages().map(({ path }) => origin + path))
        for (const url of expected) if (!pages.has(url)) fail(url, 'missing from deployed sitemap')
        for (const url of pages) if (!expected.has(url)) fail(url, 'unexpected in deployed sitemap')
    }

    const facts = new Map()
    const assets = new Set()
    const linkedPages = new Set()
    const titles = new Map()
    const descriptions = new Map()
    await pool([...pages], async (url) => {
        const response = await get(url)
        if (!response) return
        if (mime(response) !== 'text/html') fail(url, `expected text/html, got ${mime(response)}`)
        const page = inspectPage(await response.text(), url, response.headers.get('x-robots-tag'))
        facts.set(url, page)
        for (const [field, seen] of [['title', titles], ['description', descriptions]]) {
            if (seen.has(page[field])) fail(url, `duplicate ${field} of ${seen.get(page[field])}`)
            else seen.set(page[field], url)
        }
        for (const link of page.links) if (link !== url) linkedPages.add(link)
        for (const asset of page.assets) assets.add(asset)
    })
    for (const url of pages) if (url !== `${origin}/` && !linkedPages.has(url)) fail(url, 'no inbound static link from another sitemap page')
    const reachable = new Set([`${origin}/`])
    const queue = [...reachable]
    for (const url of queue) {
        for (const link of facts.get(url)?.links || []) {
            if (pages.has(link) && !reachable.has(link)) { reachable.add(link); queue.push(link) }
        }
    }
    for (const url of pages) if (!reachable.has(url)) fail(url, 'not reachable from the home page through static sitemap-page links')

    const graph = new Set(assets)
    const tested = new Set()
    async function checkAsset(url, agent) {
        const response = await get(url, agent)
        if (!response) return
        const ext = assetType(url)
        if (!assetTypes[ext]?.test(mime(response))) fail(url, `unexpected MIME ${mime(response)} for .${ext}`)
        if (expectLocal && /\/assets\/[\w.-]+-[\w-]{8,}\.(?:m?js|css)$/.test(new URL(url).pathname)) {
            const cache = response.headers.get('cache-control') || ''
            if (!/\bimmutable\b/i.test(cache) || !/\bmax-age=31536000\b/.test(cache)) fail(url, `hashed asset lost one-year immutable caching (${cache})`)
        }
        if (!['js', 'mjs', 'css'].includes(ext) || agent) { await response.body?.cancel(); return }
        const source = await response.text()
        // Vite's static and dynamic dependency lists retain hashed paths as
        // string literals even in the obfuscated bundles. CSS can add fonts.
        const refs = ext === 'css'
            ? [...source.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/g)].map(([, ref]) => ref)
            : [...source.matchAll(/['"`]((?:\.\/|\/assets\/)?[\w.-]+-[\w-]{8,}\.(?:js|mjs|css))['"`]/g)].map(([, ref]) => ref)
        for (const ref of refs) {
            const target = sameOrigin(ref, url)
            if (target && assetTypes[assetType(target)]) graph.add(target)
        }
    }
    while (tested.size < graph.size) {
        const pending = [...graph].filter((url) => !tested.has(url))
        for (const url of pending) tested.add(url)
        await pool(pending, (url) => checkAsset(url))
    }

    await pool([...linkedPages].filter((url) => !pages.has(url)), async (url) => {
        const response = await get(url)
        await response?.body?.cancel()
    })
    // Misses should remain real HTTP errors even on dynamic-looking routes.
    await pool(['/__seo-smoke-missing__', '/blog/__seo-smoke-missing__', '/projects/__seo-smoke-missing__'], async (route) => {
        const url = origin + route
        try {
            const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) })
            if (response.status !== 404) fail(url, `unknown route returned ${response.status}, expected 404`)
            await response.body?.cancel()
        } catch (error) { fail(url, error.message) }
    })
    if (expectLocal) {
        await pool(['/booknow', '/support'], async (route) => {
            const url = origin + route
            const response = await get(url)
            if (!response) return
            const head = (await response.text()).split(/<\/head>/i)[0]
            const directives = tags(head, 'meta').filter(([, attr]) => attr.name?.toLowerCase() === 'robots')
            if (mime(response) !== 'text/html' || directives.length !== 1 || !noindex(directives[0][1].content)) {
                fail(url, 'checkout page must remain accessible with exactly one noindex robots tag')
            }
        })
        const probe = randomUUID()
        await pool(['js', 'css'], async (ext) => {
            const url = `${origin}/assets/__seo-cache-missing-${probe}.${ext}`
            try {
                const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) })
                const cache = response.headers.get('cache-control') || ''
                if (response.status !== 404 || !/\bno-store\b/i.test(cache) || /\bimmutable\b/i.test(cache)) {
                    fail(url, `expected a non-cacheable 404, got HTTP ${response.status} (${cache})`)
                }
                await response.body?.cancel()
            } catch (error) { fail(url, error.message) }
        })
    }
    const googleAssets = new Set()
    await pool(representative.filter((route) => pages.has(origin + route)), async (route) => {
        const url = origin + route
        const response = await get(url, googlebot)
        if (!response) return
        if (mime(response) !== 'text/html') fail(url, `Googlebot expected text/html, got ${mime(response)}`)
        const page = inspectPage(await response.text(), url, response.headers.get('x-robots-tag'))
        for (const field of ['title', 'description', 'canonical', 'heading']) {
            if (page[field] !== facts.get(url)?.[field]) fail(url, `Googlebot ${field} differs`)
        }
        for (const asset of page.assets) googleAssets.add(asset)
    })
    for (const asset of tested) if (/\/assets\/boot-[\w-]+\.js$/.test(new URL(asset).pathname)) googleAssets.add(asset)
    await pool([...googleAssets], (url) => checkAsset(url, googlebot))
    console.log(`seo-live: ${pages.size} sitemap pages, ${linkedPages.size} internal destinations, ${tested.size} assets; ${representative.filter((route) => pages.has(origin + route)).length} Googlebot pages and ${googleAssets.size} assets; ${retried.size} retried URLs`)
}

await audit()
if (errors.length) {
    console.error([...new Set(errors)].sort().join('\n'))
    process.exitCode = 1
}
