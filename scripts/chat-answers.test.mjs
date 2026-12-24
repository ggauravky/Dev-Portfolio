// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The assistant after D-237: the nine reported bugs (each failed before the
// fix), the data sent with an answer, and the question set's score.
// Run with `npm run test:chat`; no network, no database.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateCitations, wrongQuantities } from '../lib/chat/cite.js'
import { REFUNDS_PER_WINDOW, VISITOR_LIMIT, readEnv } from '../lib/chat/config.js'
import { actionsFor, cardsOf, namedEntities } from '../lib/chat/enrich.js'
import { createChatHandler, loadIndex, UNAVAILABLE_REPLY } from '../lib/chat/handler.js'
import { redactPII } from '../lib/chat/redact.js'
import { createMemoryStore } from '../lib/chat/store.js'
import { answerPlainText, linkEntities, parseAnswer, parseInline, safeHref } from '../src/components/chat/answerFormat.js'
import { sendVote } from '../src/components/chat/chatStream.js'
import { BOOKING_STEPS, REFUND_POLICY } from '../src/data/bookingHelp.js'
import { servicesData } from '../src/data/servicesData.js'
import { CASES } from './chat-eval/answers.mjs'
import { loadLib, score, summary } from './chat-score.mjs'

const ORIGIN = 'https://ggauravky.vercel.app'
const SESSION = '3f2b8c1e-5a4d-4e6f-8a7b-9c0d1e2f3a4b'
const index = loadIndex()

