// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// Home's folded services (D-247) in real Chrome: folded by default, everything in
// the HTML, opening, closing, turning round, and nothing folded in reach of Tab.
// The section, its data and its styles are the real ones.
// Needs local Chrome (CHROME_PATH).  npm run test:fold
import assert from 'node:assert/strict'
import http from 'node:http'
import path from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { launchChrome, sleep, waitFor } from './chrome.mjs'
import { servicesData } from '../src/data/servicesData.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const LABEL = `See all ${servicesData.length} services, from ₹${Math.min(...servicesData.map((s) => s.amount)).toLocaleString('en-IN')}`
const BUTTON = '.hm-edge button'
let chrome
let server
let origin
const run = (expression) => chrome.page.evaluate(expression)
const look = () => run('window.look()')
const press = async (key, code) => {
    const text = key === 'Enter' ? '\r' : undefined
    await chrome.page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, text })
    await chrome.page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code })
}
// detail 1: a pointer's click. A key's has 0.
const click = (selector) => run(`document.querySelector('${selector}').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))`)
const settled = (open) => waitFor(async () => { const s = await look(); return s.open === open && !s.moving && s }, 5000, open ? 'the open section' : 'the folded section')
const visit = async (query = '') => {
    await chrome.page.send('Page.navigate', { url: origin + '/' + query })
    await waitFor(() => run('window.ready === true').catch(() => false), 10000, 'the section')
}

before(async () => {
    const out = await build({
        stdin: {
            contents: `
                import './src/styles/tokens.css'
                import './src/index.css'
                import './src/components/layout/layout.css'
                import './src/components/home/home.css'
                import { useEffect } from 'react'
                import { createRoot } from 'react-dom/client'
                import { renderToStaticMarkup } from 'react-dom/server'
                import { MemoryRouter } from 'react-router-dom'
                import HomeServices from './src/components/home/HomeServices'
                const Page = () => {
                    useEffect(() => { window.ready = true }, [])
                    return <MemoryRouter><div className="ds-page ds-page--column"><div style={{ height: 900 }} /><HomeServices /><div style={{ height: 1500 }} /></div></MemoryRouter>
                }
                import('./src/components/home/foldMotion').then(() => setTimeout(() => { window.motionReady = true }, 50))
                const at = document.getElementById('root')
                // What the build writes: no script has run on it.
                if (window.location.search === '?static') { at.innerHTML = renderToStaticMarkup(<Page />); window.ready = true } else createRoot(at).render(<Page />)
                window.look = () => {
                    const fold = document.querySelector('.hm-fold')
                    const button = document.querySelector('${BUTTON}')
                    return {
                        open: button.getAttribute('aria-expanded') === 'true', moving: fold.hasAttribute('data-moving'), fixed: fold.style.height,
                        height: fold.getBoundingClientRect().height, real: fold.querySelector('ul').getBoundingClientRect().height, inert: fold.querySelector('ul').inert,
                        controls: button.getAttribute('aria-controls') === fold.querySelector('ul').id, label: button.textContent, tall: button.offsetHeight,
                        titles: [...document.querySelectorAll('.hm-services h3')].map((el) => el.textContent), names: document.querySelector('.hm-edge__names').textContent,
                        focus: document.activeElement.textContent, inFold: fold.contains(document.activeElement), y: window.scrollY,
                        buttonTop: button.getBoundingClientRect().top, sectionTop: document.querySelector('.hm-services').getBoundingClientRect().top,
                        away: document.documentElement.classList.contains('pill-away'), wide: document.documentElement.scrollWidth > window.innerWidth,
                    }
                }
            `,
            resolveDir: root, loader: 'jsx',
        },
        bundle: true, write: false, outdir: 'out', format: 'esm', jsx: 'automatic', external: ['*.woff2'],
        define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' }, logLevel: 'silent',
        plugins: [{
            name: 'stand-ins',
            setup(b) {
                b.onResolve({ filter: /^virtual:home-data$/ }, () => ({ path: 'home', namespace: 'stand-in' }))
                b.onLoad({ filter: /.*/, namespace: 'stand-in' }, () => ({ contents: 'export default { exampleTitles: {} }', loader: 'js' }))
            },
        }],
    })
    const file = (ext) => out.outputFiles.find((f) => f.path.endsWith(ext)).text
    server = http.createServer((req, res) => {
        const page = `<!doctype html><html class="${req.url === '/?static' ? '' : 'intro'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/app.css"><body><div id="root"></div><script type="module" src="/app.js"></script>`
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
    await chrome.page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 1, mobile: true })
    await chrome.page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
    await visit()
    await run('sessionStorage.clear()')
    await visit()
    await run("document.querySelector('.hm-services').scrollIntoView({ behavior: 'instant' })")
    await waitFor(() => run('window.motionReady === true'), 5000, 'the motion') // its file loads after the page
})

