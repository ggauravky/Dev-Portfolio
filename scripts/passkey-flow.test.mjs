// The browser side of passkey sign-in (D-256): waiting for the server, the tap,
// every refusal, and the browsers where the button stays hidden.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LOGIN_VIEWS } from '../src/lib/loginFlow.js'
import { createRequestHolder, runPasskeyTap, viewForPromptError, viewForServerError } from '../src/lib/passkeyFlow.js'
import { isUnsupportedBrowser, suggestPasskeyName } from '../src/lib/passkeySupport.js'
import { RequestError } from '../src/lib/request.js'

const named = (name) => Object.assign(new Error(name), { name })
const flush = () => new Promise((resolve) => { setTimeout(resolve, 5) })

/** A page with a clock we move by hand. `load`, `prompt`, `verify` can be replaced. */
function page(overrides = {}) {
    const attempt = new AbortController()
    const t = {
        clock: 0, loads: 0, views: [], prompts: [], sent: [], attempt,
        load: async () => ({ options: { challenge: `c${t.loads}` }, expiresInSeconds: 300 }),
        prompt: async (options) => { t.prompts.push(options.challenge); return { id: 'x' } },
        verify: async (credential) => { t.sent.push(credential); return { id: 'user' } },
        checkSession: async () => null,
        ...overrides,
    }
    t.holder = createRequestHolder(() => { t.loads += 1; return t.load() }, () => t.clock)
    t.tap = (signal = attempt.signal) => runPasskeyTap({
        holder: t.holder, prompt: t.prompt, send: t.verify, didItWork: t.checkSession,
        show: (view, error) => { t.views.push(view); t.error = error }, signal, now: () => t.clock, slowAfterMs: 10,
    })
    return t
}

test('a request fetched ahead opens the prompt on the tap, and is used once', async () => {
    const t = page()
    t.holder.prepare()
    t.holder.prepare()
    await flush()
    assert.equal(t.loads, 1)
    await t.tap()
    assert.equal(t.loads, 1)
    assert.deepEqual(t.views, ['passkeyOpening', 'passkeyPrompt', 'passkeyVerifying'])
    await t.tap()
    assert.deepEqual(t.prompts, ['c1', 'c2'])
})

test('a request that arrives long after the tap asks for one more tap', async () => {
    const t = page()
    const { load } = t
    t.load = async () => { await new Promise((resolve) => { setTimeout(resolve, 30) }); t.clock += 40000; return load() }
    await t.tap()
    assert.deepEqual(t.views, ['passkeyOpening', 'passkeyWaking', 'passkeyReady'])
    assert.equal(t.prompts.length, 0)
    t.clock -= 40000 // the wait counts from when it was asked for
    await t.tap()
    assert.deepEqual([t.prompts.length, t.loads, t.sent.length], [1, 1, 1])
})

test('an old request is replaced before the prompt opens', async () => {
    const t = page()
    t.holder.prepare()
    await flush()
    t.clock = 171 * 1000
    await t.tap()
    assert.deepEqual(t.prompts, ['c2'])
})

test('closing the prompt is calm, and the next tap works at once', async () => {
    const t = page()
    const { prompt } = t
    t.prompt = async () => { throw named('NotAllowedError') }
    await t.tap()
    assert.equal(t.views.at(-1), 'passkeyCancelled')
    assert.equal(LOGIN_VIEWS.passkeyCancelled.look, '')
    t.prompt = prompt
    await t.tap()
    assert.deepEqual([t.loads, t.sent.length], [1, 1])
})

test('leaving or cancelling shows nothing more and sends nothing', async () => {
    const t = page()
    t.prompt = () => new Promise((_, reject) => { t.attempt.signal.addEventListener('abort', () => reject(named('AbortError'))) })
    const done = t.tap()
    await flush()
    t.attempt.abort()
    await done
    assert.equal(t.views.at(-1), 'passkeyPrompt')
    assert.equal(t.sent.length, 0)

    const slow = page()
    slow.load = async () => { await flush(); return { options: { challenge: 'late' }, expiresInSeconds: 300 } }
    const waiting = slow.tap()
    slow.attempt.abort()
    await waiting
    assert.deepEqual([slow.views, slow.prompts], [['passkeyOpening'], []])
})

