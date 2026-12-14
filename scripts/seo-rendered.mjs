// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Rendered SEO check: what a JS-running crawler sees after React mounts.
// Run after `npm run build`:  npm run test:seo:rendered
//
// Serves dist/ with `vite preview` (which mirrors the vercel.json route files)
// and loads prerendered routes in headless Chrome, driven over the DevTools
// protocol with Node's built-in WebSocket (no extra dependency). For each
// page, once React has mounted (the dock is in the DOM) the live document must:
// - keep the prerendered title, description, canonical, robots, share copy
//   (og:/twitter: title, og:description) and og:image (+ type, width,
//   height): useSEO must not undo the build's head;
// - have a canonical equal to the page URL;
// - show exactly one visible <h1>, whose text is not doubled;
// - stay indexable, with JSON-LD that parses and holds one Person and one WebSite;
// - link only to same-site paths that have a prerendered page or static file.
//
// Chrome: CHROME_PATH, else the usual install paths. SEO_RENDERED_ROUTES=a,b
// checks only those paths.

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, sleep, waitFor as wait } from './chrome.mjs'
import { allRouteSeo } from '../src/lib/seoRoutes.js'
import { routeShellMarkup } from './route-shells.js'
import { shellContentProblems, staticShell } from './seo-shell-content.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const SITE = 'https://ggauravky.vercel.app'
const PORT = Number(process.env.SEO_RENDERED_PORT || 4189)
const ORIGIN = `http://localhost:${PORT}`
const PAGE_TIMEOUT = 20000
const waitFor = (fn, ms, what) => wait(fn, ms, what, 'seo-rendered')

// Runs in the page: the live head values, visible h1 count and same-site links.
const INSPECT = `(() => {
    const meta = (attr, key) => document.head.querySelector('meta[' + attr + '="' + key + '"]')?.getAttribute('content') ?? null
    const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' }
    return {
        mounted: Boolean(document.querySelector('#site-header nav[aria-label="Main"]')),
        title: document.title,
        description: meta('name', 'description'),
        canonical: document.head.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
        robots: meta('name', 'robots'),
        social: [...document.head.querySelectorAll('meta[property^="og:"],meta[property^="article:"],meta[name^="twitter:"]')]
            .map((tag) => [tag.getAttribute('property') || tag.name, tag.content]),
        h1: [...document.querySelectorAll('h1')].filter(visible).map((h) => h.textContent.trim()),
        links: [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.href))],
        jsonLd: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent),
    }
})()`

const pick = (html, re) => html.match(re)?.[1] ?? null
/** "AbcAbc" or "Abc Abc": text that is a copy of itself (e.g. an sr-only twin). */
const isRepeated = (text) => {
    const t = String(text).replace(/\s+/g, '')
    return t.length >= 4 && t.length % 2 === 0 && t.slice(0, t.length / 2) === t.slice(t.length / 2)
}
const decode = (s) => (s == null ? s : s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))
const prerendered = (html) => ({
    title: decode(pick(html, /<title>([^<]*)<\/title>/)),
    description: decode(pick(html, /<meta name="description" content="([^"]*)"/)),
    canonical: decode(pick(html, /<link rel="canonical" href="([^"]*)"/)),
    robots: decode(pick(html, /<meta name="robots" content="([^"]*)"/)),
})
const staticSocial = (html) => [...html.split('</head>')[0].matchAll(/<meta (?:property|name)="((?:og|twitter|article):[^"]+)" content="([^"]*)"/g)]
    .map(([, key, value]) => [key, decode(value)])
const socialValues = (entries, key) => entries.filter(([name]) => name === key).map(([, value]) => value).sort()

// Compare the shared first-view content. Interactive React routes can add
// sections and controls beyond what the shell needs to paint.
function compareShell(shell) {
    const staticMain = new DOMParser().parseFromString(shell, 'text/html').querySelector('main')
    const liveMain = document.querySelector('#root main')
    const selectors = [
        'h1', '.pg-lede', '.pj-lede', '.case-kicker', '.case-lede', '.hh__lede',
        '.ar-byline', '.rv-role', '.rv-status', '.rv-facts dt', '.rv-facts dd',
        '.rv-fact__sub', '.rv-intro__links a',
    ]
    const read = (main, selector) => [...(main?.querySelectorAll(selector) || [])].map((el) => {
        const text = el.textContent.replace(/\s+/g, ' ').trim()
        return selector.endsWith(' a') ? [text, el.getAttribute('href')] : text
    })
    const differences = selectors.flatMap((selector) => {
        const before = read(staticMain, selector)
        const after = read(liveMain, selector)
        return before.length && JSON.stringify(before) !== JSON.stringify(after)
            ? [`${selector} differs after React mounts (static ${JSON.stringify(before)}, rendered ${JSON.stringify(after)})`]
            : []
    })
    // The recruiter shell paints the section index before React adds the
    // sections below the introduction. Check those targets after mounting.
    for (const link of staticMain?.querySelectorAll('.rv-nav a[href^="#"]') || []) {
        if (!document.getElementById(link.hash.slice(1))) differences.push(`missing recruiter section ${link.hash} after React mounts`)
    }
    return differences
}

