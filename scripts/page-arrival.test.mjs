// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// How a page arrives (src/lib/pageArrival.js, D-250), in real Chrome.
//   npm run test:arrival   (CHROME_PATH if Chrome is not in the usual place)
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import http from 'node:http'
import { after, before, beforeEach, test } from 'node:test'
import { launchChrome, sleep } from './chrome.mjs'

const script = readFileSync(new URL('../src/lib/pageArrival.js', import.meta.url), 'utf8')
// What moves is noted straight after the script, before it can finish.
const NOTE = `window.moving = () => document.getAnimations().map((a) => ({
    text: a.effect.target.textContent, fades: 'opacity' in a.effect.getKeyframes()[0], from: Number(a.effect.getKeyframes()[0].opacity ?? 1), end: a.effect.getComputedTiming().endTime }))
window.first = window.moving()
window.seen = []
;(function look() { window.seen.push(Math.round(window.scrollY)); requestAnimationFrame(look) })()`
const page = (withScript) => `<!doctype html><html class="route-home"><meta charset="utf-8">
<style>body{margin:0}h1,p{margin:0;height:100px}html{scroll-behavior:smooth}</style>
<div id="root"><div id="home-shell"><main><h1>Title</h1>${Array.from({ length: 30 }, (_, i) => `<p>Text ${i}</p>`).join('')}
<div id="home-lower" hidden><p id="low">Lower</p><div style="height:3000px"></div></div></main></div>
<header id="site-header" style="position:fixed"><nav><a href="/">Gaurav</a><a href="/projects">Projects</a></nav></header></div>
${withScript ? `<script>${script}</script>` : ''}<script>${NOTE}</script>`

let server, chrome, origin
const run = (expression) => chrome.page.evaluate(expression)
const media = (value) => chrome.page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] })
const load = async (method, params) => {
    const loaded = chrome.page.once('Page.loadEventFired', 10000)
    await chrome.page.send(method, params)
    await loaded
}
const open = (path = '/') => load('Page.navigate', { url: origin + path })

before(async () => {
    server = http.createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(page(!req.url.includes('plain'))) })
    await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve) })
    origin = `http://127.0.0.1:${server.address().port}`
    chrome = await launchChrome()
    await chrome.page.send('Emulation.setDeviceMetricsOverride', { width: 400, height: 800, deviceScaleFactor: 1, mobile: false })
})
after(async () => { await chrome?.close(); server?.close() })
beforeEach(async () => {
    await media('no-preference')
    await open()
    await run('sessionStorage.clear()')
})

test('only the text on screen moves, the title never fades, and it is over within 500ms', async () => {
    const now = await run('window.first')
    assert.deepEqual(now.map(({ text }) => text), ['Title', ...Array.from({ length: 7 }, (_, i) => `Text ${i}`)])
    assert.deepEqual(now.map(({ fades }) => fades), [false, ...Array(7).fill(true)])
    assert.ok(now.every(({ from }) => from > 0), 'nothing starts invisible, so nothing is painted late')
    assert.ok(Math.max(...now.map(({ end }) => end)) <= 500)
    await sleep(700)
    assert.equal(await run('window.moving().length'), 0)
    assert.equal(await run(`document.querySelectorAll('main [style*="opacity"]').length`), 0, 'nothing is left behind')
})

test('a page change is quicker, and each play ends the last one', async () => {
    const [one, five] = await run(`(() => {
        const main = document.querySelector('main')
        const look = () => { const list = window.moving(); return [list.length, Math.max(...list.map((a) => a.end))] }
        window.pageArrival.play(main, true)
        const first = look()
        for (let i = 0; i < 4; i++) window.pageArrival.play(main, true)
        return [first, look()]
    })()`)
    assert.equal(one[0], 8)
    assert.deepEqual(five, one)
    assert.ok(Math.round(one[1]) <= 300, `ends at ${one[1]}ms`)
})

test('a refresh keeps its place from the first paint; a new visit leaves the lower part off', async () => {
    const lower = 'document.querySelector("#home-lower").hidden'
    assert.equal(await run(lower), true)
    await run(`sessionStorage.setItem('scroll-positions', JSON.stringify({ 'default:/': 3400 }))`)
    await load('Page.reload')
    await sleep(200)
    assert.equal(await run(lower), false)
    assert.deepEqual(await run('[...new Set(window.seen)]'), [3400])
})

test('reduced motion, a hidden tab and leaving the page: the text is simply there', async () => {
    assert.equal(await run(`(() => {
        window.pageArrival.play(document.querySelector('main'), true)
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
        document.dispatchEvent(new Event('visibilitychange'))
        const hidden = document.getAnimations().length
        delete document.visibilityState
        document.dispatchEvent(new Event('visibilitychange'))
        return hidden + document.getAnimations().length
    })()`), 0)
    assert.equal(await run(`(() => {
        window.pageArrival.play(document.querySelector('main'), true)
        window.dispatchEvent(new Event('pagehide'))
        return document.getAnimations().length
    })()`), 0)
    await media('reduce')
    await open()
    assert.equal(await run('window.first.length'), 0)
})

test('without the script every line is visible', async () => {
    await open('/?plain')
    assert.equal(await run(`[...document.querySelectorAll('h1,main > p')].every((el) => getComputedStyle(el).opacity === '1')`), true)
})

test('the header marks the current page', async () => {
    await open('/projects/instax')
    assert.deepEqual(await run(`[...document.querySelectorAll('#site-header a')].map((a) => a.getAttribute('aria-current'))`), [null, 'true'])
})