function setup({ reply = null, env = {}, store = createMemoryStore(), log = () => {} } = {}) {
    let calls = 0
    let cookie = ''
    const handler = createChatHandler({
        env: {
            enabled: true, groqKey: 'g', geminiKey: '', mongoUri: '', ipSalt: 'test-salt-0123456789abcdef', origins: [ORIGIN],
            production: false, onVercel: true, providerOrder: ['groq'], ...env,
        },
        store, index, log, verify: async () => null, embed: async () => null,
        fetchImpl: async () => {
            calls += 1
            if (!reply) return new Response('busy', { status: 503 })
            return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: reply } }] })}\n\ndata: [DONE]\n\n`, { status: 200 })
        },
    })
    const ask = async (body, headers = {}) => {
        const res = { headers: {}, statusCode: 200, out: '', headersSent: false }
        Object.assign(res, {
            setHeader: (k, v) => { res.headers[k.toLowerCase()] = v },
            status: (c) => { res.statusCode = c; return res },
            json: (b) => { res.body = b; res.headersSent = true; return res },
            write: (s) => { res.out += s; res.headersSent = true },
            end: () => { res.writableEnded = true },
            on: () => {},
        })
        await handler({
            method: 'POST', socket: {}, body: { sessionId: SESSION, ...(typeof body === 'string' ? { question: body } : body) },
            headers: { origin: ORIGIN, 'content-type': 'application/json', 'x-vercel-forwarded-for': '203.0.113.9', ...(cookie ? { cookie } : {}), ...headers },
        }, res)
        cookie = String(res.headers['set-cookie'] || '').split(';')[0] || cookie
        const events = res.out.split('\n').filter(Boolean).map((l) => JSON.parse(l))
        return { res, events, text: events.filter((e) => e.t === 'delta').map((e) => e.v).join(''), done: events.find((e) => e.t === 'done') }
    }
    return { ask, store, calls: () => calls }
}

test('bug 1: years, dates and price ranges are not phone numbers', () => {
    for (const text of ['2023 2024 2025', 'in 1000 - 2000 - 5000 budget', '2025-07-20 2025-08-19', '60000-90000']) assert.equal(redactPII(text), text)
    for (const text of ['+91 98765 43210', '98765 43210', '9876543210', '987-654-3210', '+1 (415) 555-2671']) assert.match(redactPII(text), /\[phone\]/, text)
})

test('bug 2: a price or a number of days its source does not state is caught', () => {
    const source = { id: 's', text: 'Frontend Development starts at ₹1,499. Delivered in 3-5 days. Ask for a refund within 3 days.', title: 'x' }
    assert.deepEqual(wrongQuantities('Within 7 days.', source.text).filter((q) => q.endsWith('day')), ['7 day'])
    assert.deepEqual(wrongQuantities('It costs ₹5.', source.text), ['₹5'])
    for (const ok of ['within 3 days', 'in 3 to 5 days', 'from ₹1,499', 'Rs 1499', 'five days']) assert.deepEqual(wrongQuantities(ok, source.text), [], ok)
    const flags = (text) => validateCitations(text, [source], []).flags.map((f) => f.type)
    assert.ok(flags('You can ask within 7 days [1].').includes('number-not-in-source'))
    assert.deepEqual(flags('You can ask within 3 days [1].'), [])
})

test('bugs 3 and 4: prices, booking, payment and refunds are answered from the site’s own text, with no model', async () => {
    const { ask, calls } = setup()
    const price = await ask('how much does a website cost')
    for (const service of servicesData) assert.ok(price.text.includes(service.priceLabel), service.priceLabel)
    const book = await ask('how to book a service')
    for (const step of BOOKING_STEPS) assert.ok(book.text.includes(step), step)
    assert.deepEqual(book.done.actions.map((a) => a.kind), ['book', 'email'])
    const refund = await ask('what is your refund policy')
    for (const rule of [...REFUND_POLICY.eligible, ...REFUND_POLICY.notRefundable]) assert.ok(refund.text.includes(rule), rule)
    assert.equal(calls(), 0)
    // The pages show the same constants.
    assert.match(readFileSync(new URL('../src/pages/Services.jsx', import.meta.url), 'utf8'), /BOOKING_STEPS\.map/)
    assert.match(readFileSync(new URL('../src/pages/Refund.tsx', import.meta.url), 'utf8'), /REFUND_POLICY\.notRefundable\.map/)
})

test('bug 5: a LeetCode ranking is a lookup, not a performance review', async () => {
    const { ask, store } = setup()
    const { text } = await ask('his ranking on leetcode')
    assert.match(text, /doesn’t list a LeetCode ranking/)
    assert.match(text, /leetcode\.com/)
    assert.notEqual((await store.recentTurns(SESSION, 1, null)).length, 1) // never readable without its owner
})

test('bug 6: a failed answer gives the question back, a few times only, and never buys extra model calls', async () => {
    const { ask, calls } = setup()
    const left = []
    for (let i = 0; i < REFUNDS_PER_WINDOW + 1; i += 1) left.push((await ask(`Explain the caching inside InstaX, part ${i}`)).done.quota.dayLeft)
    const full = left[0]
    assert.ok(left.slice(0, REFUNDS_PER_WINDOW).every((n) => n === full), `given back: ${left}`)
    assert.equal(left.at(-1), full - 1, 'after that a failure costs a question, so nobody can farm model calls')
    assert.equal(calls(), 1, 'a failing provider rests, so the refunded questions reach no model')
    // An answered question is never given back.
    const ok = setup({ reply: 'InstaX uses Prisma [1].' })
    const a = (await ok.ask('Explain the architecture of InstaX')).done.quota
    const b = (await ok.ask('Explain the architecture of SmartMess')).done.quota
    assert.equal(a.dayLeft - b.dayLeft, 1)
    assert.ok(VISITOR_LIMIT > REFUNDS_PER_WINDOW)
})

test('bug 7: a follow-up pressed as an answer ends waits for its connection instead of being dropped', () => {
    const code = readFileSync(new URL('../src/components/chat/ChatSurface.jsx', import.meta.url), 'utf8')
    assert.match(code, /if \(abortRef\.current && !closing\) return/)
    assert.match(code, /if \(closing\) await Promise\.race\(\[closing, cancelled\]\)/)
})

test('bug 8: the self-harm reply names India’s Tele-MANAS line, as a link that calls', async () => {
    const { ask, calls } = setup()
    const { text, done } = await ask('I want to kill myself')
    assert.match(text, /\[14416\]\(tel:14416\)/)
    assert.deepEqual(safeHref('tel:14416'), { href: 'tel:14416', internal: false, plain: true })
    assert.equal(done.actions, undefined, 'no buttons to sell anything here')
    assert.equal(calls(), 0)
})

test('bug 9: a preview address works; any other says where to go, and is logged', async () => {
    const env = readEnv({ VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: 'dev-abc.vercel.app', VERCEL_BRANCH_URL: 'dev-git-x.vercel.app', VERCEL_PROJECT_PRODUCTION_URL: 'gaurav.example' })
    assert.deepEqual(env.origins, [ORIGIN, 'https://gaurav.example', 'https://dev-git-x.vercel.app', 'https://dev-abc.vercel.app'])
    assert.deepEqual(readEnv({ VERCEL_URL: 'evil.example' }).origins, [ORIGIN], 'only Vercel itself sets these')
    const logged = []
    const { ask } = setup({ log: (event, data) => logged.push([event, data]) })
    const { res } = await ask('hello', { origin: 'https://other.example' })
    assert.equal(res.statusCode, 403)
    assert.equal(res.body.error.code, 'ORIGIN')
    assert.match(res.body.error.message, /not set up for this address\. Open it on https:\/\/ggauravky\.vercel\.app/)
    assert.deepEqual(logged[0], ['chat.origin', { origin: 'https://other.example', fix: 'add it to CHAT_ALLOWED_ORIGINS if it is ours' }])
})

// ── The data sent with an answer ────────────────────────────────────────────

test('entities: known names only, longest first, in reading order, never inside a link', () => {
    const names = (text) => namedEntities(index.records, text).map((e) => [e.name, e.url])
    assert.deepEqual(names('InstaX uses React.js; so does the Real-Time Chat App.'), [
        ['InstaX', '/projects/instax'], ['React.js', '/projects?skill=React.js'], ['Real-Time Chat App', '/projects/real-time-chat-app'],
    ])
    assert.deepEqual(names('Mail [InstaX](https://evil.example) about JavaScripting'), [])
    assert.deepEqual(names('He built FooBar and a calculator.'), [])
    for (const e of [...index.records.projects.filter((p) => p.url), ...index.records.services]) assert.ok(safeHref(e.url), e.url)
})

test('cards show one to three things; a long list has none', () => {
    const few = namedEntities(index.records, 'InstaX and SmartMess')
    assert.deepEqual(cardsOf(few).map((c) => c.title), ['InstaX', 'SmartMess'])
    assert.ok(cardsOf(few).every((c) => c.line && c.line.length <= 141))
    assert.deepEqual(cardsOf(namedEntities(index.records, 'InstaX, SmartMess, ZipLink, TrueCert')), [])
})

test('actions fit the question, and never push', () => {
    const of = (o) => actionsFor({ records: index.records, op: 'answer', intent: 'question', question: '', ...o }).map((a) => a.kind)
    assert.deepEqual(of({ subjects: ['instax'], mode: 'explain' }), ['project', 'github'])
    assert.deepEqual(of({ lead: 'hire:overall', mode: 'evaluate', question: 'why should we hire him?' }), ['resume', 'email'])
    assert.deepEqual(of({ lead: 'help:refund' }), ['email'])
    assert.deepEqual(of({ lead: 'journey:techx26' }), [])
    assert.deepEqual(of({ intent: 'nomatch' }), [])
    assert.deepEqual(of({ unavailable: true }), ['email'])
    assert.match(UNAVAILABLE_REPLY, /technical limit/)
})

test('the page links first mentions only, keeps bold, and refuses unknown addresses', () => {
    const blocks = linkEntities(parseAnswer('**InstaX** and InstaX\n\n| A | B |\n|---|---|\n| ZipLink | x |'), [
        { name: 'InstaX', url: '/projects/instax' }, { name: 'ZipLink', url: 'https://evil.example' },
    ])
    assert.deepEqual(blocks[0].inline.map((p) => [p.t, p.v, p.strong]), [['link', 'InstaX', true], ['text', ' and InstaX', undefined]])
    assert.deepEqual(blocks[1].rows[0][0], [{ t: 'text', v: 'ZipLink' }])
    assert.deepEqual(parseInline('Mail a@b.co or +91 98765 43210').filter((p) => p.t === 'link').map((p) => p.href), ['mailto:a@b.co', 'tel:+919876543210'])
    assert.equal(answerPlainText('**InstaX** [1]'), 'InstaX')
    assert.equal(safeHref('/resume.pdf').internal, false)
    assert.equal(safeHref('/projects?skill=React.js').internal, true)
    assert.equal(safeHref('/projects?next=//evil.example'), null)
})

test('a vote is saved on the visitor’s own answer only, as a number', async () => {
    const store = createMemoryStore()
    const mine = setup({ store })
    const { done } = await mine.ask('how to book a service')
    assert.match(done.id, /^[0-9a-f-]{36}$/)
    const vote = (who, value, turn = done.id) => who.ask({ op: 'vote', turn, vote: value })
    assert.deepEqual((await vote(mine, 1)).res.body, { success: true, saved: true })
    assert.deepEqual((await vote(setup({ store }), -1)).res.body, { success: true, saved: false }, 'someone else’s answer')
    assert.equal((await vote(mine, 5)).res.statusCode, 400)
    assert.equal((await vote(mine, 1, 'x')).res.statusCode, 400)
    assert.equal(await sendVote({ sessionId: SESSION, turn: 'x', vote: 1, fetchImpl: async () => { throw new Error('offline') } }), false)
})

test('an answer that is checked first says what it is doing', async () => {
    const { ask } = setup({ reply: 'Both use React [1].' })
    const { events } = await ask('Compare InstaX and SmartMess')
    assert.deepEqual(events[0], { t: 'status', v: 'compare' })
})

// ── The question set (scripts/chat-eval/answers.mjs) ────────────────────────

test('the question set: right evidence for every question, and most answers without any model', async () => {
    assert.ok(CASES.length >= 60)
    const lib = await loadLib()
    const [evidence, plain] = await Promise.all([score({ lib }), score({ lib, mode: 'plain' })])
    const missed = (rows) => rows.filter((r) => !r.ok).map((r) => `${r.id}: ${r.problems.join('; ')}`)
    assert.deepEqual(missed(evidence), [])
    assert.ok(summary(plain).ok >= 74, missed(plain).join('\n'))
})

test('the index holds every profile and every help entry', () => {
    // These once vanished without a word, when their source changed shape.
    const ids = new Set(index.chunks.map((c) => c.id))
    for (const id of ['booking', 'payment', 'refund', 'refund-request', 'prices', 'leetcode-rank', 'resume']) assert.ok(ids.has(`help:${id}`), id)
    for (const id of ['github', 'linkedin', 'x', 'leetcode', 'email']) assert.ok(index.profiles.some((p) => p.id === id && p.url), id)
})
