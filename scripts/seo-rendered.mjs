// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Rendered SEO check: what a JS-running crawler sees after React mounts.
// Run after `npm run build`:  npm run test:seo:rendered
//
// Serves dist/ with `vite preview` (which mirrors the vercel.json route files)
// and loads every sitemap URL in headless Chrome, driven over the DevTools
// protocol with Node's built-in WebSocket (no extra dependency). For each
// page, once React has mounted (the dock is in the DOM) the live document must:
// - keep the prerendered title, description, canonical, robots and og:image
//   (+ width/height): useSEO must not undo the build's head;
// - have a canonical equal to the page URL;
// - show exactly one visible <h1>, whose text is not doubled;
// - stay indexable, with JSON-LD that parses and holds one Person and one WebSite;
// - link only to same-site paths that have a prerendered page or static file.
//
// Chrome: CHROME_PATH, else the usual install paths. SEO_RENDERED_ROUTES=a,b
// checks only those paths.

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const SITE = 'https://ggauravky.vercel.app'
const PORT = Number(process.env.SEO_RENDERED_PORT || 4189)
const ORIGIN = `http://localhost:${PORT}`
const PAGE_TIMEOUT = 20000
// Chrome picks a free DevTools port (--remote-debugging-port=0) and writes it
// to <profile>/DevToolsActivePort. It may listen on ::1 only, so use the name.
let DEBUG = ''

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function findChrome() {
    const candidates = [
        process.env.CHROME_PATH,
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
    ].filter(Boolean)
    const found = candidates.find((c) => fs.existsSync(c))
    if (!found) throw new Error('seo-rendered: no Chrome found; set CHROME_PATH')
    return found
}

async function waitFor(fn, ms, what) {
    const end = Date.now() + ms
    while (Date.now() < end) {
        try { const v = await fn(); if (v) return v } catch { /* retry */ }
        await sleep(200)
    }
    throw new Error(`seo-rendered: timed out waiting for ${what}`)
}

/** Asks Chrome to quit over the protocol (kill() leaves child processes on Windows). */
async function closeBrowser() {
    if (!DEBUG) return
    try {
        const { webSocketDebuggerUrl } = await (await fetch(`${DEBUG}/json/version`)).json()
        const ws = new WebSocket(webSocketDebuggerUrl)
        await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
        ws.send(JSON.stringify({ id: 1, method: 'Browser.close' }))
        await sleep(500)
    } catch { /* already gone */ }
}

