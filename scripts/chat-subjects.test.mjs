// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Questions about the thing a visitor is viewing (D-244), end to end through the
// handler. The mocked model always declines, so a fact that reaches it fails.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildCorpus, faqKeysOf, loadSiteData } from '../lib/chat/corpus.js'
import { prepareIndex } from '../lib/chat/retrieve.js'
import { createChatHandler } from '../lib/chat/handler.js'
import { createMemoryStore } from '../lib/chat/store.js'
import { signVisitor } from '../lib/chat/visitor.js'
import { VISITOR_COOKIE } from '../lib/chat/config.js'

const corpus = buildCorpus(await loadSiteData())
const index = prepareIndex({
    version: 'subjects', chunks: corpus.chunks, aliases: corpus.aliases, faqKeys: faqKeysOf(corpus.chunks), profiles: corpus.profiles, records: corpus.records,
})
const ORIGIN = 'https://ggauravky.vercel.app'
const SALT = 'subjects-salt-0123456789abcdef'
const enc = new TextEncoder()
const DECLINE = "I don't have that on Gaurav's site."
const declines = () => new Response(new ReadableStream({
    start(c) {
        for (const l of [{ choices: [{ delta: { content: DECLINE } }] }, { choices: [{ delta: {} }], x_groq: { usage: { total_tokens: 500 } } }, '[DONE]']) c.enqueue(enc.encode(`data: ${typeof l === 'string' ? l : JSON.stringify(l)}\n\n`))
        c.close()
    },
}), { status: 200 })

let T = Date.UTC(2026, 11, 25, 4, 0, 0)
function browser({ typeStep = false, reply = null } = {}) {
    const sent = []
    const store = createMemoryStore({ now: () => T })
    const handler = createChatHandler({
        env: { enabled: true, typeStep, groqKey: 'g', geminiKey: '', mongoUri: '', ipSalt: SALT, origins: [ORIGIN], production: true, onVercel: true, providerOrder: ['groq'] },
        store, index, log: () => {}, embed: async () => null, firstTokenMs: 300, idleMs: 300, now: () => T,
        fetchImpl: async (_url, init) => { sent.push(JSON.parse(init.body)); return (reply && !sent.at(-1).stream ? reply(sent.at(-1)) : null) || declines() },
    })
    const cookie = `${VISITOR_COOKIE}=${signVisitor('d'.repeat(32), SALT, T - 2 * 3600 * 1000)}`
    const ask = async (question, page) => {
        T += 61 * 1000
        const chunks = []
        const before = sent.length
        const res = {
            headers: {}, statusCode: 0, on() {}, setHeader() {}, end() { res.writableEnded = true },
            status(c) { res.statusCode = c; return res }, json(b) { chunks.push(JSON.stringify(b)); return res }, write(s) { res.headersSent = true; chunks.push(s) },
        }
        await handler({
            method: 'POST', socket: {}, headers: { origin: ORIGIN, 'content-type': 'application/json', cookie, 'x-vercel-forwarded-for': '203.0.113.20' },
            body: { sessionId: '4a2b8c1e-5a4d-4e6f-9b7a-1c2d3e4f5a6b', question, tz: 'Asia/Kolkata', ...(page ? { page } : {}) },
        }, res)
        const events = chunks.join('').split('\n').filter(Boolean).map((l) => JSON.parse(l))
        return { text: events.filter((e) => e.t === 'delta').map((e) => e.v).join(''), done: events.at(-1), model: sent.length - before, prompt: JSON.stringify(sent.at(-1) || '') }
    }
    return { ask, store, sent }
}

const SOLO = '/projects/insightaudio'
const SITE = '/projects/dev-portfolio'
const TEAM = '/projects/kanoon-mate'
const ARTICLE = '/blog/irctc-tatkal-system-design'
const SERVICE = '/frontend-development'
const OWNER = 'Gaurav Kumar Yadav'

const AUTHOR = [
    'who developed this', 'who made this', 'who created this', 'who coded this', 'who programmed this', 'who designed this', 'who owns this',
    'who is the developer', 'who is behind this', 'did he build this alone', 'who wrote this code', 'kisne banaya', 'isko kisne banaya hai',
    'किसने बनाया', 'इसको किसने बनाया है', 'who devloped this', 'who bulit this',
]
const PAGES = { solo: SOLO, 'not marked': SITE, team: TEAM, article: ARTICLE, service: SERVICE }