test('folded by default, with every service in the HTML and the count and price from the data', async () => {
    const s = await look()
    assert.equal(s.open, false)
    assert.deepEqual(s.titles, servicesData.map((service) => service.title))
    assert.equal(s.label, LABEL)
    assert.equal(s.names, 'Backend, Full Stack, AI / Data Science')
    assert.ok(s.height > 80 && s.height < 120, `the peek is ${s.height}px`)
    assert.ok(s.inert && s.controls && s.tall >= 44)
})

test('without a script everything is there and there is no button', async () => {
    await visit('?static')
    const s = await look()
    assert.equal(s.height, s.real)
    assert.equal(s.tall, 0)
    assert.equal(await run("[...document.querySelectorAll('.hm-fold li')].every((el) => getComputedStyle(el).opacity === '1')"), true)
})

test('folded services cannot be reached: Tab goes from the first service to the button', async () => {
    await run("[...document.querySelectorAll('.hm-services .ds-button')][0].focus()")
    await press('Tab', 9)
    assert.equal((await look()).focus, LABEL)
    assert.equal(await run("(() => { document.querySelector('.hm-fold summary').focus(); return document.querySelector('.hm-fold').contains(document.activeElement) })()"), false)
})

test('opens to its real height, then lets a service grow; the page keeps its place', async () => {
    const before = await look()
    await click(BUTTON)
    await sleep(120)
    const mid = await look()
    assert.ok(mid.moving && mid.height > before.height && mid.height < mid.real, 'it unfolds')
    const s = await settled(true)
    assert.deepEqual([s.fixed, s.inert, s.label, s.y], ['', false, 'Show less', before.y])
    assert.equal(s.height, s.real)
    await click('.hm-fold summary')
    await sleep(500)
    const grown = await look()
    assert.ok(grown.height > s.height + 100, 'the details grow it')
    assert.equal(grown.height, grown.real)
})

test('a click on the peek opens it too', async () => {
    const at = await run("(() => { const r = document.querySelector('.hm-fold h3').getBoundingClientRect(); return { x: r.x + 20, y: r.y + 10 } })()")
    for (const type of ['mousePressed', 'mouseReleased']) await chrome.page.send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 })
    await settled(true)
})

test('closing from the end brings the top of the section back, below the header', async () => {
    await click(BUTTON)
    await settled(true)
    await run(`document.querySelector('${BUTTON}').scrollIntoView({ block: 'center', behavior: 'instant' })`)
    await click(BUTTON)
    await settled(false)
    const s = await waitFor(async () => { const now = await look(); return Math.abs(now.sectionTop - 76) < 2 && now }, 4000, 'the top of the section')
    assert.ok(s.buttonTop > 60 && s.buttonTop < 780)
    assert.equal(s.inert, true)
})

test('a click on the way turns it round from where it is', async () => {
    await click(BUTTON)
    await sleep(110)
    const jump = await run(`(async () => { const h = () => document.querySelector('.hm-fold').getBoundingClientRect().height; const was = h(); document.querySelector('${BUTTON}').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); await Promise.resolve(); return [was, h()] })()`)
    assert.ok(Math.abs(jump[0] - jump[1]) < 40, `from ${jump[0]} to ${jump[1]}`)
    await settled(false)
    for (let i = 0; i < 5; i++) { await click(BUTTON); await sleep(60) }
    assert.equal((await settled(true)).fixed, '')
})

test('opened with the keyboard, the next service has the focus', async () => {
    await run(`document.querySelector('${BUTTON}').focus()`)
    await press('Enter', 13)
    const s = await settled(true)
    assert.ok(s.inFold && s.focus.startsWith(servicesData[1].title))
})

test('it stays open for the rest of the visit', async () => {
    await click(BUTTON)
    await settled(true)
    await visit()
    const s = await look()
    assert.deepEqual([s.open, s.moving, s.height === s.real], [true, false, true])
})

test("the assistant's pill leaves while the button is where it stands", async () => {
    await run("window.scrollTo({ top: 0, behavior: 'instant' })")
    await run(`window.scrollBy({ top: document.querySelector('${BUTTON}').getBoundingClientRect().top - 720, behavior: 'instant' })`)
    await waitFor(async () => (await look()).away, 2000, 'the pill to leave')
    await run("window.scrollBy({ top: 200, behavior: 'instant' })")
    await waitFor(async () => !(await look()).away, 2000, 'the pill to return')
})

test('reduced motion is instant, and 320px does not scroll sideways', async () => {
    await chrome.page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await chrome.page.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true })
    assert.equal((await look()).wide, false)
    await click(BUTTON)
    await sleep(50)
    const s = await look()
    assert.deepEqual([s.open, s.moving, s.height === s.real, s.wide], [true, false, true, false])
    await click(BUTTON)
    await sleep(50)
    assert.deepEqual([(await look()).open, (await look()).moving], [false, false])
})
