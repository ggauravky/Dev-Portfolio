// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// The videos of the site (dev-only, not part of the build). Each is one
// continuous take of the real pages, on a laptop or a phone.
//
//   npm run build && npm run preview            (http://localhost:4173)
//   node scripts/launch-video/tour.mjs --film tour      every page, laptop
//   node scripts/launch-video/tour.mjs --film toggle    day and night, laptop
//   node scripts/launch-video/tour.mjs --film phone     the phone menu and pages
//   node scripts/launch-video/tour.mjs --film menu      only the menu and theme, phone
//
// record.mjs captures the screen live, so a busy moment loses frames. Here
// Chrome's clock moves only when a frame is asked for (virtual time and
// HeadlessExperimental.beginFrame), so every 1/60 s is drawn, however long it
// takes. The pointer or the finger is added to each frame afterwards; nothing
// is put into the page. Needs ffmpeg and CHROME_PATH set to
// chrome-headless-shell.

import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const HERE = dirname(fileURLToPath(import.meta.url))
const PROFILES = {
    laptop: { width: 1280, height: 720, density: 1.5, mobile: false },
    // 360 CSS px at density 3 is a real phone, and exactly 1080x1920.
    phone: { width: 360, height: 640, density: 3, mobile: true },
}
const FPS = 60
const FRAME = 1000 / FPS

const flag = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`)
    return i === -1 ? fallback : process.argv[i + 1]
}
const BASE = flag('base', 'http://localhost:4173').replace(/\/+$/, '')
const FILM = flag('film', '')
// Goes through the whole film without drawing it, to time it.
const DRY = process.argv.includes('--dry')
const FILMS = {
    tour: { file: 'portfolio-tour-laptop', profile: 'laptop' },
    toggle: { file: 'portfolio-theme-toggle-laptop', profile: 'laptop' },
    phone: { file: 'portfolio-tour-phone', profile: 'phone' },
    menu: { file: 'phone-menu-day-night', profile: 'phone' },
}
if (!FILMS[FILM]) throw new Error(`--film is one of: ${Object.keys(FILMS).join(', ')}`)
const P = PROFILES[FILMS[FILM].profile]
if (!process.env.CHROME_PATH) throw new Error('Set CHROME_PATH to chrome-headless-shell.')
const W = P.width * P.density
const H = P.height * P.density
const sleep = (ms) => new Promise((done) => { setTimeout(done, ms) })

// === Chrome, over its own protocol ===
async function openChrome(args) {
    const profile = mkdtempSync(join(tmpdir(), 'tour-'))
    const chrome = spawn(process.env.CHROME_PATH, ['--remote-debugging-port=0', '--hide-scrollbars', '--force-color-profile=srgb', '--no-first-run', `--user-data-dir=${profile}`, ...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
    const url = await new Promise((done, fail) => {
        let text = ''
        chrome.stderr.on('data', (chunk) => { text += chunk; const hit = text.match(/ws:\/\/\S+/); if (hit) done(hit[0]) })
        chrome.on('exit', () => fail(new Error(`Chrome stopped: ${text.slice(0, 300)}`)))
    })
    const socket = new WebSocket(url)
    await new Promise((done) => { socket.onopen = done })
    let id = 0
    const waiting = new Map()
    const once = new Map()
    const always = new Map()
    socket.onmessage = ({ data }) => {
        const message = JSON.parse(data)
        if (!message.id) {
            always.get(message.method)?.(message.params)
            once.get(message.method)?.(message.params)
            once.delete(message.method)
            return
        }
        const [done, fail] = waiting.get(message.id)
        waiting.delete(message.id)
        if (message.error) fail(new Error(message.error.message))
        else done(message.result)
    }
    const send = (method, params = {}, sessionId = undefined) => new Promise((done, fail) => {
        waiting.set(++id, [done, fail])
        socket.send(JSON.stringify({ id, method, params, sessionId }))
    })
    return {
        async page(options) {
            const { targetId } = await send('Target.createTarget', { url: 'about:blank', ...options })
            const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
            return (method, params) => send(method, params, sessionId)
        },
        on: (method, answer) => always.set(method, answer),
        next: (method) => new Promise((done) => { once.set(method, done) }),
        async close() {
            await send('Browser.close').catch(() => {})
            await sleep(500)
            chrome.kill()
            try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch { /* Windows still holds it; it is in the temp folder */ }
        },
    }
}

// === What is laid over each frame ===
const at = (svg) => sharp(Buffer.from(svg), { density: 72 }).png().toBuffer()
const k = P.density
const ARROW = 24 // CSS px
const arrow = () => at(`<svg xmlns="http://www.w3.org/2000/svg" width="${ARROW * k}" height="${ARROW * k}" viewBox="0 0 24 24"><path d="M3 2v17.2l4.6-4.3 2.9 6.6 3-1.3-2.9-6.5h6.3z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>`)
const DOT = 32
const dot = (opacity) => at(`<svg xmlns="http://www.w3.org/2000/svg" width="${DOT * k}" height="${DOT * k}" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#8a8a8a" fill-opacity="${0.4 * opacity}" stroke="#fff" stroke-opacity="${0.55 * opacity}" stroke-width="1.5"/></svg>`)

