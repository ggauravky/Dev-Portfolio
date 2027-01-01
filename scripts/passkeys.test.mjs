// Passkeys (D-256) and My Activity (D-257) end to end: the production build in real Chrome with a virtual
// authenticator, through the real proxy (api/backend.js), to the real routes and a
// loopback MongoDB. Run `npm run build` first. Needs Chrome and the test MongoDB
// (backend/tests/helpers/mongoApp.js); skips without one, unless REQUIRE_TEST_MONGO=1.
// Google is a stand-in: no test reaches it. SHOTS=<folder> also saves pictures.

import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import { after, before, beforeEach, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { proxyToBackend } from '../api/backend.js'
import { launchChrome, sleep, waitFor } from './chrome.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DIST = path.join(ROOT, 'dist')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' }
// The live site's own CSP and Permissions-Policy, so a passkey must work under them.
const HEADERS = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'))
    .headers.find(({ source }) => source === '/(.*)').headers
    .filter(({ key }) => /^(Content-Security|Permissions)-Policy$/.test(key)).map(({ key, value }) => [key, value]))

/** Serves dist/ as Vercel does, and /backend through the proxy. `hooks.proxy` can interfere. */
async function serveSite(hooks) {
    const server = http.createServer(async (req, res) => {
        const { pathname } = new URL(req.url, 'http://localhost')
        if (pathname.startsWith('/backend/')) {
            const chunks = []
            for await (const chunk of req) chunks.push(chunk)
            const request = new Request(`http://localhost${req.url}`, {
                method: req.method,
                headers: Object.entries(req.headers).filter(([name]) => name !== 'connection'),
                body: chunks.length ? Buffer.concat(chunks) : undefined,
            })
            const forward = () => proxyToBackend(request, { env: { VITE_API_URL: hooks.api } })
            hooks.calls.push(`${req.method} ${pathname.replace('/backend/api/auth', '')}`)
            const answer = await (hooks.proxy?.(pathname, forward) ?? forward())
            res.writeHead(answer.status, [...answer.headers].filter(([name]) => name !== 'set-cookie').flat()
                .concat(answer.headers.getSetCookie().flatMap((cookie) => ['set-cookie', cookie])))
            return res.end(Buffer.from(await answer.arrayBuffer()))
        }
        if (pathname === '/test-google') return res.end(await hooks.google(new URL(req.url, 'http://localhost').searchParams.get('nonce')))
        const wanted = path.join(DIST, path.extname(pathname) ? pathname : `${pathname}/index.html`)
        const file = wanted.startsWith(DIST) && fs.existsSync(wanted) ? wanted : path.join(DIST, '404.html')
        res.writeHead(file === wanted ? 200 : 404, { ...HEADERS, 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' })
        return fs.createReadStream(file).pipe(res)
    })
    await new Promise((resolve) => { server.listen(0, 'localhost', resolve) })
    return server
}

const hooks = { api: '', proxy: null, calls: [], google: null }
const server = await serveSite(hooks)
const SITE = `http://localhost:${server.address().port}`
process.env.TEST_SITE_ORIGIN = SITE
const require = createRequire(new URL('../backend/package.json', import.meta.url))
const { mongoAvailable, startApp } = require('./tests/helpers/mongoApp.js')
// Google's public keys, replaced before the routes load.
const { OAuth2Client } = require('google-auth-library')
const jwt = require('jsonwebtoken')
const googleKey = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } })
OAuth2Client.prototype.getFederatedSignonCertsAsync = async () => ({ certs: { k1: googleKey.publicKey } })
/** Google's script: one button, whose press answers as the account `hooks.google` picks. */
const GOOGLE_SCRIPT = `window.google = { accounts: { id: {
    initialize(config) { this.config = config },
    renderButton(box) {
        const button = Object.assign(document.createElement('button'), { type: 'button', className: 'test-google', textContent: 'Continue with Google' })
        button.onclick = async () => this.config.callback({ credential: await (await fetch('/test-google?nonce=' + this.config.nonce)).text() })
        box.replaceChildren(button)
    },
    prompt() {}, cancel() {}, disableAutoSelect() {},
} } }`
const ready = await mongoAvailable()
if (!ready) server.close()

