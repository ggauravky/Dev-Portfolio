// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Sections that open and close (D-245) in a real browser: lib/unfold.ts through
// controls/Disclosure, and the way Journey uses it (hidden="until-found").
// Needs local Chrome (CHROME_PATH).  npm run test:unfold
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { launchChrome, sleep } from './chrome.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const TALL = 900
let chrome
let dir
const run = (expression) => chrome.page.evaluate(expression)
const reload = async (hash = '') => {
    await chrome.page.send('Page.navigate', { url: 'about:blank' })
    const loaded = chrome.page.once('Page.loadEventFired', 10000)
    await chrome.page.send('Page.navigate', { url: pathToFileURL(path.join(dir, 'index.html')).href + hash })
    await loaded
    for (let i = 0; i < 50 && !(await run('Boolean(window.ready)')); i += 1) await sleep(50)
}
// Clicks `id` at the given times and records every frame.
const record = (id, clicks = [0], ms = 500) => run(`window.record('${id}', ${JSON.stringify(clicks)}, ${ms})`)
const heights = (frames) => frames.map((frame) => frame.height)
const steady = (values, way) => values.every((value, i) => !i || (value - values[i - 1]) * way >= -0.6)

before(async () => {
    const out = await build({
        stdin: {
            contents: `
                import './src/styles/tokens.css'
                import './src/styles/unfold.css'
                import { useEffect, useLayoutEffect, useRef, useState } from 'react'
                import { createRoot } from 'react-dom/client'
                import Disclosure from './src/components/controls/Disclosure'
                import { unfold } from './src/lib/unfold'
                const Tall = () => <div style={{ height: ${TALL} }}><a href="#x">link</a></div>
                function Entry() {
                    const [open, setOpen] = useState(false)
                    const panel = useRef(null)
                    const drawn = useRef(false)
                    useLayoutEffect(() => {
                        const el = panel.current
                        unfold(el, open, { instant: !drawn.current, reveal: () => el.removeAttribute('hidden'), conceal: () => el.setAttribute('hidden', 'until-found') })
                        drawn.current = true
                    }, [open])
                    return <section id="entry"><button aria-expanded={open} onClick={() => setOpen(!open)}>Entry</button><div ref={panel} className="ds-unfold"><div><Tall /></div></div></section>
                }
                function App() {
                    useEffect(() => { window.ready = true }, [])
                    return <><Entry /><section id="details"><Disclosure id="linked" summary="Details"><Tall /></Disclosure></section><p id="next">Next</p></>
                }
                createRoot(document.getElementById('root')).render(<App />)
                const parts = (id) => ({ button: document.querySelector('#' + id + ' :is(button, summary)'), panel: document.querySelector('#' + id + ' .ds-unfold') })
                window.read = (id) => {
                    const { button, panel } = parts(id)
                    const details = panel.closest('details')
                    const link = panel.querySelector('a')
                    link.focus()
                    return {
                        open: details ? details.open : button.getAttribute('aria-expanded') === 'true', hidden: panel.getAttribute('hidden'), height: panel.getBoundingClientRect().height,
                        reachable: document.activeElement === link, overflow: getComputedStyle(panel).overflow, moving: panel.hasAttribute('data-moving'),
                    }
                }
                window.record = (id, clicks, ms) => new Promise((resolve) => {
                    const { button, panel } = parts(id)
                    const next = document.getElementById('next')
                    const start = performance.now()
                    const frames = []
                    const frame = () => {
                        const at = performance.now() - start
                        const inner = getComputedStyle(panel.firstElementChild)
                        const shut = panel.closest('details')?.open === false
                        frames.push({ at, height: shut ? 0 : panel.getBoundingClientRect().height, opacity: Number(inner.opacity), next: next.getBoundingClientRect().top, button: button.getBoundingClientRect().top })
                        while (clicks.length && clicks[0] <= at) { clicks.shift(); button.click() }
                        if (at < ms) requestAnimationFrame(frame)
                        else resolve(frames)
                    }
                    if (clicks[0] === 0) { clicks.shift(); button.click() }
                    requestAnimationFrame(frame)
                })
            `,
            resolveDir: root, loader: 'tsx',
        },
        bundle: true, write: false, outdir: 'out', format: 'iife', jsx: 'automatic', external: ['*.woff2'],
        define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
    })
    const file = (ext) => out.outputFiles.find((f) => f.path.endsWith(ext)).text
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unfold-'))
    fs.writeFileSync(path.join(dir, 'app.js'), file('.js'))
    fs.writeFileSync(path.join(dir, 'app.css'), file('.css'))
    fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="app.css"><body><div id="root"></div><script src="app.js"></script>')
    chrome = await launchChrome()
})
after(async () => {
    await chrome?.close()
    if (dir) fs.rmSync(dir, { recursive: true, force: true })
})
beforeEach(() => reload())

