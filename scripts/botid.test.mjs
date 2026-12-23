// Vercel BotID (D-200): the server verdict, the routes that use it, and the
// browser side. No network: checkBotId and fetch are stand-ins.
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { refuseBots } from '../lib/botid/verify.js'
import { proxyToBackend } from '../api/backend.js'
import { createChatHandler } from '../lib/chat/handler.js'
import { protectedFetch, PROTECTED } from '../src/lib/botCheck.js'
import { request } from '../src/lib/request.js'
import { streamChat } from '../src/components/chat/chatStream.js'

const VERCEL = { VERCEL: '1', VERCEL_ENV: 'production' }
const PROOF = JSON.stringify({ b: 0, v: 'x', e: 'y', d: 0 })
const human = async () => ({ isBot: false, isHuman: true })
const bot = async () => ({ isBot: true, isHuman: false })
const down = async () => { throw new Error('no OIDC token') }
const gate = (over = {}) => refuseBots({ headers: { 'x-is-human': PROOF }, route: 'r', failOpen: false, env: VERCEL, check: human, log() {}, ...over })

// ── The verdict ──────────────────────────────────────────────────────────

test('people pass, bots are refused, and the free level is always the one asked for', async () => {
    let options
    assert.equal(await gate({ check: async (o) => { options = o; return human() } }), null)
    assert.equal(options.advancedOptions.checkLevel, 'basic')
    assert.equal(options.developmentOptions.isDevelopment, false, 'an unset NODE_ENV must not mean "human"')
    assert.equal((await gate({ check: bot })).code, 'VERIFY_FAILED')
})

test('a request without a usable proof is refused without asking the service', async () => {
    const check = () => { throw new Error('must not be asked') }
    for (const headers of [{}, { 'x-is-human': '' }, { 'x-is-human': 'nope' }, { 'x-is-human': '"text"' }, { 'x-is-human': '[1]' }, { 'x-is-human': `{"a":"${'x'.repeat(20000)}"}` }, new Headers()]) {
        assert.equal((await gate({ headers, check, failOpen: true }))?.status, 403)
    }
})

test('an outage is not a bot: each route says whether the request goes on', async () => {
    for (const check of [down, async () => ({}), async () => ({ error: 'x' }), () => new Promise(() => {})]) {
        assert.equal((await gate({ check, timeoutMs: 20 })).code, 'VERIFY_UNAVAILABLE')
        assert.equal(await gate({ check, timeoutMs: 20, failOpen: true }), null)
    }
})

test('it runs on every Vercel deployment and only there; report mode never refuses', async () => {
    assert.ok(await gate({ check: bot, env: { VERCEL: '1', VERCEL_ENV: 'preview' } }))
    assert.ok(await gate({ check: bot, env: { VERCEL: '1' } }))
    assert.ok(await gate({ check: bot, env: { ...VERCEL, BOTID_MODE: 'typo' } }), 'an unknown mode still enforces')
    assert.equal(await gate({ check: bot, env: {} }), null)
    assert.equal(await gate({ check: bot, env: { VERCEL: '1', VERCEL_ENV: 'development' } }), null)
    const logged = []
    assert.equal(await gate({ check: bot, env: { ...VERCEL, BOTID_MODE: 'report' }, log: (e) => logged.push(e) }), null)
    assert.deepEqual(logged.map((e) => [e.verdict, e.refused]), [['bot', false]])
    assert.ok(!JSON.stringify(logged).includes(PROOF), 'the proof is never logged')
})

// ── Contact and newsletter, through the site's proxy ─────────────────────

const post = (path, headers = {}, method = 'POST') => new Request(`https://site.example.test/backend/${path}`, {
    method, headers: { origin: 'https://site.example.test', 'content-type': 'application/json', 'x-real-ip': '203.0.113.9', ...headers },
    ...(method === 'POST' ? { body: '{"name":"Asha"}' } : {}),
})
const viaProxy = async (req, check, over = {}) => {
    const calls = []
    const res = await proxyToBackend(req, {
        env: { ...VERCEL, VITE_API_URL: 'https://api.example.test', SITE_PROXY_SECRET: 's' },
        verify: (o) => refuseBots({ ...o, check, log() {} }),
        fetchImpl: async (url, init) => { calls.push({ url, headers: init.headers, body: Buffer.from(init.body || '').toString() }); return Response.json({ success: true }) },
        ...over,
    })
    return { res, calls }
}