for (const [kind, page] of Object.entries(PAGES)) {
    test(`author, ${kind}`, async (t) => {
        for (const q of AUTHOR) {
            await t.test(q, async () => {
                const r = await browser().ask(q, page)
                assert.equal(r.model, 0, 'no model')
                assert.ok(r.text.split('. ')[0].includes(OWNER) || /^(Yes|No)\b/.test(r.text) && r.text.includes(OWNER), r.text)
                assert.ok(r.text.length < (kind === 'team' ? 420 : 300), r.text)
                assert.equal(r.done.sources[0]?.url, page)
                if (kind === 'solo') assert.match(r.text, /on his own/)
                if (kind === 'not marked') { assert.match(r.text, /[Nn]o teammates are listed/); assert.doesNotMatch(r.text, /on his own|solo project\b/) }
                if (kind === 'team') for (const m of index.records.projects.find((p) => p.group === 'kanoon-mate').team) assert.ok(r.text.includes(m.name) && r.text.includes(m.role), m.name)
            })
        }
    })
}

test('author, no page open: asks which project, with choices', async (t) => {
    for (const q of AUTHOR.filter((x) => x !== 'who is the developer')) {
        await t.test(q, async () => {
            const r = await browser().ask(q)
            assert.equal(r.model, 0)
            assert.match(r.text, /which project|kis project|किस प्रोजेक्ट/i)
            assert.ok(r.done.followUps.length >= 2, 'clickable choices')
        })
    }
})

// [question, what a project's answer says, what it never says]
const FACTS = [
    ['when was this built', /2026/, null],
    ['how long did it take', /doesn’t record how long/, /\b\d+ (days|weeks|months)/],
    ['how much did it cost', /doesn’t record what/, /₹/],
    ['is it live', /live/i, null],
    ['is it open source', /licen[cs]e/i, null],
    ['can I use this code', /licen[cs]e/i, null],
]
for (const [kind, page] of Object.entries(PAGES)) {
    test(`facts, ${kind}`, async (t) => {
        for (const [q, says, never] of FACTS) {
            await t.test(q, async () => {
                const r = await browser().ask(q, page)
                assert.equal(r.model, 0, 'no model')
                if (['solo', 'not marked', 'team'].includes(kind)) {
                    assert.match(r.text, says)
                    if (never) assert.doesNotMatch(r.text, never)
                }
                assert.equal(r.done.sources[0]?.url, page)
            })
        }
    })
}

test('licence: from the real file, and public is not free', async (t) => {
    await t.test('a licensed repository', async () => assert.match((await browser().ask('is it open source', SITE)).text, /MIT/))
    await t.test('a public repository without one', async () => {
        const { text } = await browser().ask('can I use this code', SOLO)
        assert.match(text, /no licence/)
        assert.match(text, /ask Gaurav/)
    })
})

test('cost of a project and price of a service stay apart', async (t) => {
    await t.test('service', async () => assert.match((await browser().ask('how much does this cost', SERVICE)).text, /₹/))
    await t.test('project', async () => assert.doesNotMatch((await browser().ask('how much did this project cost', SITE)).text, /₹/))
    await t.test('his rates, on a project page', async () => assert.doesNotMatch((await browser().ask('how much do you charge for a website?', SITE)).text, /doesn’t record what/))
})

test('short follow-ups keep the topic', async (t) => {
    for (const [q, check] of [
        ['who?', (r) => assert.ok(r.text.includes(OWNER))],
        ['since when?', (r) => assert.match(r.text, /2026/)],
        ['why?', (r) => assert.match(r.prompt, /InsightAudio/)],
        ['tell me more', (r) => assert.match(r.prompt, /InsightAudio/)],
    ]) for (const page of [SOLO, '']) {
        await t.test(`${q} ${page || '(no page)'}`, async () => {
            const b = browser()
            await b.ask('What is InsightAudio built with?', page)
            check(await b.ask(q, page))
        })
    }
})

test('page and topic', async (t) => {
    await t.test('"this" is the page the question was sent from', async () => {
        const b = browser()
        assert.match((await b.ask('Explain this project', SOLO)).prompt, /InsightAudio/)
        assert.match((await b.ask('who developed this', SITE)).text, /Portfolio/)
        assert.match((await b.ask('Explain this project', SITE)).prompt, /How this website/)
    })
    await t.test('moving page, then "it"', async () => {
        const b = browser()
        await b.ask('who made this', SOLO)
        assert.match((await b.ask('is it live', TEAM)).text, /Kanoon-Mate/)
    })
    await t.test('"this" is the page even after another project came up on it', async () => {
        const b = browser()
        await b.ask('who made InstaX', SOLO)
        assert.match((await b.ask('who made this', SOLO)).text, /InsightAudio/)
    })
    await t.test('a named project wins over the page', async () => assert.match((await browser().ask('who developed InstaX', SOLO)).text, /InstaX/))
    await t.test('the first one', async () => {
        const b = browser()
        await b.ask('who made InstaX'); await b.ask('who made InsightAudio')
        assert.match((await b.ask('who made the first one')).text, /InstaX/)
    })
    await t.test('the other project', async () => {
        const b = browser()
        await b.ask('who made InstaX'); await b.ask('who made InsightAudio')
        assert.match((await b.ask('who made the other project')).text, /InstaX/)
    })
    await t.test('cleared page: the conversation, else a question back', async () => {
        assert.match((await browser().ask('Explain this project')).text, /which project/i)
    })
    await t.test('a clarification is answered as the first question', async () => {
        const b = browser()
        await b.ask('who developed this')
        const r = await b.ask('InsightAudio')
        assert.equal(r.model, 0)
        assert.match(r.text, /on his own/)
    })
})

