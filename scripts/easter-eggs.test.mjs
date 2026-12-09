// Hidden notes (D-164): `npm run test:eggs`. The shared matching rules, the 404
// triggers' counters, Khushi's row, unlock(), and the chat function's guard
// (no model call, no quota, nothing stored, near misses take the normal path).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SECRET_CODE, createSequenceMatcher, createTapCounter, isKhushi, isSecretCode } from '../src/lib/easterEggs/secret.js'
import { CHAT_NOTE } from '../src/lib/easterEggs/notes.js'
import { registerUnlock } from '../src/lib/easterEggs/console.js'
import { projectsData } from '../src/data/projectsData.js'
import { buildCorpus, faqKeysOf, loadSiteData } from '../lib/chat/corpus.js'
import { prepareIndex } from '../lib/chat/retrieve.js'
import { createChatHandler } from '../lib/chat/handler.js'
import { createMemoryStore } from '../lib/chat/store.js'
import { signVisitor } from '../lib/chat/visitor.js'
import { VISITOR_COOKIE } from '../lib/chat/config.js'

// ── The code: exact match only ─────────────────────────────────────────────

test('the exact code matches, case-insensitively and trimmed', () => {
    for (const ok of ['iloveyou1227', 'ILOVEYOU1227', '  iLoveYou1227\n', '\tiloveyou1227 ']) assert.ok(isSecretCode(ok), JSON.stringify(ok))
})

test('partial, extended, spaced and look-alike codes do not match', () => {
    for (const bad of ['iloveyou122', 'iloveyou12277', 'i love you 1227', 'iloveyou 1227', 'say iloveyou1227', 'iloveyou1227!',
        'iloveyou', '1227', 'ilovey0u1227', 'iloveyou１２２７', '', ' ', null, undefined, 42, ['iloveyou1227'], { code: 'iloveyou1227' }]) {
        assert.equal(isSecretCode(bad), false, JSON.stringify(bad))
    }
})

// ── 404 triggers ───────────────────────────────────────────────────────────

test('typed sequence: matches the code, keeps a bounded buffer, survives a false start', () => {
    const m = createSequenceMatcher()
    const type = (text) => [...text].map((c) => m.push(c))
    assert.equal(type('hello world, this is a long unrelated sentence').some(Boolean), false)
    assert.ok(m.size <= SECRET_CODE.length, 'buffer never grows past the code')
    assert.equal(type('ilove').some(Boolean), false)
    assert.equal(type('iloveyou1227').at(-1), true, 'a false start followed by the code still matches')
    assert.equal(m.size, 0, 'reset after a match')
    assert.equal(type('ILOVEYOU1227').at(-1), true, 'case-insensitive')
    assert.equal(type('iloveyou122').some(Boolean), false)
    m.reset()
    assert.equal(m.size, 0)
    assert.equal(m.push('ab'), false, 'only single characters count')
})

test('taps: five do nothing, the sixth opens, five seconds idle starts over', () => {
    let t = 0
    const c = createTapCounter({ count: 6, idleMs: 5000, now: () => t })
    const tap = (gap = 300) => { t += gap; return c.tap() }
    assert.deepEqual([tap(), tap(), tap(), tap(), tap()], [false, false, false, false, false])
    assert.equal(tap(), true, 'the sixth tap')
    assert.equal(c.taps, 0, 'reset after opening')
    for (let i = 0; i < 5; i += 1) tap()
    assert.equal(tap(5001), false, 'a long pause restarts the count')
    assert.equal(c.taps, 1)
    for (let i = 0; i < 4; i += 1) assert.equal(tap(), false)
    assert.equal(tap(), true)
    c.reset()
    assert.equal(c.taps, 0)
})

// ── Khushi's row ───────────────────────────────────────────────────────────

test('Khushi is found on every project she is credited on, and nobody else is', () => {
    const rows = projectsData.flatMap((p) => (p.team || []).map((member) => ({ slug: p.slug, member })))
    const hers = rows.filter(({ member }) => isKhushi(member)).map(({ slug }) => slug).sort()
    assert.deepEqual(hers, ['mern-linkedin-clone', 'smart-lms'])
    assert.ok(rows.filter(({ member }) => !isKhushi(member)).every(({ member }) => !/khushi/i.test(member.name)))
    assert.equal(isKhushi({ portfolio: 'https://devkhushii.netlify.app' }), true, 'trailing slash ignored')
    assert.equal(isKhushi({ portfolio: 'https://example.com/devkhushii.netlify.app/' }), false)
    assert.equal(isKhushi(null), false)
})

// ── unlock() ───────────────────────────────────────────────────────────────