test('no answer after signing: ask who is signed in before calling it a failure', async () => {
    for (const kind of ['timeout', 'network', 'server']) {
        const worked = page({ verify: async () => { throw new RequestError(kind) }, checkSession: async () => ({ id: 'user' }) })
        await worked.tap()
        assert.equal(worked.views.at(-1), 'passkeyVerifying', kind)
        const lost = page({ verify: async () => { throw new RequestError(kind) } })
        await lost.tap()
        assert.equal(lost.views.at(-1), 'passkeyUnanswered', kind)
        assert.equal(lost.loads, 2, 'the next try has a new request')
    }
})

test('an expired or used request says to press again, with a new one ready', async () => {
    const t = page({ verify: async () => { throw new RequestError('http', { status: 400, code: 'PASSKEY_CHALLENGE_EXPIRED' }) } })
    await t.tap()
    assert.equal(t.views.at(-1), 'passkeyAgain')
    await flush()
    assert.equal(t.loads, 2)
})

test('every refusal has its own view, and none blocks Google', () => {
    const view = (kind, more) => viewForServerError(new RequestError(kind, more))
    assert.equal(view('http', { status: 401, code: 'PASSKEY_REJECTED' }), 'passkeyRejected')
    assert.equal(view('http', { status: 400, code: 'PASSKEY_COOKIE_MISSING' }), 'passkeyAgain')
    assert.equal(view('http', { status: 404, code: 'PASSKEYS_OFF' }), 'passkeyUnusable')
    assert.equal(view('http', { status: 429 }), 'passkeyLimit')
    assert.equal(view('server', { status: 503 }), 'passkeyUnanswered')
    assert.equal(view('offline'), 'offline')
    assert.equal(viewForPromptError(named('NotAllowedError')), 'passkeyCancelled')
    assert.equal(viewForPromptError(named('SecurityError')), 'passkeyUnusable')
    for (const [name, item] of Object.entries(LOGIN_VIEWS)) {
        assert.ok(item.title && item.text && item.button, name)
        if (name.startsWith('passkey')) assert.equal(item.button, 'Continue with Google', name)
    }
})

test('the button stays hidden in in-app browsers and where passkeys do not exist', () => {
    const can = (userAgent, more) => !isUnsupportedBrowser({ userAgent, secure: true, hasApi: true, ...more })
    const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
    const android = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'
    assert.ok(can(`${iphone} Version/18.0 Mobile/15E148 Safari/604.1`))
    assert.ok(can(`${iphone} CriOS/130.0 Mobile/15E148 Safari/604.1`))
    assert.ok(can(android))
    assert.ok(can('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0'))
    assert.ok(!can(android, { hasApi: false }))
    assert.ok(!can(android, { secure: false }))
    for (const ua of [
        `${iphone} Mobile/15E148`, `${iphone} Mobile/15E148 Instagram 300.0`, `${iphone} Mobile/15E148 [FBAN/FBIOS;FBAV/400]`,
        `${iphone} Version/18.0 Mobile/15E148 Safari/604.1 [LinkedInApp]/9.0`, android.replace('Pixel 8', 'Pixel 8; wv'),
    ]) assert.ok(!can(ua), ua)
})

test('a new passkey gets a name people recognise', () => {
    const name = suggestPasskeyName
    assert.equal(name('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36 Edg/130.0'), 'Edge on Windows')
    assert.equal(name('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1'), 'Safari on iPhone')
    assert.equal(name('Mozilla/5.0 (Linux; Android 15; Pixel 8) Chrome/130.0 Mobile Safari/537.36'), 'Chrome on Android')
    assert.equal(name('something new'), 'My passkey')
})

test('the page gets the reason, so it can word it', async () => {
    const t = page({ verify: async () => { throw new RequestError('http', { status: 409, code: 'PASSKEY_LIMIT', message: 'Full' }) } })
    await t.tap()
    assert.deepEqual([t.views.at(-1), t.error.code], ['passkeyUnusable', 'PASSKEY_LIMIT'])
})