// === The take ===
const smooth = (t) => t * t * t * (t * (6 * t - 15) + 10)
/** Constant speed with a soft start and stop, like a calm hand on a trackpad. */
const steady = (t, soft = 0.22) => {
    const top = 1 / (1 - soft)
    if (t < soft) return top * t * t / (2 * soft)
    if (t > 1 - soft) return 1 - top * (1 - t) * (1 - t) / (2 * soft)
    return top * (t - soft / 2)
}

const pointer = P.mobile ? null : await arrow()
const browser = await openChrome(['--enable-begin-frame-control', '--run-all-compositor-stages-before-draw', '--disable-new-content-rendering-timeout', '--disable-checker-imaging', '--disable-threaded-animation', '--disable-threaded-scrolling', '--disable-image-animation-resync', `--force-device-scale-factor=${P.density}`])
const cdp = await browser.page({ width: P.width, height: P.height, enableBeginFrameControl: true })
await cdp('Page.enable')
await cdp('Runtime.enable')
await cdp('Network.enable')
await cdp('Emulation.setDeviceMetricsOverride', { width: P.width, height: P.height, deviceScaleFactor: 0, mobile: P.mobile })
if (P.mobile) {
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
    await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' })
}
await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'no-preference' }] })
// The local build has no functions, so the GitHub graph gets what the live site
// answers right now. The film fails without it rather than show an empty graph.
const live = await fetch('https://ggauravky.vercel.app/api/github-activity', { signal: AbortSignal.timeout(20000) })
if (!live.ok) throw new Error(`The live GitHub graph answered ${live.status}.`)
const answers = { '/api/github-activity': await live.text() }
// The phone menu offers "Sign in" to a visitor who is signed out, so it is
// filmed as a signed-in visitor sees it; the answer is made here, nothing is sent.
if (P.mobile) {
    answers['/api/auth/me'] = JSON.stringify({ success: true, data: { user: { id: 'visitor', name: 'Visitor', displayName: 'Visitor', email: 'visitor@example.com', avatar: '' } } })
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('pf_session_hint', '1') } catch {}` })
}
browser.on('Fetch.requestPaused', ({ requestId, request }) => {
    const path = Object.keys(answers).find((part) => request.url.includes(part))
    cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'application/json' }], body: Buffer.from(answers[path]).toString('base64') }).catch(() => {})
})
await cdp('Fetch.enable', { patterns: Object.keys(answers).map((path) => ({ urlPattern: `*${path}*` })) })
const { virtualTimeTicksBase } = await cdp('Emulation.setVirtualTimePolicy', { policy: 'pause', initialVirtualTime: Date.now() / 1000 })

const out = resolve(HERE, 'out', `${FILMS[FILM].file}.mp4`)
mkdirSync(dirname(out), { recursive: true })
let film = null
let rolling = false
let filmed = 0
let filmEnded = ''
let clock = 0
// Where each moment of the take starts, for checking the film afterwards.
const marks = []
const mark = (name) => { marks.push({ name, first: filmed }) }
const REST = { x: P.width - 110, y: P.height * 0.62 }
const mouse = { ...REST, touch: 0 }

const run = async (expression) => {
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression, returnByValue: true })
    if (exceptionDetails) throw new Error(`${exceptionDetails.exception?.description ?? exceptionDetails.text}\nin: ${expression.slice(0, 120)}`)
    return result.value
}

const stalled = (what) => new Promise((_, fail) => { setTimeout(() => fail(new Error(`${what} stalled`)), 15000).unref() })
// The clock stands still while something loads. Chrome's own policy for this can
// stop for good on a page change, so it is done here, for at most 2 s a request.
const loading = new Map()
browser.on('Network.requestWillBeSent', ({ requestId, request }) => { if (request.url.startsWith(BASE)) loading.set(requestId, request.url) })
for (const end of ['loadingFinished', 'loadingFailed']) browser.on(`Network.${end}`, ({ requestId }) => loading.delete(requestId))
async function loaded() {
    for (const until = Date.now() + 2000; loading.size && Date.now() < until;) await sleep(2)
    if (loading.size) console.log(`not waited for at ${marks.at(-1).name}: ${[...loading.values()].join(', ')}`)
    loading.clear()
}
let lastDrawn = ''
const BEHIND = 'performance.now() - document.timeline.currentTime'
const held = []
const MOVING = `document.getAnimations().some((a) => { const t = a.effect?.getComputedTiming(); return a.playState === 'running' && a.animationName !== 'st-blink' && t && t.iterations !== Infinity && (a.pending || (t.localTime >= t.delay && t.localTime < t.endTime)) })`
/** Moves the clock one frame on and, while filming, draws it. */
async function frame() {
    await loaded()
    const spent = browser.next('Emulation.virtualTimeBudgetExpired')
    await cdp('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: FRAME, maxVirtualTimeTaskStarvationCount: 1000 })
    await Promise.race([spent, stalled('the clock')])
    clock += FRAME
    // Drawn once unseen first: a page change can reach the screen one draw late,
    // which showed as a repeated frame or a flash of the old theme.
    // A page at rest skips frames and then answers late, so it is asked for each one.
    await run('requestAnimationFrame(() => {}), 0')
    if (film) await Promise.race([stalled('settling a frame'), cdp('HeadlessExperimental.beginFrame', { frameTimeTicks: virtualTimeTicksBase + clock - 1, interval: FRAME - 1 })])
    let screenshotData
    // A big photo can hold a draw back while the clock runs on, which froze a fade
    // and then finished it at once. So a picture that should have changed and did
    // not is drawn again, at the same moment, until it has.
    for (let again = 0; again < 25; again++) {
        ({ screenshotData } = await Promise.race([stalled('drawing a frame'), cdp('HeadlessExperimental.beginFrame', { frameTimeTicks: virtualTimeTicksBase + clock + again * 0.2, interval: FRAME, ...(film ? { screenshot: { format: 'jpeg', quality: 98 } } : {}) })]))
        if (!film) break
        if (screenshotData !== lastDrawn || !await run(MOVING)) break
        if (again === 24) held.push(filmed)
        await sleep(25)
    }
    lastDrawn = screenshotData
    if (!film) {
        if (DRY && rolling) filmed += 1
        return
    }
    if (filmEnded) throw new Error(filmEnded)
    if (!screenshotData) throw new Error(`frame ${filmed}: no picture`)
    const layers = []
    if (pointer) layers.push({ input: pointer, left: Math.round((mouse.x - 3) * k), top: Math.round((mouse.y - 2) * k) })
    else if (mouse.touch > 0.02) layers.push({ input: await dot(mouse.touch), left: Math.round((mouse.x - DOT / 2) * k), top: Math.round((mouse.y - DOT / 2) * k) })
    marks.at(-1).last = filmed
    const picture = await sharp(Buffer.from(screenshotData, 'base64')).composite(layers).toColourspace('srgb').removeAlpha().raw().toBuffer()
    if (picture.length !== W * H * 3) throw new Error(`frame ${filmed}: ${picture.length} bytes, not ${W}x${H}`)
    if (!film.stdin.write(picture)) await new Promise((done) => { film.stdin.once('drain', done) })
    filmed += 1
    if (filmed % 120 === 0) console.log(`${filmed} frames, ${marks.at(-1).name}`)
}
/** Runs `each(0..1)` before every frame of `seconds`. */
async function during(seconds, each = null) {
    const count = Math.max(1, Math.round(seconds * FPS))
    for (let i = 1; i <= count; i++) {
        await each?.(i / count)
        await frame()
    }
}
async function ready(what, expression, seconds = 10) {
    for (let i = 0; i < seconds * FPS; i++) {
        if (await run(expression)) return
        await frame()
    }
    throw new Error(`${what}: not ready after ${seconds} s`)
}
const spot = (selector) => run(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)

async function moveTo(target, seconds, unfelt = false) {
    const from = { ...mouse }
    const bend = Math.min(40, Math.hypot(target.x - from.x, target.y - from.y) * 0.08)
    await during(seconds, async (t) => {
        const s = smooth(t)
        mouse.x = from.x + (target.x - from.x) * s + Math.sin(Math.PI * s) * bend
        mouse.y = from.y + (target.y - from.y) * s
        if (!unfelt) cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mouse.x, y: mouse.y })
    })
}
/** The real pointer or finger, on the real control. */
async function press(selector, travel = 0.9) {
    if (P.mobile) {
        const target = await spot(selector)
        Object.assign(mouse, target)
        await during(0.2, (t) => { mouse.touch = t })
        cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [target] })
        await during(0.1)
        cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        return
    }
    await moveTo(await spot(selector), travel)
    await during(0.15)
    if (await run(BEHIND) > 20) console.log(`the page's clock is behind at ${marks.at(-1).name}`)
    const { x, y } = mouse
    cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
    await during(0.07)
    cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
}
async function scrollTo(y, seconds) {
    const [from, max] = await run('[scrollY, document.documentElement.scrollHeight - innerHeight]')
    const to = Math.min(y, max)
    const start = { ...mouse }
    if (pointer) cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...REST })
    await during(seconds, (t) => {
        // The pointer leaves the text on its way, so no row lights up under it.
        const s = smooth(Math.min(1, t * seconds / 0.9))
        if (pointer && start.x !== REST.x) {
            Object.assign(mouse, { x: start.x + (REST.x - start.x) * s, y: start.y + (REST.y - start.y) * s })
        }
        return run(`scrollTo({ top: ${from + (to - from) * steady(t)}, behavior: 'instant' })`)
    })
}
/** Scroll position that puts the top of `selector` `below` px under the navbar. */
const topOf = (selector, below = 24) => run(`document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect().top + scrollY - 60 - ${below}`)