test('wrong assumptions, two questions and unknown names', async (t) => {
    await t.test('which company', async () => {
        const { text, model } = await browser().ask('which company made this for him?', SOLO)
        assert.equal(model, 0)
        assert.match(text, /No company is listed/)
        assert.ok(text.includes(OWNER))
    })
    await t.test('two questions', async () => {
        const { text, model } = await browser().ask('who built this and when was it built?', SOLO)
        assert.equal(model, 0)
        assert.match(text, /on his own/)
        assert.match(text, /2026/)
    })
    await t.test('two sentences', async () => {
        const { text } = await browser().ask('Is it live? Who made it?', TEAM)
        assert.match(text, /live demo/)
        assert.ok(text.includes(OWNER))
    })
    await t.test('did an unknown person build it', async () => {
        const { text, model } = await browser().ask('did Rahul build this?', SOLO)
        assert.equal(model, 0)
        assert.match(text, /Rahul isn’t listed/)
    })
    await t.test('who is an unknown person', async () => assert.doesNotMatch((await browser().ask('who is Rahul Mehta?', SOLO)).text, /Rahul Mehta (is|was) (a|the)/))
    await t.test('a teammate of another project', async () => assert.match((await browser().ask('did Khushi build this?', SOLO)).text, /Khushi isn’t listed/))
})

test('a decline still says what is known, with related questions', async () => {
    const r = await browser().ask('which paint colour did he use on the office wall for this project', SOLO)
    assert.equal(r.model, 1)
    assert.ok(r.text.includes(OWNER), r.text)
    assert.ok(r.done.followUps.length >= 2 && r.done.followUps.every((q) => /InsightAudio/.test(q)), r.done.followUps.join())
})

// ── The small AI step for a question no rule matches (typeStep.js) ──────────

const picks = (content) => () => new Response(JSON.stringify({ choices: [{ message: { content } }], usage: { total_tokens: 210 } }), { status: 200 })

test('type step: the model only picks the type, the record gives the answer', async () => {
    const { ask, sent } = browser({ typeStep: true, reply: picks('author') })
    const r = await ask('whose brainchild is this', SOLO)
    assert.match(r.text, /^\**Gaurav Kumar Yadav[\s\S]*on his own/)
    assert.equal(sent.length, 1, 'one small call and no written answer')
    assert.ok(JSON.stringify(sent[0]).length < 1400, 'small')
    assert.ok(!sent[0].stream)
})

test('type step: a reply off the list, an error or a refusal changes nothing', async () => {
    for (const reply of [picks('other'), picks('Gaurav built it with Rahul'), picks(''), () => new Response('{}', { status: 500 }), () => new Response('{}', { status: 429 }), () => { throw new Error('offline') }]) {
        const { ask } = browser({ typeStep: true, reply })
        assert.match((await ask('whose brainchild is this', SOLO)).text, /InsightAudio/)
    }
})

test('type step: not used when a rule matches, without a subject, or for a question that wants writing', async () => {
    const { ask, sent } = browser({ typeStep: true, reply: picks('author') })
    for (const [question, page] of [['who made this', SOLO], ['whose brainchild is this', null], ['explain how this works', SOLO], ['what were the hardest challenges here', SOLO]]) await ask(question, page)
    assert.equal(sent.filter((body) => !body.stream).length, 0)
})

// ── Questions it could not answer ───────────────────────────────────────────

test('a missed question is saved with its page, type and date, and nothing about the visitor', async () => {
    const { ask, store } = browser()
    await ask('My name is Rohan Verma, mail rohan@example.com or 9876543210: does InsightAudio support Klingon subtitles for Priya Nair?', SOLO)
    assert.equal(store.misses.length, 1)
    const [miss] = store.misses
    assert.deepEqual(Object.keys(miss).sort(), ['createdAt', 'page', 'question', 'reason', 'type'])
    assert.doesNotMatch(miss.question, /Rohan|Verma|example\.com|98765|Priya|Nair/)
    assert.match(miss.question, /InsightAudio/)
    assert.match(miss.page, /\/projects\/insightaudio$/)
    assert.ok(miss.createdAt instanceof Date)
})

test('an answered question is not saved as missed', async () => {
    const { ask, store } = browser()
    for (const question of ['who made this', 'is it live', 'can I use this code']) await ask(question, SOLO)
    assert.equal(store.misses.length, 0)
})