for (const id of ['entry', 'details']) {
    test(`${id}: opens smoothly to its real height`, async () => {
        const frames = await record(id)
        const all = heights(frames)
        assert.ok(all[0] < TALL / 2, `starts closed, not at ${all[0]}`)
        assert.ok(Math.abs(all.at(-1) - TALL) < 1)
        assert.ok(steady(all, 1), 'never shrinks on the way')
        assert.ok(all.filter((h) => h > 1 && h < TALL - 1).length >= 4, 'has frames in between')
        assert.ok(steady(frames.map((f) => f.next), 1), 'what is below slides along')
        assert.ok(frames.some((f) => f.opacity > 0 && f.opacity < 1), 'fades in')
        const end = await run(`window.read('${id}')`)
        assert.deepEqual([end.open, end.hidden, end.reachable, end.overflow, end.moving], [true, null, true, 'visible', false])
    })

    test(`${id}: closes smoothly, and only then leaves the page`, async () => {
        await record(id)
        const frames = await record(id)
        const all = heights(frames)
        assert.ok(all[0] > TALL / 2)
        assert.equal(all.at(-1), 0)
        assert.ok(steady(all, -1))
        assert.ok(all.filter((h) => h > 1 && h < TALL - 1).length >= 3)
        const end = await run(`window.read('${id}')`)
        assert.deepEqual([end.open, end.reachable], [false, false])
        if (id === 'entry') assert.equal(end.hidden, 'until-found')
    })

    test(`${id}: out of reach as soon as it starts to close`, async () => {
        await record(id)
        await run(`document.querySelector('#${id} :is(button, summary)').click()`)
        assert.equal((await run(`window.read('${id}')`)).reachable, false)
    })

    test(`${id}: fast clicks turn round from where it is`, async () => {
        for (const [clicks, open] of [[[0, 100, 200], true], [[0, 90, 180, 270], false]]) {
            await reload()
            const all = heights(await record(id, clicks, 900))
            assert.ok(Math.max(...all.slice(1).map((h, i) => Math.abs(h - all[i]))) < TALL * 0.6, 'no jump')
            const end = await run(`window.read('${id}')`)
            assert.deepEqual([end.open, Math.round(end.height), end.moving], [open, open ? TALL : 0, false])
        }
    })
}

test('content that grows while open is never cut off', async () => {
    await record('entry')
    assert.equal(await run("(() => { const p = document.querySelector('#entry .ds-unfold'); p.querySelector('div > div').style.height = '1500px'; return Math.round(p.getBoundingClientRect().height) })()"), 1500)
})

test('a link to it opens it', async () => {
    await reload('#linked')
    const { open, height } = await run("window.read('details')")
    assert.deepEqual([open, Math.round(height)], [true, TALL])
})

test('reduced motion: at once, with the same end states', async () => {
    await chrome.page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    try {
        for (const id of ['entry', 'details']) {
            await reload()
            assert.ok(heights(await record(id, [0], 120)).every((h) => h === TALL), id)
            const closing = await record(id, [0], 120)
            assert.ok(heights(closing).every((h) => h === 0), id)
            assert.ok(closing.every((f) => f.next === closing[0].next && f.next < TALL), `${id}: takes no room`)
        }
    } finally {
        await chrome.page.send('Emulation.setEmulatedMedia', { features: [] })
    }
})