/** Minimal DevTools-protocol client over one page target. */
async function openPage() {
    const targets = await waitFor(async () => (await fetch(`${DEBUG}/json/list`)).json(), 20000, 'Chrome')
    const page = targets.find((t) => t.type === 'page')
    const ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
    let id = 0
    const pending = new Map()
    const listeners = new Set()
    ws.onmessage = ({ data }) => {
        const msg = JSON.parse(data)
        if (msg.id && pending.has(msg.id)) {
            const { resolve, reject } = pending.get(msg.id)
            pending.delete(msg.id)
            msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)
        } else if (msg.method) listeners.forEach((l) => l(msg))
    }
    const send = (method, params = {}) => new Promise((resolve, reject) => {
        const n = ++id
        pending.set(n, { resolve, reject })
        ws.send(JSON.stringify({ id: n, method, params }))
    })
    const once = (method, ms) => new Promise((resolve, reject) => {
        const timer = setTimeout(() => { listeners.delete(l); reject(new Error(`timed out waiting for ${method}`)) }, ms)
        const l = (msg) => { if (msg.method === method) { clearTimeout(timer); listeners.delete(l); resolve(msg.params) } }
        listeners.add(l)
    })
    await send('Page.enable')
    await send('Runtime.enable')
    const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value
    return { send, once, evaluate, close: () => ws.close() }
}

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
        ogImage: meta('property', 'og:image'),
        ogWidth: meta('property', 'og:image:width'),
        ogHeight: meta('property', 'og:image:height'),
        h1: [...document.querySelectorAll('h1')].filter(visible).map((h) => h.textContent.trim()),
        links: [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.href))],
        jsonLd: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent),
    }
})()`

const pick = (html, re) => html.match(re)?.[1] ?? null
/** "AbcAbc" or "Abc Abc": text that is a copy of itself (e.g. an sr-only twin). */
const isRepeated = (text) => {
    const t = String(text).replace(/s+/g, '')
    return t.length >= 4 && t.length % 2 === 0 && t.slice(0, t.length / 2) === t.slice(t.length / 2)
}
const decode = (s) => (s == null ? s : s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))
const prerendered = (html) => ({
    title: decode(pick(html, /<title>([^<]*)<\/title>/)),
    description: decode(pick(html, /<meta name="description" content="([^"]*)"/)),
    canonical: decode(pick(html, /<link rel="canonical" href="([^"]*)"/)),
    robots: decode(pick(html, /<meta name="robots" content="([^"]*)"/)),
    ogImage: decode(pick(html, /<meta property="og:image" content="([^"]*)"/)),
    ogWidth: pick(html, /<meta property="og:image:width" content="([^"]*)"/),
    ogHeight: pick(html, /<meta property="og:image:height" content="([^"]*)"/),
})

const routeFile = (route) => (route === '/' ? path.join(dist, 'index.html') : path.join(dist, route, 'index.html'))
const linkTargetExists = (pathname) => {
    const clean = decodeURIComponent(pathname).replace(/\/+$/, '') || '/'
    if (fs.existsSync(routeFile(clean))) return true
    const file = path.join(dist, clean)
    return fs.existsSync(file) && fs.statSync(file).isFile()
}

async function main() {
    if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('seo-rendered: run `npm run build` first')
    const sitemap = fs.readFileSync(path.join(root, 'public', 'sitemap.xml'), 'utf8')
    let routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
    if (process.env.SEO_RENDERED_ROUTES) routes = process.env.SEO_RENDERED_ROUTES.split(',').map((r) => r.trim())

    const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
    const server = spawn(process.execPath, [vite, 'preview', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'ignore' })
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'seo-rendered-'))
    const chrome = spawn(findChrome(), [
        '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
        '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,900', 'about:blank',
    ], { stdio: 'ignore' })
    const errors = []
    let page
    try {
        await waitFor(async () => (await fetch(`${ORIGIN}/`)).ok, 30000, 'vite preview')
        const portFile = path.join(profile, 'DevToolsActivePort')
        // First line of the file is the port.
        const debugPort = await waitFor(() => fs.existsSync(portFile) && fs.readFileSync(portFile, 'utf8').split(/\s+/)[0], 20000, 'Chrome to start')
        DEBUG = `http://localhost:${debugPort}`
        page = await openPage()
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

            const pre = prerendered(fs.readFileSync(routeFile(route), 'utf8'))
            for (const key of Object.keys(pre)) {
                if (String(got[key]) !== String(pre[key])) fail(`after JS ${key} is "${got[key]}", prerendered "${pre[key]}"`)
            }
            if (got.canonical !== `${SITE}${route}`) fail(`canonical ${got.canonical} is not the page URL`)
            if (got.h1.length !== 1) fail(`expected one visible <h1>, found ${got.h1.length} (${got.h1.join(' | ')})`)
            else if (isRepeated(got.h1[0])) fail(`<h1> text repeats itself: "${got.h1[0]}"`)
            if (/noindex/i.test(got.robots || '')) fail('noindex after JS')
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
        page?.close()
        await closeBrowser()
        chrome.kill()
        server.kill()
        // Windows keeps Chrome's profile locked for a moment after exit.
        for (let i = 0; i < 10; i += 1) {
            await sleep(300)
            try { fs.rmSync(profile, { recursive: true, force: true }); break } catch { /* still locked */ }
        }
    }
    if (errors.length) {
        console.error(`seo-rendered: ${errors.length} problem(s)\n  ${errors.join('\n  ')}`)
        process.exit(1)
    }
    console.log(`seo-rendered: ${routes.length} routes OK after JS (head kept, canonical = URL, one visible h1 not doubled, indexable, JSON-LD, internal links resolve)`)
}

main().catch((error) => { console.error(error.message); process.exit(1) })
