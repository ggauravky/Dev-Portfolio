// The shared CopyButton in a real browser: success, failure, repeated presses,
// reduced motion. Needs local Chrome (CHROME_PATH).  npm run test:copy
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { launchChrome, sleep } from './chrome.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let chrome
let dir
const run = (expression) => chrome.page.evaluate(expression)
const state = (id) => run(`window.read('${id}')`)
const press = (id) => run(`document.querySelector('#${id} button').focus(), document.querySelector('#${id} button').click()`)
const reload = async () => {
    const loaded = chrome.page.once('Page.loadEventFired', 10000)
    await chrome.page.send('Page.navigate', { url: pathToFileURL(path.join(dir, 'index.html')).href })
    await loaded
    for (let i = 0; i < 50 && !(await run("Boolean(document.querySelector('#text button'))")); i += 1) await sleep(50)
}

before(async () => {
    const out = await build({
        stdin: {
            contents: `
                import './src/styles/tokens.css'
                import { createRoot } from 'react-dom/client'
                import CopyButton from './src/components/controls/CopyButton'
                window.copied = []
                window.mode = 'ok'
                Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => {
                    const { mode } = window
                    if (mode === 'slow') { await new Promise((r) => setTimeout(r, 300)); throw new Error('late') }
                    if (mode === 'fail') throw new Error('refused')
                    window.copied.push(text)
                } } })
                document.execCommand = () => false
                window.read = (id) => {
                    const el = document.querySelector('#' + id + ' .ds-copy')
                    const button = el.querySelector('button')
                    const box = el.querySelector('.ds-copy__fallback')
                    const r = button.getBoundingClientRect()
                    return {
                        state: el.dataset.state, status: el.querySelector('[role=status]').textContent, name: button.getAttribute('aria-label'),
                        width: button.offsetWidth, height: button.offsetHeight, next: document.querySelector('#' + id + ' i').offsetLeft,
                        ring: el.querySelectorAll('.ds-copy__ring').length, focused: document.activeElement === button,
                        fallback: box && box.textContent, open: Boolean(box && box.matches(':popover-open')), selected: String(getSelection()),
                    }
                }
                createRoot(document.getElementById('root')).render(<>
                    <p id="text"><CopyButton value={() => 'from a function'} look="outline" size="md" /><i>next</i></p>
                    <p id="icon"><CopyButton value="a@b.c" iconOnly name="Copy email address" tip="a@b.c" /><i>next</i></p>
                </>)`,
            resolveDir: root,
            loader: 'tsx',
        },
        bundle: true, write: false, outdir: 'out', format: 'iife', jsx: 'automatic', external: ['*.woff2'],
        define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
    })
    const file = (ext) => out.outputFiles.find((f) => f.path.endsWith(ext)).text
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'copy-button-'))
    fs.writeFileSync(path.join(dir, 'app.js'), file('.js'))
    fs.writeFileSync(path.join(dir, 'app.css'), file('.css'))
    fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="app.css"><style>body{padding:200px}p{display:flex;gap:20px}button{border:0;background:none}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden}</style><div id="root"></div><script src="app.js"></script>')
    chrome = await launchChrome()
})
after(async () => {
    await chrome?.close()
    if (dir) fs.rmSync(dir, { recursive: true, force: true })
})

test('success: says Copied, keeps its size, and goes back after two seconds', async () => {
    for (const id of ['text', 'icon']) {
        await reload()
        const rest = await state(id)
        assert.equal(rest.state, 'idle')
        assert.equal(rest.status, '')
        await press(id)
        await sleep(400)
        const done = await state(id)
        assert.equal(done.state, 'copied')
        assert.equal(done.status, 'Copied')
        assert.equal(done.ring, 1)
        assert.equal(await run(`(() => { const word = document.querySelector('#${id} .ds-copy__label--copied, #${id} .ds-copy__tip--copied'); const s = getComputedStyle(word); return s.opacity + (word.textContent || getComputedStyle(word, '::before').content) + (word.offsetWidth > 20) })()`), id === 'text' ? '1"Copied"true' : '1Copiedtrue', 'the word is visible')
        assert.deepEqual([done.width, done.height, done.next, done.name], [rest.width, rest.height, rest.next, rest.name])
        await sleep(1900)
        assert.equal((await state(id)).state, 'idle')
    }
    assert.deepEqual(await run('window.copied'), ['a@b.c'])
})