// === The parts, in order ===
/** Opens every page of the film once by its link, unseen, so nothing is waited for in it. */
async function rehearse(paths) {
    marks.push({ name: 'rehearsal', first: 0 }); const seen = marks.at(-1)
    await cdp('Page.navigate', { url: BASE })
    await during(2.5)
    for (const path of paths) {
        seen.name = `rehearsal of ${path}`
        await run(`document.querySelector('a[href="${path}"]').click()`)
        await during(1.5)
        if (await run('location.pathname') !== path) throw new Error(`${path} did not open.`)
        const height = await run('document.documentElement.scrollHeight')
        for (let y = 0; y < Math.min(height, 5000); y += P.height) { await run(`scrollTo(0, ${y})`); await during(0.1) }
        if (path === '/journey' && !P.mobile) { await run(`document.querySelector(${JSON.stringify(PHOTO)}).click()`); await during(1.5) }
        await during(0.3)
    }
    await run('localStorage.clear(); sessionStorage.clear()')
}
async function open(paths) {
    await rehearse(paths)
    await run('window.rehearsed = true')
    await cdp('Page.navigate', { url: BASE })
    await ready('Home', `!window.rehearsed && document.readyState === 'complete' && document.fonts.status === 'loaded' && !!document.querySelector('main h1')`, 30)
    if (await run(`document.documentElement.classList.contains('dark')`)) throw new Error('Home did not open in light mode.')
    if (P.mobile) await ready('The menu', `!!document.querySelector('#site-menu') && !/sign in/i.test(document.querySelector('#site-menu').textContent)`)
    await still(0.5)
    rolling = true
    if (DRY) return
    film = spawn(process.env.FFMPEG_PATH || 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
        '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'inherit', 'inherit'] })
    film.stdin.on('error', () => {})
    film.on('exit', (code, signal) => { filmEnded = `ffmpeg ended: ${code ?? signal}` })
}
/**
 * A project row shows a preview picture under the pointer. Drawing it holds the
 * page's animation clock back, and the page change after it then skips its fade.
 * So here the pointer is only seen to arrive, and the link itself is clicked.
 */
async function openRow(name, selector, path) {
    mark(name)
    await moveTo(await spot(selector), 0.9, true)
    await during(0.2)
    await run(`document.querySelector(${JSON.stringify(selector)}).click()`)
    await during(0.25)
    await still()
    if (await run('location.pathname') !== path) throw new Error(`${path} did not open.`)
}
/** Until nothing on the page but the resting needle's blink has moved for `quiet` seconds: no animation is ever cut. */
async function still(quiet = 0.15, limit = 6) {
    let before = ''
    let calm = 0
    for (let i = 0; i < limit * FPS; i++) {
        const now = await run(`(() => {
            const menu = document.querySelector('#site-menu')
            const moving = document.getAnimations().filter((a) => a.playState === 'running' && a.animationName !== 'st-blink' && a.effect?.getComputedTiming().iterations !== Infinity).length
            return [moving, document.documentElement.className, menu?.style.clipPath, menu?.style.visibility, menu?.querySelector('path').getAttribute('stroke-dasharray'), document.querySelector('.ds-theme-toggle')?.dataset.sky, scrollY, document.querySelectorAll('.theme-sky').length].join()
        })()`)
        calm = now === before && now.startsWith('0,') ? calm + 1 : 0
        before = now
        if (calm >= quiet * FPS) return
        await frame()
    }
    throw new Error(`still moving after ${limit} s: ${before.slice(0, 200)}`)
}
async function tap(name, selector, travel) {
    mark(name)
    await press(selector, travel)
    await during(0.25, (t) => { mouse.touch = 1 - t })
    await still()
}
const BURGER = '[aria-controls="site-menu"]'
/** The phone menu and the theme change, and nothing else. */
async function menu() {
    mark('home')
    await during(1)
    await tap('open the menu', BURGER)
    await during(0.5)
    await tap('choose Journey', '#site-menu a[href="/journey"]')
    if (await run('location.pathname') !== '/journey') throw new Error('Journey did not open.')
    mark('journey')
    await during(1)
    await tap('night', '.ds-theme-toggle')
    if (!await run(`document.documentElement.classList.contains('dark')`)) throw new Error('It is not dark.')
    await during(1)
    await tap('open the menu in the dark', BURGER)
    await during(0.5)
    await tap('close the menu', BURGER)
    await during(0.3)
    await tap('day', '.ds-theme-toggle')
    if (await run(`document.documentElement.classList.contains('dark')`)) throw new Error('It is still dark.')
    await during(1)
}

async function visit(name, selector, path, travel) {
    await tap(name, selector, travel)
    if (await run('location.pathname') !== path) throw new Error(`${path} did not open.`)
}
const TOGGLE = '.ds-theme-toggle'
async function night(hold, travel) {
    await tap('to dark', TOGGLE, travel)
    if (!await run(`document.documentElement.classList.contains('dark')`)) throw new Error('It is not dark.')
    await during(hold)
    await tap('back to light', TOGGLE, 0.05)
    if (await run(`document.documentElement.classList.contains('dark')`)) throw new Error('It is still dark.')
}
async function scroll(name, y, seconds) {
    mark(name)
    await scrollTo(y, seconds)
}
/** The end of Home's scroll: its note on booking stays just under the screen. */
const homeEnd = () => run(`document.querySelector('.hm-services .hm-note').getBoundingClientRect().top + scrollY - innerHeight - 8`)
const PHOTO = '.jn-photos[aria-label*="HeyGen"] li a'

async function tour() {
    mark('home')
    await during(0.8)
    await scroll('home scroll', await homeEnd(), 6)
    if (await run(`document.body.innerText.includes('did not respond')`)) throw new Error('The GitHub graph is empty.')

    const nav = (path) => `header a[href="${path}"]`
    await visit('projects', nav('/projects'), '/projects')
    await during(0.4)
    await scroll('projects scroll', await topOf('main a[href="/projects/insightaudio"]', 120), 3)
    await openRow('open InsightAudio', 'main a[href="/projects/insightaudio"]', '/projects/insightaudio')
    await during(0.5)
    await scroll('project scroll', 800, 3)

    await visit('services', nav('/services'), '/services')
    await during(0.3)
    await scroll('services scroll', 850, 3.2)

    await visit('journey', nav('/journey'), '/journey')
    await during(0.3)
    await scroll('journey scroll', await topOf('.jn-photos[aria-label*="HeyGen"]', 150), 6)
    await tap('open a photo', PHOTO)
    await during(1.4)
    await tap('close the photo', '.dv__close')

    await visit('blog', nav('/blog'), '/blog')
    await during(0.3)
    await scroll('blog scroll', 300, 1.7)
    await visit('open a post', 'main a[href="/blog/irctc-tatkal-system-design"]', '/blog/irctc-tatkal-system-design')
    await during(0.4)
    await scroll('post scroll', 750, 3)

    await visit('about', nav('/about'), '/about')
    await during(0.3)
    await scroll('about scroll', await topOf('#build', 40), 3)

    await tap('find', '.ds-search-button')
    await during(0.3)
    mark('type')
    for (const text of 'InsightAudio') {
        cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: text, text })
        cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: text })
        await during(0.13)
    }
    if (await run(`document.querySelector('.ds-search input').value`) !== 'InsightAudio') throw new Error('The search was not typed.')
    await during(1.3)
    await tap('close find', '.ds-search__close')
    if (await run(`!!document.querySelector('.ds-search')`)) throw new Error('Find did not close.')

    await night(1)
    await during(1)
}
/** Home, light to dark and back, and nothing else. */
async function toggle() {
    mark('light')
    await during(1)
    await night(2, 0.8)
    await during(1)
}
async function phone() {
    const choose = async (path) => {
        await tap(`menu for ${path}`, BURGER)
        await during(0.35)
        await visit(path, `#site-menu a[href="${path}"]`, path)
        await during(0.4)
    }
    mark('home')
    await during(0.7)
    await scroll('home scroll', 520, 2)
    await scroll('back to the top', 0, 1.6)
    await choose('/projects')
    await scroll('projects scroll', 700, 2.6)
    await choose('/journey')
    await scroll('journey scroll', await topOf('.jn-photos[aria-label*="Qualcomm"]', 190), 4.2)
    await during(0.2)
    await night(1)
    await during(1)
}

const began = Date.now()
try {
    await open({ tour: ['/projects', '/projects/insightaudio', '/services', '/journey', '/blog', '/blog/irctc-tatkal-system-design', '/about'], toggle: [], phone: ['/projects', '/journey'], menu: ['/journey'] }[FILM])
    await { tour, toggle, phone, menu }[FILM]()
    if (film) {
        film.stdin.end()
        await new Promise((done, fail) => { film.on('close', (code) => (code ? fail(new Error(`ffmpeg stopped with ${code}`)) : done())) })
    }
    if (held.length) console.log(`still although something was moving: ${held.join(' ')}`)
    if (process.argv.includes('--marks')) console.log(marks.map(({ name, first }) => `${(first / FPS).toFixed(1)} ${name}`).join(' | '))
    console.log(`${out}: ${(filmed / FPS).toFixed(1)} s, ${filmed} frames, made in ${Math.round((Date.now() - began) / 1000)} s`)
} catch (error) {
    console.error(error.message, JSON.stringify(marks.at(-1)))
    // What was filmed is kept, to see what went wrong.
    if (film && !filmEnded) await new Promise((done) => { film.on('close', done); film.stdin.end() })
    process.exitCode = 1
} finally {
    await browser.close()
}
process.exit()