test('forms: a person reaches the API once, and the proof is not passed on', async () => {
    for (const path of ['api/contact', 'api/newsletter/subscribe']) {
        const { res, calls } = await viaProxy(post(path, { 'x-is-human': PROOF }), human)
        assert.equal(res.status, 200)
        assert.equal(calls.length, 1)
        assert.equal(calls[0].url, `https://api.example.test/${path}`)
        assert.equal(calls[0].body, '{"name":"Asha"}')
        assert.equal(calls[0].headers.get('x-site-proxy-secret'), 's')
        assert.equal(calls[0].headers.get('x-is-human'), null)
    }
})

test('forms: a bot, a direct call and an outage never reach the API', async () => {
    const cases = [[{ 'x-is-human': PROOF }, bot, 403, 'VERIFY_FAILED'], [{}, human, 403, 'VERIFY_FAILED'], [{ 'x-is-human': PROOF }, down, 503, 'VERIFY_UNAVAILABLE']]
    for (const [headers, check, status, code] of cases) {
        const { res, calls } = await viaProxy(post('api/contact', headers), check)
        const body = await res.json()
        assert.deepEqual([res.status, body.code, calls.length], [status, code, 0])
        assert.ok(!/bot|oidc|token/i.test(body.message), body.message)
    }
})

test('forms: only these posts were opened; admin reads and other newsletter routes stay closed', async () => {
    for (const [path, method, status] of [['api/contact', 'GET', 405], ['api/contact/stats', 'GET', 404], ['api/newsletter/stats', 'GET', 404], ['api/newsletter/unsubscribe', 'POST', 404]]) {
        const { res, calls } = await viaProxy(post(path, { 'x-is-human': PROOF }, method), human)
        assert.deepEqual([path, res.status, calls.length], [path, status, 0])
    }
})

test('sign-in, the Google callback, payments and activity are never checked', async () => {
    const verify = () => { throw new Error('must not be asked') }
    for (const [path, method] of [['api/auth/me', 'GET'], ['api/auth/google/callback', 'GET'], ['api/auth/google/nonce', 'POST'], ['api/auth/logout', 'POST'], ['api/payment/verify', 'POST'], ['api/activity/me', 'GET']]) {
        const { res, calls } = await viaProxy(post(path, {}, method), null, { verify })
        assert.deepEqual([path, res.status, calls.length], [path, 200, 1])
    }
})

test('a slow API is a timeout (it may have done the work); an unreachable one is not', async () => {
    const failing = (error) => viaProxy(post('api/contact', { 'x-is-human': PROOF }), human, { fetchImpl: async () => { throw error } })
    assert.equal((await failing(Object.assign(new Error('t'), { name: 'TimeoutError' }))).res.status, 504)
    assert.equal((await failing(new TypeError('x'))).res.status, 502)
    const kind = async (status) => request('/x', { fetchImpl: async () => Response.json({ message: 'm' }, { status }) }).catch((e) => e.kind)
    assert.deepEqual([await kind(504), await kind(502)], ['timeout', 'server'])
})

// ── Chat ─────────────────────────────────────────────────────────────────

const ask = async (check, { headers = { 'x-is-human': PROOF }, body = {}, failOpen } = {}) => {
    const touched = []
    const seen = []
    const store = new Proxy({}, { get: (_, name) => (name === 'then' ? undefined : async () => { touched.push(name); throw new Error('stop here') }) })
    const res = {
        headersSent: false, headers: {}, chunks: [], setHeader(k, v) { this.headers[k] = v }, on() {},
        status(n) { this.statusCode = n; return this }, json(v) { this.body = v; this.headersSent = true; return this },
        write(v) { this.chunks.push(v); this.headersSent = true }, end() { this.writableEnded = true },
    }
    const handler = createChatHandler({
        env: { enabled: true, production: false, origins: [], ipSalt: 'x'.repeat(40) }, store, log() {}, index: { chunks: [] },
        fetchImpl: async () => { touched.push('model'); throw new Error('no model') },
        verify: (o) => { seen.push(o); return refuseBots({ ...o, env: VERCEL, check, log() {} }) },
    })
    await handler({
        method: 'POST', socket: {},
        headers: { origin: 'http://localhost:5173', 'content-type': 'application/json', ...headers },
        body: { sessionId: '11111111-1111-4111-8111-111111111111', question: 'What has he built?', ...body },
    }, res)
    return { res, touched, seen, failOpen }
}