test('failure: shows the text, selected, without moving anything; Escape closes it', async () => {
    await reload()
    const rest = await state('text')
    await run("window.mode = 'fail'")
    await press('text')
    await sleep(200)
    const failed = await state('text')
    assert.equal(failed.state, 'failed')
    assert.match(failed.fallback, /Couldn’t copy/)
    assert.equal(failed.open, true)
    assert.equal(failed.selected.trim(), 'from a function')
    assert.match(failed.status, /Couldn’t copy/)
    assert.equal(failed.focused, true)
    assert.deepEqual([failed.width, failed.next], [rest.width, rest.next])
    await sleep(2300)
    assert.equal((await state('text')).state, 'failed', 'it waits for the visitor')
    await run("window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))")
    await sleep(50)
    assert.equal((await state('text')).state, 'idle')
})

test('repeated presses restart the timer, and only the last one counts', async () => {
    await reload()
    await run("window.button = document.querySelector('#text button'), 0")
    await press('text')
    await sleep(1300)
    for (let i = 0; i < 5; i += 1) await press('text')
    await sleep(1200)
    const still = await state('text')
    assert.equal(still.state, 'copied', 'the first timer no longer runs')
    assert.equal(still.ring, 1)
    assert.equal(await run("window.button === document.querySelector('#text button')"), true)
    await sleep(1100)
    assert.equal((await state('text')).state, 'idle')
    // A slow press that fails after a newer one worked is ignored.
    await run("window.mode = 'slow'")
    await press('text')
    await run("window.mode = 'ok'")
    await press('text')
    await sleep(500)
    assert.equal((await state('text')).state, 'copied')
    // A failure, then a success: the box closes.
    await run("window.mode = 'fail'")
    await press('text')
    await sleep(100)
    assert.equal((await state('text')).state, 'failed')
    await run("window.mode = 'ok'")
    await press('text')
    await sleep(100)
    const fixed = await state('text')
    assert.deepEqual([fixed.state, fixed.fallback], ['copied', null])
})

test('reduced motion changes state at once', async () => {
    await chrome.page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await reload()
    await press('text')
    await sleep(60)
    const [tick, label, ring, moving] = await run(`(() => {
        const css = (s) => getComputedStyle(document.querySelector('#text ' + s))
        return [css('.ds-copy__tick').strokeDashoffset, css('.ds-copy__label--copied').opacity, css('.ds-copy__ring').display, document.getAnimations().length]
    })()`)
    assert.deepEqual([parseFloat(tick), label, ring, moving], [0, '1', 'none', 0])
    await run("window.mode = 'fail'")
    await press('text')
    await sleep(60)
    assert.equal(await run('document.getAnimations().length'), 0)
    await chrome.page.send('Emulation.setEmulatedMedia', { features: [] })
})

test('the target is at least 44px, and only allowed properties move', async () => {
    await reload()
    for (const id of ['text', 'icon']) {
        const [w, h] = await run(`(() => { const s = getComputedStyle(document.querySelector('#${id} button'), '::after'); return [parseFloat(s.width), parseFloat(s.height)] })()`)
        assert.ok(w >= 44 && h >= 44, `${id}: ${w}x${h}`)
    }
    const css = fs.readFileSync(path.join(root, 'src/components/controls/copy.css'), 'utf8')
    for (const [, list] of css.matchAll(/transition: ([^;]+);/g)) {
        for (const part of list.split(/,(?![^(]*\))/)) assert.match(part.trim(), /^(none|translate|scale|opacity|stroke-dashoffset)\b/)
    }
})

test('nothing else on the site copies on its own', () => {
    const files = fs.readdirSync(path.join(root, 'src'), { recursive: true }).filter((f) => /\.(jsx?|tsx?)$/.test(f)).map((f) => f.replaceAll('\\', '/'))
    const using = (re) => files.filter((f) => !f.startsWith('data/') && re.test(fs.readFileSync(path.join(root, 'src', f), 'utf8'))).sort()
    assert.deepEqual(using(/clipboard\??\.write|execCommand\(/), ['lib/clipboard.js'])
    // The search dialog's two commands are list options, not buttons.
    assert.deepEqual(using(/copyText\(/), ['components/search/SearchDialog.tsx', 'eggs/found/static404.js', 'lib/clipboard.js', 'lib/useCopy.ts'])
    assert.deepEqual(using(/function CopyButton\b/), ['components/controls/CopyButton.tsx'])
})