const routeFile = (route) => (route === '/' ? path.join(dist, 'index.html') : path.join(dist, route, 'index.html'))
const linkTargetExists = (pathname) => {
    const clean = decodeURIComponent(pathname).replace(/\/+$/, '') || '/'
    if (fs.existsSync(routeFile(clean))) return true
    const file = path.join(dist, clean)
    return fs.existsSync(file) && fs.statSync(file).isFile()
}

async function main() {
    if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('seo-rendered: run `npm run build` first')
    const routeHeads = new Map(allRouteSeo())
    // /admin deliberately leaves the portfolio on mount. Its local head is checked statically.
    let routes = [...routeHeads.keys()].filter((route) => route !== '/admin')
    if (process.env.SEO_RENDERED_ROUTES) routes = process.env.SEO_RENDERED_ROUTES.split(',').map((r) => r.trim())

    const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
    const server = spawn(process.execPath, [vite, 'preview', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'ignore' })
    const errors = []
    let browser
    try {
        await waitFor(async () => (await fetch(`${ORIGIN}/`)).ok, 30000, 'vite preview')
        browser = await launchChrome({ tool: 'seo-rendered' })
        const { page } = browser
        for (const route of routes) {
            const fail = (msg) => errors.push(`${route}: ${msg}`)
            const loaded = page.once('Page.loadEventFired', PAGE_TIMEOUT)
            await page.send('Page.navigate', { url: `${ORIGIN}${route}` })
            try { await loaded } catch (e) { fail(e.message); continue }
            let got
            try {
                got = await waitFor(async () => { const v = await page.evaluate(INSPECT); return v?.mounted ? v : null }, PAGE_TIMEOUT, 'React to mount')
            } catch (e) { fail(e.message); continue }
            await sleep(300) // let useSEO's effect settle after the first commit
            got = await page.evaluate(INSPECT)

            const html = fs.readFileSync(routeFile(route), 'utf8')
            const shell = staticShell(html)
            if (shell || route === '/' || routeShellMarkup(route)) {
                for (const problem of shellContentProblems(shell, route)) fail(problem)
                if (shell) {
                    const differences = await page.evaluate(`(${compareShell})(${JSON.stringify(shell)})`)
                    for (const difference of differences) fail(difference)
                }
            }
            const pre = prerendered(html)
            for (const key of Object.keys(pre)) {
                if (String(got[key]) !== String(pre[key])) fail(`after JS ${key} is "${got[key]}", prerendered "${pre[key]}"`)
            }
            const expectedSocial = staticSocial(html)
            const keys = new Set([...expectedSocial, ...got.social].map(([key]) => key))
            for (const key of keys) {
                const before = socialValues(expectedSocial, key)
                const after = socialValues(got.social, key)
                if (JSON.stringify(after) !== JSON.stringify(before)) fail(`after JS ${key} is ${JSON.stringify(after)}, prerendered ${JSON.stringify(before)}`)
            }
            const seo = routeHeads.get(route)
            if (got.canonical !== `${SITE}${seo?.path || route}`) fail(`canonical ${got.canonical} is not the canonical route URL`)
            if (Boolean(seo?.noindex) !== /noindex/i.test(got.robots || '')) fail('indexing protection changed after JS')
            if (seo?.noindex) continue
            if (got.h1.length !== 1) fail(`expected one visible <h1>, found ${got.h1.length} (${got.h1.join(' | ')})`)
            else if (isRepeated(got.h1[0])) fail(`<h1> text repeats itself: "${got.h1[0]}"`)
            const nodes = []
            for (const json of got.jsonLd) {
                try { const data = JSON.parse(json); nodes.push(...(data['@graph'] || [data])) } catch (e) { fail(`JSON-LD after JS does not parse: ${e.message}`) }
            }
            for (const type of ['Person', 'WebSite']) {
                const n = nodes.filter((x) => [].concat(x['@type']).includes(type)).length
                if (n !== 1) fail(`after JS expected one ${type} JSON-LD node, found ${n}`)
            }
            for (const href of got.links) {
                const u = new URL(href)
                if (!/^https?:$/.test(u.protocol) || (u.origin !== ORIGIN && u.origin !== SITE)) continue
                if (u.pathname.startsWith('/api/')) continue
                if (!linkTargetExists(u.pathname)) fail(`internal link to ${u.pathname} has no page`)
            }
        }
    } finally {
        await browser?.close()
        server.kill()
    }
    if (errors.length) {
        console.error(`seo-rendered: ${errors.length} problem(s)\n  ${errors.join('\n  ')}`)
        process.exit(1)
    }
    console.log(`seo-rendered: ${routes.length} routes OK after JS (head, shell content, heading, JSON-LD, internal links)`)
}

main().catch((error) => { console.error(error.message); process.exit(1) })
