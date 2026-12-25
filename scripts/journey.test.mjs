// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// The Journey page (D-251): its groups, photos and certificates, and in real
// Chrome the popup that steps through one entry's photos.
//   npm run test:journey   (CHROME_PATH if Chrome is not in the usual place)
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import sharp from 'sharp'
import { launchChrome, sleep, waitFor } from './chrome.mjs'
import { journeyData } from '../src/data/journeyData.js'
import { DOCUMENTS, documentOf } from '../src/data/documents.js'
import { PICTURE_SIZES } from '../src/data/journeyPhotos.js'
import { GROUPS, briefOf, documentsOf, groupOf, isBig, photosOf, rowsOf, stripCopy, stripPhotoOf } from '../src/lib/journey.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const file = (src) => path.join(root, 'public', src)
const entry = (id) => journeyData.find((e) => e.id === id)
const names = (list) => list.map((src) => path.basename(src))

test('every category has a group, and old category links still work', () => {
    for (const { id, category } of journeyData) assert.ok(groupOf(category), `${id}: ${category}`)
    for (const group of Object.keys(GROUPS)) assert.equal(groupOf(group), group)
    assert.equal(groupOf('Workshops'), 'Events')
    assert.equal(groupOf('Open Source'), 'Open source')
    assert.equal(groupOf('Certifications'), 'Learning')
    assert.equal(groupOf('nothing'), null)
    assert.equal(groupOf(null), null)
})

test('every picture has its real size, and the strip its small copies', async () => {
    for (const src of new Set(journeyData.flatMap((e) => [...photosOf(e), ...documentsOf(e)]))) {
        const shown = DOCUMENTS[src]?.size ? file(documentOf(src).view) : file(src)
        const { width, height, orientation = 1 } = await sharp(shown).metadata()
        const real = orientation >= 5 ? height / width : width / height
        const [w, h] = PICTURE_SIZES[src] ?? assert.fail(`${src} is not in journeyPhotos.js`)
        assert.ok(Math.abs(w / h - real) < 0.02, `${src}: ${w}x${h}, really ${real}`)
    }
    for (const e of journeyData.filter(isBig)) assert.ok(existsSync(file(stripCopy(stripPhotoOf(e)))), e.id)
})

test('the three corrected entries', () => {
    const paytm = entry('build-with-swytchcode-paytm-2026')
    assert.deepEqual(names(photosOf(paytm)), ['paytmhack1.png', 'paytmhack2.png', 'paytmhack3.png', 'love.png'])
    const nerds = entry('nerds-hack-days-kanoonmate-2026')
    assert.deepEqual(names(photosOf(nerds)), ['nerdhack1.png', 'nerdhack2-upright.png', 'nerdhack3.png', 'nerdhack4.jpeg'])
    assert.equal(nerds.projectUrl, 'https://realkanoonmate.vercel.app/')
    for (const e of [paytm, nerds]) assert.deepEqual([e.certificateUrl || null, documentsOf(e)], [null, []], e.id)
    assert.deepEqual(documentsOf(entry('ashoksoft-fullstack-intern-2026')).map((src) => documentOf(src).label), ['Offer letter', 'Completion certificate'])
    assert.ok(existsSync(file('/images/journey/nerdhack2.png')), 'the original stays')
})

test('a certificate link is never a repository or an app', () => {
    for (const { id, certificateUrl = '' } of journeyData) assert.doesNotMatch(certificateUrl, /github\.com|vercel\.app/, id)
})

test('the short text is whole sentences, and nothing is lost or repeated', () => {
    for (const { id, description } of journeyData) {
        const [brief, rest] = briefOf(description)
        assert.match(brief, /[.!?]$/, id)
        assert.equal([brief, rest].filter(Boolean).join(' '), description.split(/\s+/).join(' '), id)
    }
})