test('chat: a refused question touches no database, no model and no allowance, and starts no stream', async () => {
    for (const [check, headers] of [[bot, undefined], [human, {}]]) {
        const { res, touched } = await ask(check, headers ? { headers } : {})
        assert.deepEqual([res.statusCode, res.body?.error?.code, touched, res.chunks], [403, 'VERIFY_FAILED', [], []])
    }
})

test('chat: people, and everyone during an outage, go on to the existing limits', async () => {
    for (const check of [human, down]) {
        const { res, touched } = await ask(check)
        assert.ok(touched.length > 0, 'the shared limits were consulted')
        assert.ok(!String(res.body?.error?.code).startsWith('VERIFY_'))
    }
})

test('chat: reading the allowance is not checked', async () => {
    assert.equal((await ask(bot, { headers: {}, body: { op: 'status' } })).seen.length, 0)
})

test('chat: the browser gets the code and shows its own words', async () => {
    const fetchImpl = async () => Response.json({ success: false, error: { code: 'VERIFY_FAILED', message: 'm' } }, { status: 403 })
    await assert.rejects(streamChat({ sessionId: 's', question: 'q', fetchImpl }), { code: 'VERIFY_FAILED' })
    const surface = readFileSync(new URL('../src/components/chat/ChatSurface.jsx', import.meta.url), 'utf8')
    for (const code of ['VERIFY_FAILED', 'VERIFY_UNAVAILABLE']) assert.ok(surface.includes(`${code}:`))
})

// ── The browser side ─────────────────────────────────────────────────────

const saved = { window: globalThis.window, document: globalThis.document, navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator') }
afterEach(() => {
    globalThis.window = saved.window
    globalThis.document = saved.document
    Object.defineProperty(globalThis, 'navigator', saved.navigator)
})

// A stand-in for botid/client/core with its real shape: it replaces the page's
// fetch, waits for a proof, then adds headers to a copy of init.
const browser = async ({ proof = async () => ({ b: 0 }), online = true, answer = async () => Response.json({ ok: true }) } = {}) => {
    const sent = []
    const state = { inits: 0, removed: 0 }
    const pageFetch = async (url, init) => {
        init?.signal?.throwIfAborted()
        sent.push({ url, proof: new Headers(init?.headers).get('x-is-human'), signal: init?.signal })
        return answer(init)
    }
    class XMLHttpRequest { open() {} send() {} setRequestHeader() {} }
    const native = XMLHttpRequest.prototype.send
    globalThis.window = { location: { hostname: 'site.example.test' }, fetch: pageFetch, XMLHttpRequest }
    globalThis.document = { querySelectorAll: () => [{ remove: () => { state.removed += 1 } }] }
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: online }, configurable: true })
    const load = async () => ({
        initBotId({ protect }) {
            state.inits += 1
            state.protect = protect
            const under = window.fetch
            XMLHttpRequest.prototype.send = () => {}
            window.fetch = async (url, init) => {
                const headers = new Headers(init.headers)
                headers.set('x-is-human', JSON.stringify(await proof()))
                return under(url, { ...init, headers })
            }
        },
    })
    const untouched = () => window.fetch === pageFetch && XMLHttpRequest.prototype.send === native
    // A module of its own each time: it keeps BotID for the visit.
    const { protectedFetch: send } = await import(`../src/lib/botCheck.js?${Math.random()}`)
    return { sent, state, untouched, send: (url, init, options) => send(url, init, { load, ...options }) }
}

test('the proof is attached, and the page’s own fetch and XHR are left alone', async () => {
    const b = await browser()
    await b.send('/api/chat', { method: 'POST' })
    await b.send('/api/chat', { method: 'POST' })
    assert.deepEqual(b.sent.map((s) => s.proof), ['{"b":0}', '{"b":0}'])
    assert.equal(b.state.inits, 1)
    assert.ok(b.untouched())
    assert.ok(b.state.protect.every((r) => r.method === 'POST' && r.advancedOptions.checkLevel === 'basic'))
    assert.deepEqual(PROTECTED.map((r) => r.path), ['/api/chat', '/backend/api/contact', '/backend/api/newsletter/subscribe'])
})