describe('passkeys in Chrome', { skip: ready ? false : 'no loopback MongoDB' }, () => {
    const Passkey = require('./models/Passkey.js')
    const User = require('./models/User.js')
    const { issueSessionToken } = require('./utils/authSession.js')
    const { isoCBOR } = require('@simplewebauthn/server/helpers')
    let app
    let chrome
    let page
    let device

    const text = (selector) => page.evaluate(`document.querySelector(${JSON.stringify(selector)})?.innerText || ''`)
    const until = (expression, what, ms = 8000) => waitFor(() => page.evaluate(expression), ms, what, 'passkeys')
    const title = (wanted, ms) => until(`document.querySelector('.login-card h2')?.innerText === ${JSON.stringify(wanted)}`, wanted, ms)
    const open = async (url) => {
        const loaded = page.once('Page.loadEventFired', 15000)
        await page.send('Page.navigate', { url: SITE + url })
        await loaded
    }
    /** A real mouse press, so the page gets a real tap. */
    const click = async (selector, clickCount = 1) => {
        // Wait until it stands still: the page scrolls and its data arrives.
        const spot = () => page.evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
        let at = null
        await waitFor(async () => {
            const before = at
            at = await spot()
            return at && before && at.x === before.x && at.y === before.y
        }, 5000, `${selector} to stand still`, 'passkeys')
        for (let i = 1; i <= clickCount; i += 1) {
            for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: i })
        }
    }
    const called = (call) => hooks.calls.filter((item) => item === call).length
    const openLogin = async () => {
        await open('/login')
        await until(`Boolean(document.querySelector('.login-passkey'))`, 'the passkey button')
        await waitFor(() => called('POST /passkeys/login/options') > 0, 5000, 'the request fetched ahead')
        await sleep(150)
    }
    const signedInAs = () => page.evaluate(`fetch('/backend/api/auth/me').then((r) => r.json()).then((b) => b.data?.user?.id || '')`)
    const atHome = () => until(`location.pathname === '/'`, 'the home page')

    /** Saves a passkey for `owner` on the virtual device and in the database. */
    const givePasskey = async (owner) => {
        const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' })
        const jwk = publicKey.export({ format: 'jwk' })
        const part = (value) => new Uint8Array(Buffer.from(value, 'base64url'))
        const id = crypto.randomBytes(32)
        await page.send('WebAuthn.addCredential', {
            authenticatorId: device,
            credential: {
                credentialId: id.toString('base64'), isResidentCredential: true, rpId: 'localhost',
                privateKey: privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64'),
                userHandle: Buffer.from(owner.id, 'hex').toString('base64'), signCount: 0,
            },
        })
        return Passkey.create({
            userId: owner.id, credentialId: id.toString('base64url'), counter: 0, transports: ['internal'],
            publicKey: Buffer.from(isoCBOR.encode(new Map([[1, 2], [3, -7], [-1, 1], [-2, part(jwk.x)], [-3, part(jwk.y)]]))),
            deviceType: 'singleDevice', backedUp: false, name: 'Chrome', slot: 0,
        })
    }

    before(async () => {
        app = await startApp()
        hooks.api = app.base
        // Only this computer: the built site must not reach the live API or analytics.
        chrome = await launchChrome({ tool: 'passkeys', args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'] })
        page = chrome.page
        await page.send('WebAuthn.enable')
        await page.send('Network.enable')
        page.on('Fetch.requestPaused', ({ requestId }) => void page.send('Fetch.fulfillRequest', {
            requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }], body: Buffer.from(GOOGLE_SCRIPT).toString('base64'),
        }))
        await page.send('Fetch.enable', { patterns: [{ urlPattern: 'https://accounts.google.com/*' }] })
    })
    after(async () => {
        await chrome?.close()
        server.closeAllConnections()
        server.close()
        await app?.stop()
    })
    beforeEach(async () => {
        process.env.PASSKEYS_ENABLED = 'true'
        hooks.proxy = null
        await page.send('Page.navigate', { url: 'about:blank' })
        await page.send('Network.clearBrowserCookies')
        await page.send('Storage.clearDataForOrigin', { origin: SITE, storageTypes: 'local_storage,service_workers,cache_storage' })
        if (device) await page.send('WebAuthn.removeVirtualAuthenticator', { authenticatorId: device })
        device = (await page.send('WebAuthn.addVirtualAuthenticator', {
            options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
        })).authenticatorId
        await app.resetLimits()
        hooks.calls.length = 0
    })

    test('one double click signs in once, without typing anything', async () => {
        const alice = await app.createUser('alice')
        const passkey = await givePasskey(alice)
        await openLogin()
        assert.equal(await page.evaluate(`document.querySelectorAll('.login-card input:not([type=checkbox])').length`), 0)
        await click('.login-card input[type=checkbox]')
        await click('.login-passkey', 2)
        await title("You're in")
        await atHome()
        assert.equal(await signedInAs(), alice.id)
        assert.equal(called('POST /passkeys/login/verify'), 1)
        await waitFor(async () => (await User.findById(alice.id)).offersOptIn, 3000, 'the offers choice')
        assert.ok((await Passkey.findById(passkey._id)).counter > 0)
        assert.equal(await page.evaluate('document.cookie'), '', 'no cookie is readable by the page')
    })

    test('a refused prompt is calm, and the next try works', async () => {
        const alice = await app.createUser('alice')
        await givePasskey(alice)
        await openLogin()
        await page.send('WebAuthn.setUserVerified', { authenticatorId: device, isUserVerified: false })
        await click('.login-passkey')
        await title('No passkey used')
        assert.equal(called('POST /passkeys/login/verify'), 0)
        assert.equal(await page.evaluate(`document.activeElement.className`), 'login-passkey', 'the button keeps focus')
        await page.send('WebAuthn.setUserVerified', { authenticatorId: device, isUserVerified: true })
        await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' })
        await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
        await atHome()
        assert.equal(await signedInAs(), alice.id)
    })

    test('a removed passkey is refused, and Google stays available', async () => {
        const passkey = await givePasskey(await app.createUser('alice'))
        await Passkey.deleteOne({ _id: passkey._id })
        await openLogin()
        await click('.login-passkey')
        await title('Passkey not accepted')
        assert.equal(await text('.login-google'), 'Continue with Google')
        assert.equal(await page.evaluate(`document.querySelector('.login-google').hasAttribute('aria-disabled')`), false)
        assert.equal(await signedInAs(), '')
    })

    test('a 504 that hid a success: no false sign-in, and the next try works', async () => {
        const alice = await app.createUser('alice')
        await givePasskey(alice)
        await openLogin()
        hooks.proxy = async (pathname, forward) => {
            if (!pathname.endsWith('/login/verify')) return forward()
            hooks.proxy = null
            await forward()
            return Response.json({ success: false, message: 'late' }, { status: 504 })
        }
        await click('.login-passkey')
        await title('No answer yet')
        assert.ok(called('GET /me') >= 2, 'it asked who is signed in first')
        await click('.login-passkey')
        await atHome()
        assert.equal(await signedInAs(), alice.id)
    })

    test('a sleeping server: it says so, then asks for one more tap', async () => {
        const alice = await app.createUser('alice')
        await givePasskey(alice)
        hooks.proxy = async (pathname, forward) => {
            if (pathname.endsWith('/login/options')) await sleep(8500)
            return forward()
        }
        await openLogin()
        await click('.login-passkey')
        await until(`/up to a minute/.test(document.querySelector('.login-text').innerText)`, 'the slow message')
        await title('Ready now')
        assert.equal(called('POST /passkeys/login/verify'), 0)
        hooks.proxy = null
        await click('.login-passkey')
        await atHome()
        assert.equal(await signedInAs(), alice.id)
    })

    test('another /login tab changes nothing; a lost cookie asks for one more press', async () => {
        const alice = await app.createUser('alice')
        await givePasskey(alice)
        await openLogin()
        await page.evaluate(`fetch('/backend/api/auth/passkeys/login/options', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((r) => r.status)`)
        await click('.login-passkey')
        await atHome()
        assert.equal(await signedInAs(), alice.id)

        await page.send('Network.clearBrowserCookies')
        hooks.calls.length = 0
        await openLogin()
        await page.send('Network.clearBrowserCookies')
        await click('.login-passkey')
        await title('Once more, please')
        await click('.login-passkey')
        await atHome()
        assert.equal(await signedInAs(), alice.id)
    })

    test('hidden when switched off and in in-app browsers', async () => {
        const gone = async () => {
            await open('/login')
            await waitFor(() => called('GET /me') > 0, 5000, 'the session check')
            await sleep(700)
            assert.equal(await page.evaluate(`Boolean(document.querySelector('.login-passkey'))`), false)
            assert.equal(await text('.login-text'), 'Continue with your Google account.')
        }
        process.env.PASSKEYS_ENABLED = 'false'
        await gone()
        process.env.PASSKEYS_ENABLED = 'true'
        const { userAgent } = await page.send('Browser.getVersion')
        await page.send('Network.setUserAgentOverride', { userAgent: `${userAgent} Instagram 300.0` })
        try {
            await gone()
        } finally {
            await page.send('Network.setUserAgentOverride', { userAgent })
        }
    })

    test('the page fits phones in both themes', async () => {
        await givePasskey(await app.createUser('alice'))
        for (const [width, theme] of [[320, 'light'], [390, 'dark'], [1280, 'light'], [1280, 'dark']]) {
            await page.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: width < 768 })
            await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] })
            await openLogin()
            const box = await page.evaluate(`(() => { const r = document.querySelector('.login-passkey').getBoundingClientRect(); return { height: r.height, over: document.documentElement.scrollWidth - innerWidth } })()`)
            assert.ok(box.height >= 44 && box.over <= 0, `${width} ${theme}: ${JSON.stringify(box)}`)
            if (process.env.SHOTS) {
                const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
                fs.writeFileSync(path.join(process.env.SHOTS, `login-${width}-${theme}.png`), Buffer.from(data, 'base64'))
            }
        }
        await page.send('Emulation.clearDeviceMetricsOverride')
    })

    // --- My Activity ---

    const SECTION = '.ac-passkeys'
    const SUBMIT = `${SECTION} .ac-passkey-panel .ds-button--solid`
    const sees = (words, ms) => until(`(document.querySelector('${SECTION}')?.innerText || '').includes(${JSON.stringify(words)})`, words, ms)
    const google = (owner) => async (nonce) => {
        const { googleId, email } = await User.findById(owner.id)
        return jwt.sign({ sub: googleId, email, email_verified: true, name: 'x', nonce }, googleKey.privateKey, {
            algorithm: 'RS256', keyid: 'k1', issuer: 'https://accounts.google.com', audience: 'fixture-client', expiresIn: 300,
        })
    }
    const setSession = (owner, minutesAgo) => page.send('Network.setCookie', {
        url: SITE, name: 'portfolio_session', httpOnly: true, sameSite: 'Lax',
        value: issueSessionToken({ uid: owner.id, googleAuthAt: Date.now() / 1000 - minutesAgo * 60 }),
    })
    const openActivity = async (owner, minutesAgo) => {
        hooks.google = google(owner)
        await setSession(owner, minutesAgo)
        await open('/my-activity?tab=security')
        await until(`Boolean(document.querySelector('${SECTION} [data-open="add"]'))`, 'the passkey section')
    }
    const type = async (words) => {
        await page.evaluate(`document.activeElement.select()`)
        await page.send('Input.insertText', { text: words })
    }
    const press = (label) => page.evaluate(`[...document.querySelectorAll('${SECTION} button')].find((b) => b.innerText.trim() === ${JSON.stringify(label)} || b.ariaLabel === ${JSON.stringify(label)}).click()`)
    const focused = () => page.evaluate(`document.activeElement.dataset.open || document.activeElement.innerText || document.activeElement.tagName`)
    const confirmStep = async () => {
        await until(`Boolean(document.querySelector('${SECTION} .test-google'))`, 'the Google button')
        await click(`${SECTION} .test-google`)
    }

    test('the whole journey: confirm, create, name, then sign in with it', async () => {
        const alice = await app.createUser('alice')
        await openActivity(alice, 60)
        await sees('You have no passkeys yet.')
        await click('[data-open="add"]')
        await sees('Confirm it’s you')
        assert.equal(await focused(), 'Confirm it’s you')
        await confirmStep()
        await until(`document.activeElement.matches('${SECTION} input')`, 'the name field')
        assert.match(await page.evaluate('document.activeElement.value'), /^Chrome on /)
        await type('Work laptop')
        await sleep(200)
        await click(SUBMIT, 2)
        await sees('Work laptop')
        await sees('Not used yet')
        await until(`document.activeElement.dataset.open === 'add'`, 'focus back on Add')
        const [saved, ...others] = await Passkey.find({ userId: alice.id })
        assert.deepEqual([saved.name, others.length, called('POST /passkeys/register/verify')], ['Work laptop', 0, 1])
        await until(`document.querySelector('.ac-history').innerText.includes('Passkey added')`, 'the activity entry')
        assert.equal(await signedInAs(), alice.id)

        await page.send('Network.clearBrowserCookies')
        hooks.calls.length = 0
        await openLogin()
        await click('.login-passkey')
        await atHome()
        assert.equal(await signedInAs(), alice.id)

        // A passkey session is not a fresh Google sign-in.
        await open('/my-activity?tab=security')
        await sees('used for this sign-in')
        await until(`document.querySelector('.ac-history').innerText.includes('Passkey sign-in')`, 'the sign-in entry')
        await press('Remove Work laptop')
        await sees('Confirm it’s you')
    })

    test('rename and remove, and the removed passkey signs nobody in', async () => {
        const alice = await app.createUser('alice')
        const passkey = await givePasskey(alice)
        const other = issueSessionToken({ uid: alice.id, passkeyId: String(passkey._id) })
        await openActivity(alice, 1)
        await press('Rename Chrome')
        await type('Old phone')
        await click(SUBMIT)
        await sees('Old phone')
        assert.equal((await Passkey.findById(passkey._id)).name, 'Old phone')
        await until(`document.activeElement.dataset.open === 'rename-${passkey._id}'`, 'focus back on Rename')

        await press('Remove Old phone')
        await sees('Remove “Old phone”?')
        await press('Keep it')
        await until(`document.activeElement.dataset.open === 'remove-${passkey._id}'`, 'focus back on Remove')
        await press('Remove Old phone')
        await sleep(100)
        await click(SUBMIT, 2)
        await sees('You have no passkeys yet.')
        assert.equal(await Passkey.countDocuments({ userId: alice.id }), 0)
        assert.equal(await signedInAs(), alice.id, 'this session stays')
        const ended = await app.request('/api/auth/me', { cookie: `portfolio_session=${other}` })
        assert.equal(ended.body.data?.user ?? null, null, 'the session it opened ends')
    })

    test('another Google account cannot confirm, and the right one still can', async () => {
        const [alice, bob] = [await app.createUser('alice'), await app.createUser('bob')]
        await openActivity(alice, 60)
        await click('[data-open="add"]')
        hooks.google = google(bob)
        await confirmStep()
        await sees('different Google account')
        assert.equal(await signedInAs(), alice.id)
        hooks.google = google(alice)
        await sleep(600) // the button gets a new one-time value
        await confirmStep()
        await until(`Boolean(document.querySelector('${SECTION} .ac-passkey-form'))`, 'the form')
    })

    test('cancelled, already saved, and a confirmation that ran out meanwhile', async () => {
        const alice = await app.createUser('alice')
        await openActivity(alice, 1)
        await click('[data-open="add"]')
        await sleep(300)
        await page.send('WebAuthn.setUserVerified', { authenticatorId: device, isUserVerified: false })
        await click(SUBMIT)
        await sees('No passkey was created')
        await page.send('WebAuthn.setUserVerified', { authenticatorId: device, isUserVerified: true })

        // Ten minutes pass while the form is open.
        await setSession(alice, 11)
        await click(SUBMIT)
        await sees('Confirm it’s you')
        assert.equal(await Passkey.countDocuments({ userId: alice.id }), 0)
        await confirmStep()
        await until(`Boolean(document.querySelector('${SECTION} .ac-passkey-form'))`, 'the form')
        await sleep(300)
        await click(SUBMIT)
        await sees('Not used yet')

        await click('[data-open="add"]')
        await sleep(300)
        await click(SUBMIT)
        await sees('already has a passkey')
        assert.equal(await Passkey.countDocuments({ userId: alice.id }), 1)
    })

    test('a 504 that hid a success is shown as the success it was', async () => {
        const alice = await app.createUser('alice')
        const lose = (method) => {
            hooks.proxy = async (pathname, forward) => {
                if (!hooks.calls.at(-1).startsWith(method)) return forward()
                hooks.proxy = null
                await forward()
                return Response.json({ success: false, message: 'late' }, { status: 504 })
            }
        }
        await openActivity(alice, 1)
        await click('[data-open="add"]')
        await sleep(300)
        lose('POST /passkeys/register/verify')
        await click(SUBMIT)
        await sees('Not used yet')
        const { name, _id } = await Passkey.findOne({ userId: alice.id })
        await press(`Rename ${name}`)
        await type('Renamed')
        lose('PATCH')
        await click(SUBMIT)
        await sees('Renamed')
        await until(`document.activeElement.dataset.open === 'rename-${_id}'`, 'the closed panel')
        await press('Remove Renamed')
        await sleep(100)
        lose('DELETE')
        await click(SUBMIT)
        await sees('You have no passkeys yet.')
    })

    test('My Activity without passkeys, and in an in-app browser', async () => {
        const alice = await app.createUser('alice')
        await givePasskey(alice)
        process.env.PASSKEYS_ENABLED = 'false'
        await setSession(alice, 1)
        await open('/my-activity?tab=security')
        await until(`Boolean(document.querySelector('#sign-ins'))`, 'the page')
        await sleep(500)
        assert.equal(await page.evaluate(`Boolean(document.querySelector('${SECTION}'))`), false)
        process.env.PASSKEYS_ENABLED = 'true'
        const { userAgent } = await page.send('Browser.getVersion')
        await page.send('Network.setUserAgentOverride', { userAgent: `${userAgent} Instagram 300.0` })
        try {
            await open('/my-activity?tab=security')
            await sees('can’t create a passkey')
            await sees('Remove') // still manageable
        } finally {
            await page.send('Network.setUserAgentOverride', { userAgent })
        }
    })

    test('the section fits phones in both themes', async () => {
        const alice = await app.createUser('alice')
        const passkey = await givePasskey(alice)
        await Passkey.updateOne({ _id: passkey._id }, { name: 'A'.repeat(50) })
        const shot = async (name) => {
            const over = await page.evaluate('document.documentElement.scrollWidth - innerWidth')
            assert.ok(over <= 0, `${name} is ${over}px too wide`)
            if (!process.env.SHOTS) return
            await page.evaluate(`document.querySelector('${SECTION}').scrollIntoView({ block: 'start' }); window.scrollBy(0, -80)`)
            await sleep(500)
            const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
            fs.writeFileSync(path.join(process.env.SHOTS, `${name}.png`), Buffer.from(data, 'base64'))
        }
        for (const [width, theme] of [[320, 'light'], [390, 'dark'], [1280, 'light']]) {
            await page.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: width < 768 })
            await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] })
            await openActivity(alice, 60)
            await click('[data-open="add"]')
            await until(`Boolean(document.querySelector('${SECTION} .test-google'))`, 'the Google button')
            await shot(`confirm-${width}-${theme}`)
            await openActivity(alice, 1)
            await click('[data-open="add"]')
            await shot(`add-${width}-${theme}`)
            await press(`Remove ${'A'.repeat(50)}`)
            await shot(`remove-${width}-${theme}`)
        }
        await page.send('Emulation.clearDeviceMetricsOverride')
    })

    // --- The rest of My Activity ---

    const ActivityEvent = require('./models/ActivityEvent.js')
    const tab = () => page.evaluate(`document.querySelector('[role=tab][aria-selected=true]')?.innerText`)
    const key = async (name) => {
        await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code: name, windowsVirtualKeyCode: { Escape: 27, End: 35, ArrowLeft: 37, ArrowRight: 39 }[name] })
        await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name })
    }
    const fillHistory = (owner) => ActivityEvent.insertMany([
        ...Array.from({ length: 12 }, (_, hours) => ({ hours, domain: 'auth', actionType: 'login_success', title: 'Google sign-in completed', metadata: { provider: 'google' } })),
        { hours: 1, domain: 'auth', actionType: 'passkey_added', title: 'Passkey added' },
        { hours: 2, domain: 'payment', actionType: 'payment_success', title: 'Landing page', amount: 4999, orderId: 'order_a', metadata: { flow: 'service', receiptNumber: 'R-1' } },
        { hours: 3, domain: 'payment', actionType: 'payment_failed', title: 'Landing page', amount: 4999, orderId: 'order_b', metadata: { flow: 'service' } },
    ].map(({ hours, ...event }, n) => {
        const at = new Date(Date.now() - hours * 36e5 - n * 1000)
        return {
            ...event, eventKey: `t:${owner.id}:${n}`, userId: owner.id, userEmail: owner.email,
            status: event.actionType === 'payment_failed' ? 'failed' : 'success', timestamp: at, createdAt: at,
        }
    }))
    const openAccount = async (owner, search = '') => {
        await setSession(owner, 60)
        await open(`/my-activity${search}`)
        await until(`Boolean(document.querySelector('.ac-head h1'))`, 'the account page')
    }
    const pressIn = (area, label) => page.evaluate(`[...document.querySelectorAll('${area} button')].find((b) => b.innerText.trim() === '${label}').click()`)

    test('My Activity: tabs by keyboard, old links, and a list that grows', async () => {
        const alice = await app.createUser('alice')
        await fillHistory(alice)
        await openAccount(alice)
        assert.equal(await tab(), 'Overview')
        assert.equal(await page.evaluate(`document.querySelectorAll('.ac-feed li').length`), 4)
        await page.evaluate(`document.querySelector('[role=tab][aria-selected=true]').focus()`)
        const seen = []
        for (const name of ['ArrowRight', 'ArrowRight', 'End', 'ArrowRight', 'ArrowLeft']) {
            await key(name)
            await sleep(100)
            seen.push(await tab())
            assert.equal(await page.evaluate('document.activeElement.innerText'), seen.at(-1))
        }
        assert.deepEqual(seen, ['Payments', 'Activity', 'Security', 'Overview', 'Security'])

        for (const [search, label] of [['?tab=sign-ins', 'Security'], ['?tab=payments', 'Payments'], ['?tab=blog', 'Activity']]) {
            await openAccount(alice, search)
            assert.equal(await tab(), label)
        }
        assert.equal(await page.evaluate(`document.querySelectorAll('.ac-feed li').length`), 8)
        await pressIn('.ac-more', 'Show 7 more')
        await until(`document.querySelectorAll('.ac-feed li').length === 15`, 'the whole list')
        assert.equal(await page.evaluate(`[...document.querySelectorAll('.ac-feed li')].indexOf(document.activeElement)`), 8)
        assert.equal(await page.evaluate(`Boolean(document.querySelector('.ac-more'))`), false)
    })

    test('My Activity: edit opens from the header, and sign out ends the session', async () => {
        const alice = await app.createUser('alice')
        await openAccount(alice)
        await pressIn('.ac-head', 'Edit profile')
        await until(`Boolean(document.querySelector('.ac-photo'))`, 'the editor')
        await key('Escape')
        await until(`document.activeElement.innerText.trim() === 'Edit profile'`, 'focus back on Edit profile')
        hooks.calls.length = 0
        await pressIn('.ac-head', 'Sign out')
        await atHome()
        assert.equal(called('POST /logout'), 1)
        assert.equal(await signedInAs(), '')
    })

    test('My Activity fits phones in both themes', async () => {
        const alice = await app.createUser('alice')
        await fillHistory(alice)
        await givePasskey(alice)
        for (const [width, theme] of [[320, 'light'], [390, 'dark'], [1280, 'light']]) {
            await page.send('Emulation.setDeviceMetricsOverride', { width, height: width < 768 ? 1100 : 900, deviceScaleFactor: 1, mobile: width < 768 })
            await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] })
            for (const name of ['overview', 'payments', 'activity', 'security']) {
                await openAccount(alice, `?tab=${name}`)
                if (name === 'security') await sees('on one device')
                const over = await page.evaluate('document.documentElement.scrollWidth - innerWidth')
                assert.ok(over <= 0, `${name} at ${width} is ${over}px too wide`)
                if (!process.env.SHOTS) continue
                await sleep(500)
                const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
                fs.writeFileSync(path.join(process.env.SHOTS, `act-${width}-${theme}-${name}.png`), Buffer.from(data, 'base64'))
            }
        }
        await page.send('Emulation.clearDeviceMetricsOverride')
    })
})
