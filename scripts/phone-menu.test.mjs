// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The phone menu (D-246) in a real browser: open, choose a page, Escape, fast
// taps, the back button and a widening screen. The bar, the menu and their styles
// are the real ones; sign-in and the page files are stand-ins.
// Needs local Chrome (CHROME_PATH).  npm run test:menu
import assert from 'node:assert/strict'
import http from 'node:http'
import path from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { launchChrome, sleep, waitFor } from './chrome.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const STANDINS = {
    useAuth: 'export default () => ({ user: null, isAuthenticated: false, sessionResolved: true, openAuthDialog: () => { window.signIn = true } })',
    routeChunks: 'export const ProjectDetail = { preload: async () => {} }; export const preloadRoute = (path) => { window.asked.push(path); return new Promise((r) => { setTimeout(r, window.slow || 0) }) }',
}
let chrome
let server
let origin
const run = (expression) => chrome.page.evaluate(expression)
const size = (width, height) => chrome.page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 720 })
const calm = (value) => chrome.page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: value ? 'reduce' : 'no-preference' }] })
const key = async (name, modifiers = 0) => {
    for (const type of ['keyDown', 'keyUp']) await chrome.page.send('Input.dispatchKeyEvent', { type, key: name, code: name, windowsVirtualKeyCode: name === 'Tab' ? 9 : 27, modifiers })
}
const state = () => run('window.look()')
const settled = (open) => waitFor(async () => { const s = await state(); return s.open === open && (open ? s.path === 'none' : !s.drawn) && s }, 6000, open ? 'the open menu' : 'the closed menu')
const tap = (selector) => run(`document.querySelector('${selector}').click()`)
const openMenu = async () => { await tap('.st-menu-button'); return settled(true) }

before(async () => {
    const out = await build({
        stdin: {
            contents: `
                import './src/styles/tokens.css'
                import './src/index.css'
                import { useEffect } from 'react'
                import { createRoot } from 'react-dom/client'
                import { useLocation } from 'react-router-dom'
                import Router from './src/components/chrome/ViewTransitionRouter'
                import Navbar from './src/components/layout/Navbar'
                window.asked = []
                function Page() {
                    const { pathname } = useLocation()
                    useEffect(() => { window.ready = true }, [])
                    return <div id="main-content" tabIndex={-1} style={{ height: 3000, paddingTop: 100 }}><h1>{pathname}</h1><a href="#x">In the page</a></div>
                }
                createRoot(document.getElementById('root')).render(<Router><Navbar /><Page /></Router>)
                window.look = () => {
                    const menu = document.querySelector('.st-menu')
                    const button = document.querySelector('.st-menu-button')
                    const path = menu && getComputedStyle(menu).clipPath
                    return {
                        open: button.getAttribute('aria-expanded') === 'true', drawn: Boolean(menu) && getComputedStyle(menu).visibility === 'visible', path,
                        label: button.getAttribute('aria-label'), locked: getComputedStyle(document.documentElement).overflowY === 'hidden', inert: document.getElementById('main-content').inert,
                        focus: document.activeElement.className || document.activeElement.id || document.activeElement.tagName, y: window.scrollY, page: window.location.pathname,
                        here: menu && [...menu.querySelectorAll('.st-stop[data-here] b')].map((el) => el.textContent).join(), names: menu ? menu.querySelectorAll('.st-stop.is-in').length : 0,
                    }
                }
            `,
            resolveDir: root, loader: 'jsx',
        },
        bundle: true, write: false, outdir: 'out', format: 'esm', splitting: false, jsx: 'automatic', external: ['*.woff2'],
        define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' }, logLevel: 'silent',
        plugins: [{
            name: 'stand-ins',
            setup(b) {
                b.onResolve({ filter: /\/(useAuth|routeChunks)$/ }, ({ path: p }) => ({ path: p.split('/').pop(), namespace: 'stand-in' }))
                b.onLoad({ filter: /.*/, namespace: 'stand-in' }, ({ path: p }) => ({ contents: STANDINS[p], loader: 'js' }))
            },
        }],
    })
    const file = (ext) => out.outputFiles.find((f) => f.path.endsWith(ext)).text
    const page = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/app.css"><body><div id="root"></div><script type="module" src="/app.js"></script>'
    server = http.createServer((req, res) => {
        const [type, body] = req.url === '/app.js' ? ['text/javascript', file('.js')] : req.url === '/app.css' ? ['text/css', file('.css')] : ['text/html', page]
        res.writeHead(200, { 'Content-Type': type }).end(body)
    })
    await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve) })
    origin = `http://127.0.0.1:${server.address().port}`
    chrome = await launchChrome()
})
after(async () => {
    await chrome?.close()
    server?.close()
})
beforeEach(async () => {
    await size(390, 780)
    await calm(false)
    await chrome.page.send('Page.navigate', { url: 'about:blank' })
    await chrome.page.send('Page.navigate', { url: `${origin}/booknow` })
    await waitFor(() => run('Boolean(window.ready && document.querySelector(".st-menu"))').catch(() => false), 8000, 'the page')
})