test('a challenge that hangs or is blocked ends in an error, sends nothing, and can be tried again', async () => {
    let release
    let mode = 'hang'
    const b = await browser({ proof: () => (mode === 'hang' ? new Promise((r) => { release = r }) : mode === 'blocked' ? Promise.reject({ type: 'error' }) : Promise.resolve({ b: 0 })) })
    await assert.rejects(b.send('/api/chat', { method: 'POST' }, { timeoutMs: 20 }), { code: 'VERIFY_UNAVAILABLE' })
    release({ b: 0 })
    await new Promise((r) => setTimeout(r, 10))
    assert.equal(b.sent.length, 0, 'a late proof must not send it after all')
    mode = 'blocked'
    await assert.rejects(b.send('/api/chat', { method: 'POST' }), { code: 'VERIFY_UNAVAILABLE' })
    assert.equal(b.state.removed, 2)
    mode = 'ok'
    assert.equal((await b.send('/api/chat', { method: 'POST' })).status, 200)
    assert.deepEqual([b.sent.length, b.state.inits], [1, 3])
})

test('Stop works while the proof is being made and while the answer streams', async () => {
    const b = await browser({ proof: () => new Promise(() => {}) })
    const early = new AbortController()
    const waiting = b.send('/api/chat', { method: 'POST', signal: early.signal })
    early.abort()
    await assert.rejects(waiting, { name: 'AbortError' })
    assert.equal(b.sent.length, 0)

    const c = await browser()
    const late = new AbortController()
    await c.send('/api/chat', { method: 'POST', signal: late.signal })
    late.abort()
    assert.equal(c.sent[0].signal.aborted, true)
})

test('a slow answer after the proof is not cut off by the challenge limit', async () => {
    const b = await browser({ answer: () => new Promise((r) => setTimeout(() => r(Response.json({ ok: 1 })), 60)) })
    assert.equal((await b.send('/backend/api/contact', { method: 'POST' }, { timeoutMs: 20 })).status, 200)
})

test('a refused request gets a new challenge next time, and is not repeated by itself', async () => {
    const b = await browser({ answer: async () => Response.json({}, { status: 403 }) })
    await b.send('/api/chat', { method: 'POST' })
    assert.equal(b.sent.length, 1)
    await b.send('/api/chat', { method: 'POST' })
    assert.equal(b.state.inits, 2)
})

test('forms and chat tell offline, a failed check and a lost connection apart', async () => {
    const kindOf = async (options, timeoutMs = 20) => {
        const b = await browser(options)
        const fetchImpl = (url, init) => b.send(url, init, { timeoutMs })
        const form = await request('/backend/api/contact', { method: 'POST', fetchImpl }).catch((e) => e.kind)
        const chat = await streamChat({ sessionId: 's', question: 'q', fetchImpl }).catch((e) => e.code)
        return [form, chat]
    }
    const hang = () => new Promise(() => {})
    assert.deepEqual(await kindOf({ proof: hang }), ['verify', 'VERIFY_UNAVAILABLE'])
    assert.deepEqual(await kindOf({ proof: hang, online: false }), ['offline', 'OFFLINE'])
    assert.deepEqual(await kindOf({ answer: async () => { throw new TypeError('x') } }), ['network', 'NETWORK'])
})

test('on a local server the request goes straight out', async () => {
    await browser()
    window.location.hostname = 'localhost'
    const original = globalThis.fetch
    globalThis.fetch = async () => 'plain'
    try { assert.equal(await protectedFetch('/api/chat'), 'plain') } finally { globalThis.fetch = original }
})

// ── Everything else on the site ──────────────────────────────────────────

test('the challenge is never cached, and no page, crawler file or webhook is covered', () => {
    const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')
    const patterns = [...sw.matchAll(/^ {2}\/(\^.+)\/,$/gm)].map((m) => new RegExp(m[1]))
    assert.ok(patterns.some((p) => p.test('/149e9513-01fa-4fb0-aad4-566afd725d1b/2d206a39-8ed7-437e-a3be-862e0f06eea3/a-4-a/c.js')))
    const paths = PROTECTED.map((r) => r.path)
    for (const open of ['/', '/projects', '/blog', '/robots.txt', '/sitemap.xml', '/llms.txt', '/backend/api/payment/webhook', '/backend/api/auth/google/callback']) assert.ok(!paths.includes(open))
})