test('a row holds its photos at one height, and four fit one line', () => {
    const total = (row) => row.reduce((sum, { share }) => sum + share, 0)
    const four = rowsOf([0.75, 1.33, 1.33, 1.78], 4)
    assert.deepEqual(four.map(({ gaps }) => gaps), [3, 3, 3, 3])
    assert.ok(Math.abs(total(four) - 1) < 1e-9)
    assert.deepEqual(rowsOf([0.75, 1.33, 1.33, 1.78], 2).map(({ gaps }) => gaps), [1, 1, 1, 1])
    assert.deepEqual(rowsOf([1, 1, 1, 1, 1, 1, 1], 4).map(({ gaps }) => gaps), [2, 2, 2, 3, 3, 3, 3])
    // On a phone the photo that stands alone is the widest.
    assert.deepEqual(rowsOf([0.75, 1, 1.78], 2).map(({ gaps }) => gaps), [1, 1, 0])
    assert.ok(Math.abs(four[0].share / four[1].share - 0.75 / 1.33) < 1e-9, 'its own shape')
})

let chrome, server, origin
const run = (expression) => chrome.page.evaluate(expression)
before(async () => {
    const out = await build({
        stdin: {
            contents: `
                import './src/styles/tokens.css'
                import { createRoot } from 'react-dom/client'
                import DocumentLink from './src/components/documents/DocumentLink'
                const set = [1, 2, 3].map((n) => ({ src: '/p' + n + '.png', title: 'Photo ' + n, size: [300, 200] }))
                createRoot(document.getElementById('root')).render(<>
                    {set.map((one) => <DocumentLink key={one.src} {...one} among={set}>{one.title}</DocumentLink>)}
                    <DocumentLink id="again" {...set[0]}>Again</DocumentLink>
                </>)
                window.read = () => ({
                    open: document.querySelectorAll('dialog[open]').length, title: document.querySelector('.dv__title')?.textContent,
                    steps: document.querySelectorAll('.dv__step').length, focus: document.activeElement.textContent, length: history.length })`,
            resolveDir: root, loader: 'tsx',
        },
        bundle: true, write: false, outdir: 'out', format: 'iife', jsx: 'automatic', external: ['*.woff2'],
        define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
    })
    const text = (ext) => out.outputFiles.find((f) => f.path.endsWith(ext)).text
    const picture = await sharp({ create: { width: 300, height: 200, channels: 3, background: '#888' } }).webp().toBuffer()
    server = http.createServer((req, res) => {
        if (req.url === '/app.js') return res.writeHead(200, { 'content-type': 'text/javascript' }).end(text('.js'))
        if (req.url === '/app.css') return res.writeHead(200, { 'content-type': 'text/css' }).end(text('.css'))
        if (req.url.endsWith('.webp')) return res.writeHead(200, { 'content-type': 'image/webp' }).end(picture)
        return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/app.css"><div id="root"></div><script src="/app.js"></script>')
    })
    await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve) })
    origin = `http://127.0.0.1:${server.address().port}`
    chrome = await launchChrome()
    await chrome.page.send('Page.navigate', { url: origin })
    await waitFor(() => run('Boolean(window.read && document.querySelector("a"))'), 8000, 'the page')
})
after(async () => { await chrome?.close(); server?.close() })

const state = async () => { await sleep(150); return run('window.read()') }
const key = async (name) => { await chrome.page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code: name, windowsVirtualKeyCode: { ArrowLeft: 37, ArrowRight: 39 }[name] }); return state() }

test('the popup steps through its set with the buttons and the arrow keys, and Back closes it once', async () => {
    const start = (await state()).length
    await run(`document.querySelectorAll('a')[1].click()`)
    const open = await state()
    assert.deepEqual([open.open, open.title, open.steps, open.length], [1, 'Photo 2', 2, start + 1])
    await run(`document.querySelector('[aria-label="Next"]').click()`)
    assert.equal((await state()).title, 'Photo 3')
    assert.equal((await key('ArrowRight')).title, 'Photo 1', 'round to the first')
    const back = await key('ArrowLeft')
    assert.deepEqual([back.title, back.length], ['Photo 3', start + 1], 'one history entry for the whole visit')
    await run('history.back()')
    const closed = await state()
    assert.deepEqual([closed.open, closed.focus], [0, 'Photo 2'], 'back on the link that opened it')
})

test('a second link to the same file opens one popup, without steps', async () => {
    await run(`document.querySelectorAll('a')[3].click()`)
    const open = await state()
    assert.deepEqual([open.open, open.title, open.steps], [1, 'Photo 1', 0])
    assert.equal((await key('ArrowRight')).title, 'Photo 1')
    await run('history.back()')
    assert.equal((await state()).open, 0)
})