test('opens: the page behind is locked, the names are sewn on, and the current one is marked', async () => {
    await run('window.scrollTo({ top: 500, behavior: "instant" })')
    const open = await openMenu()
    await sleep(1300)
    const s = await state()
    assert.deepEqual([open.path, s.label, s.locked, s.inert, s.names, s.y], ['none', 'Close menu', true, true, 5, 500])
    assert.equal(s.here, 'Services', '/booknow belongs to Services')
})

test('choosing a page asks for it at once, changes it behind the cloth, then lifts', async () => {
    await openMenu()
    await sleep(1200)
    await tap('.st-stop[href="/blog"]')
    const early = await state()
    assert.deepEqual([await run('window.asked.at(-1)'), early.page, early.open, early.here], ['/blog', '/booknow', true, 'Blog'])
    const changed = await waitFor(async () => { const s = await state(); return s.page === '/blog' && s }, 3000, 'the new page')
    assert.ok(changed.drawn, 'the cloth still covers the page as it changes')
    const s = await settled(false)
    assert.deepEqual([s.drawn, s.locked, s.inert, s.focus], [false, false, false, 'main-content'])
    assert.equal(await run('document.querySelector("h1").textContent'), '/blog')
})

test('a page that never arrives does not hold the menu', async () => {
    await run('window.slow = 60000')
    await openMenu()
    await tap('.st-stop[href="/about"]')
    const s = await settled(false)
    assert.deepEqual([s.page, s.locked], ['/about', false])
})

test('Escape closes it, keeps the scroll position and gives focus back to the button', async () => {
    await run('window.scrollTo({ top: 700, behavior: "instant" })')
    await openMenu()
    await key('Escape')
    const s = await settled(false)
    assert.deepEqual([s.drawn, s.focus, s.y, s.page, s.locked], [false, 'st-menu-button', 700, '/booknow', false])
})

test('the page behind cannot be tapped while the cloth is still falling', async () => {
    await tap('.st-menu-button')
    assert.equal(await run('document.elementFromPoint(195, 700).className'), 'st-shield')
})

test('a press that never becomes a tap leaves the closed menu out of reach', async () => {
    const look = () => run("(() => { const m = document.querySelector('.st-menu'); return [m.inert, getComputedStyle(m).visibility, m.style.clipPath] })()")
    await run("document.querySelector('.st-menu-button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))")
    assert.deepEqual((await look()).slice(0, 2), [false, 'visible'])
    await sleep(850)
    assert.deepEqual((await look()).slice(0, 2), [true, 'hidden'])
    // Opened and closed at once: the timer must not hide the cloth while it lifts.
    await run("document.querySelector('.st-menu-button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))")
    await tap('.st-menu-button')
    await sleep(560)
    await tap('.st-menu-button')
    await sleep(170)
    assert.equal((await look())[1], 'visible')
    await settled(false)
})

test('Tab stays in the header and the menu', async () => {
    await openMenu()
    const seen = []
    for (let i = 0; i < 14; i += 1) {
        await key('Tab')
        seen.push(await run('document.activeElement.closest("#site-header, #site-menu")?.id ?? document.activeElement.tagName'))
    }
    assert.deepEqual([...new Set(seen)].sort(), ['site-header', 'site-menu'])
})

test('fast taps turn the cloth round where it is, without a jump', async () => {
    const heights = await run(`new Promise((done) => {
        const button = document.querySelector('.st-menu-button'), menu = document.querySelector('.st-menu'), seen = []
        const start = performance.now(), taps = [0, 160, 300, 420, 560]
        const step = () => {
            const t = performance.now() - start
            while (taps.length && t >= taps[0]) { taps.shift(); button.click() }
            seen.push([t, menu.style.clipPath === 'none' ? 870 : Number(/V([\\d.]+)/.exec(menu.style.clipPath)?.[1] ?? 0)])
            t < 700 ? requestAnimationFrame(step) : done(seen)
        }
        step()
    })`)
    const jumps = heights.slice(1).map(([t, h], i) => Math.abs(h - heights[i][1]) / Math.max(16, t - heights[i][0]))
    assert.ok(Math.max(...jumps) < 6, `fastest move ${Math.max(...jumps).toFixed(1)} px a millisecond`)
    const s = await settled(true)
    assert.equal(s.path, 'none')
})

test('the back button and a wider screen close it and never leave the page locked', async () => {
    await openMenu()
    await tap('.st-stop[href="/blog"]')
    await settled(false)
    await openMenu()
    await run('window.history.back()')
    const back = await settled(false)
    assert.deepEqual([back.page, back.locked, back.inert], ['/booknow', false, false])
    await openMenu()
    await size(800, 390)
    const wide = await settled(false)
    assert.deepEqual([wide.locked, wide.inert], [false, false])
})

test('reduced motion: it is simply there, and simply gone', async () => {
    await calm(true)
    await tap('.st-menu-button')
    await sleep(60)
    const open = await state()
    assert.deepEqual([open.path, open.names], ['none', 5])
    await tap('.st-stop[href="/about"]')
    const s = await settled(false)
    assert.deepEqual([s.page, s.drawn], ['/about', false])
})