test('unlock: only the code prints; others get a neutral reply; never overwrites', () => {
    const target = {}
    assert.equal(registerUnlock(target), true)
    assert.equal(registerUnlock(target), true, 'registering twice is harmless')
    const logs = []
    const original = console.log
    console.log = (...args) => logs.push(args)
    try {
        assert.equal(target.unlock(), 'Nothing to unlock.')
        assert.equal(target.unlock('iloveyou'), 'Nothing to unlock.')
        assert.equal(target.unlock({ toString: () => SECRET_CODE }), 'Nothing to unlock.', 'no coercion')
        assert.equal(logs.length, 0, 'wrong codes print nothing')
        assert.equal(target.unlock(' ILOVEYOU1227 '), undefined)
        assert.ok(logs.some((args) => String(args[0]).includes('Undocumented feature unlocked.')))
        const printed = logs.length
        target.unlock(SECRET_CODE)
        assert.equal(logs.length, printed * 2, 'repeatable, same output')
    } finally {
        console.log = original
    }
    assert.equal(Object.keys(target).includes('unlock'), false, 'not enumerable')
    const taken = { unlock: () => 'theirs' }
    assert.equal(registerUnlock(taken), false)
    assert.equal(taken.unlock(), 'theirs', 'an existing unlock is left alone')
})

// ── Chat function guard ────────────────────────────────────────────────────

const corpus = buildCorpus(await loadSiteData())
const index = prepareIndex({
    version: 'eggs', chunks: corpus.chunks, aliases: corpus.aliases, faqKeys: faqKeysOf(corpus.chunks), profiles: corpus.profiles, records: corpus.records,
})
const ORIGIN = 'https://ggauravky.vercel.app'
const SALT = 'eggs-salt-0123456789abcdef0123'
const enc = new TextEncoder()
const groq = (text) => new Response(new ReadableStream({
    start(c) {
        for (const l of [{ choices: [{ delta: { content: text } }] }, { choices: [{ delta: {} }], x_groq: { usage: { total_tokens: 50 } } }, '[DONE]']) {
            c.enqueue(enc.encode(`data: ${typeof l === 'string' ? l : JSON.stringify(l)}\n\n`))
        }
        c.close()
    },
}), { status: 200 })

function harness() {
    let T = Date.UTC(2026, 11, 10, 4, 0, 0)
    const now = () => T
    const calls = []
    const logs = []
    const store = createMemoryStore({ now })
    const handler = createChatHandler({
        env: { enabled: true, groqKey: 'g', geminiKey: '', mongoUri: '', ipSalt: SALT, origins: [ORIGIN], production: true, onVercel: true, providerOrder: ['groq'] },
        store,
        fetchImpl: async (url) => { calls.push(url); return groq('A normal answer.') },
        index,
        log: (event) => logs.push(event), embed: async () => null, firstTokenMs: 300, idleMs: 300, now,
    })
    const cookie = `${VISITOR_COOKIE}=${signVisitor('e'.repeat(32), SALT, T - 2 * 3600 * 1000)}`
    const ask = async (question) => {
        T += 61 * 1000
        const res = { headers: {}, statusCode: 0, chunks: [] }
        res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v }
        res.status = (c) => { res.statusCode = c; return res }
        res.json = (b) => { res.body = b; res.headersSent = true; return res }
        res.write = (s) => { res.headersSent = true; res.chunks.push(s) }
        res.end = () => { res.writableEnded = true }
        res.on = () => {}
        await handler({
            method: 'POST', socket: {},
            headers: { origin: ORIGIN, 'content-type': 'application/json', cookie, 'x-vercel-forwarded-for': '203.0.113.30' },
            body: { sessionId: '4a2b8c1e-5a4d-4e6f-9b7a-1c2d3e4f5a6b', question },
        }, res)
        const events = res.chunks.join('').split('\n').filter(Boolean).map((l) => JSON.parse(l))
        return { res, events, text: events.filter((e) => e.t === 'delta').map((e) => e.v).join('') }
    }
    return { ask, calls, logs, store }
}

test('chat: the code is answered before admission, with no model, quota, storage or log', async () => {
    for (const q of ['iloveyou1227', '  ILOVEYOU1227  ']) {
        const h = harness()
        const { res, events, text } = await h.ask(q)
        assert.equal(res.statusCode, 200)
        assert.equal(text, CHAT_NOTE)
        assert.deepEqual(events.at(-1), { t: 'done', sources: [], followUps: [] })
        assert.equal(h.calls.length, 0, 'no provider call')
        assert.equal(h.store.turns.length, 0, 'nothing stored')
        assert.equal(h.logs.length, 0, 'nothing logged')
    }
})

test('chat: near misses take the normal path (stored, not the note)', async () => {
    for (const q of ['iloveyou122', 'iloveyou12277', 'i love you 1227']) {
        const h = harness()
        const { text } = await h.ask(q)
        assert.notEqual(text, CHAT_NOTE, q)
        assert.ok(!text.includes('Khushi'), q)
        assert.equal(h.store.turns.length, 1, `${q} is a normal, logged turn`)
    }
})
