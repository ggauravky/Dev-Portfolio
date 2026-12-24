// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Scores the assistant on scripts/chat-eval/answers.mjs, through the real
// handler with an in-memory store (never the live database). D-237.
//   node scripts/chat-score.mjs              no network: a stand-in model, keyword
//                                            search; checks routing and evidence
//   node scripts/chat-score.mjs --plain      no model at all: is the fallback useful?
//   node scripts/chat-score.mjs --live       real free-tier models (.env.local keys),
//                                            slow on purpose to stay inside the quotas
//   --lib <folder>   score another copy of lib/chat (a baseline)
//   --only a,b       only these cases    --json <file>   save every answer
//   --min <n>        exit 1 below n percent

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { CASES } from './chat-eval/answers.mjs'

const arg = (name) => {
    const at = process.argv.indexOf(`--${name}`)
    return at < 0 ? '' : process.argv[at + 1] || ''
}
const live = process.argv.includes('--live')
const plain = process.argv.includes('--plain')
const ORIGIN = 'https://ggauravky.vercel.app'
const estimate = (text) => Math.ceil(String(text).length / 4)

if (live && existsSync('.env.local')) {
    for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
        const m = line.match(/^\s*(GROQ_API_KEY|GEMINI_API_KEY)\s*=\s*(.*)\s*$/)
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
    }
}

export async function loadLib(folder = 'lib/chat') {
    const at = (name) => import(pathToFileURL(resolve(folder, name)).href)
    const [{ createChatHandler, loadIndex }, { createMemoryStore }, { createQuota }] = await Promise.all([at('handler.js'), at('store.js'), at('quota.js')])
    return { createChatHandler, loadIndex, createMemoryStore, createQuota }
}

const STAND_IN = 'This is the stand-in answer.'
const encoder = new TextEncoder()

/** One question's exchange with the handler. */
async function ask({ handler, q, page, session, cookie, ip }) {
    const res = { headers: {}, statusCode: 0, out: '', headersSent: false, writableEnded: false, first: 0 }
    const started = Date.now()
    res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v }
    res.status = (c) => { res.statusCode = c; return res }
    res.json = (b) => { res.body = b; res.headersSent = res.writableEnded = true; return res }
    res.write = (s) => { res.headersSent = true; res.first = res.first || Date.now() - started; res.out += s; return true }
    res.end = () => { res.writableEnded = true; return res }
    res.on = () => {}
    await handler({
        method: 'POST',
        headers: { origin: ORIGIN, 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
        socket: { remoteAddress: ip },
        body: { sessionId: session, question: q, ...(page ? { page } : {}) },
    }, res)
    const events = res.out.split('\n').filter(Boolean).map((l) => JSON.parse(l))
    return {
        text: events.filter((e) => e.t === 'delta').map((e) => e.v).join(''),
        done: events.find((e) => e.t === 'done') || null,
        error: res.body?.error || null,
        cookie: String(res.headers['set-cookie'] || '').split(';')[0] || cookie,
        firstMs: res.first, ms: Date.now() - started,
    }
}

/** Run the cases; returns one row per case. */
export async function score({ lib, cases = CASES, mode = 'evidence', onRow = () => {} }) {
    const index = lib.loadIndex()
    const quotaStore = lib.createMemoryStore()
    const rows = []
    for (const [n, c] of cases.entries()) {
        const prompts = []
        const usage = []
        const turns = []
        const store = lib.createMemoryStore()
        const wrapped = { ...store, logTurn: async (turn) => { turns.push(turn); return store.logTurn(turn) } }
        const standIn = async (url, init) => {
            prompts.push(init.body)
            const line = String(url).includes('groq')
                ? `data: ${JSON.stringify({ choices: [{ delta: { content: STAND_IN } }] })}\n\ndata: [DONE]\n\n`
                : `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: STAND_IN }] } }] })}\n\n`
            return new Response(new ReadableStream({ start(ctl) { ctl.enqueue(encoder.encode(line)); ctl.close() } }), { status: 200 })
        }
        const real = async (url, init) => {
            if (!String(url).includes('embedContent')) prompts.push(init.body)
            const res = await fetch(url, init)
            if (!String(url).includes('embedContent')) usage.push(res.status)
            return res
        }
        const handler = lib.createChatHandler({
            env: {
                enabled: true, groqKey: mode === 'plain' ? '' : live ? process.env.GROQ_API_KEY || '' : 'k', geminiKey: mode === 'plain' ? '' : live ? process.env.GEMINI_API_KEY || '' : 'k',
                mongoUri: '', ipSalt: 'evaluation-salt-0123456789', origins: [ORIGIN], production: false, onVercel: false,
                providerOrder: mode === 'plain' ? [] : (process.env.CHAT_PROVIDER_ORDER || 'groq,gemini').split(','),
            },
            store: wrapped, log: () => {}, index, verify: async () => null,
            quota: live ? lib.createQuota({ store: quotaStore, now: Date.now, log: () => {}, production: false }) : undefined,
            fetchImpl: live ? real : standIn,
            ...(live ? {} : { embed: async () => null }),
        })
        const session = `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
        let cookie = ''
        let got
        for (const q of [...(c.before || []), c.q]) {
            prompts.length = 0
            got = await ask({ handler, q, page: c.page, session, cookie, ip: `203.0.113.${(n % 250) + 1}` })
            cookie = got.cookie
            if (live && prompts.length) await new Promise((r) => setTimeout(r, 7000))
        }
        const turn = turns.at(-1) || {}
        const last = prompts.at(-1) || ''
        const answer = got.text
        const context = live || !last ? '' : (JSON.stringify(JSON.parse(last)).match(/<context>[\s\S]*<\/context>/) || [''])[0]
        const where = [...(turn.chunkIds || []), ...(turn.entities || []), ...(got.done?.sources || []).map((s) => s.url), ...(got.done?.entities || []).map((e) => e.url), answer].join(' ')
        const material = `${answer}\n${context}`
        const problems = []
        if (got.error) problems.push(`refused: ${got.error.code}`)
        if (c.notMode && turn.mode === c.notMode) problems.push(`mode ${turn.mode}`)
        if (c.op && !c.op.includes(turn.operation)) problems.push(`operation ${turn.operation}`)
        if (c.src && !c.src.some((s) => where.includes(s))) problems.push('no expected source')
        for (const re of c.facts || []) if (!re.test(material)) problems.push(`missing ${re}`)
        for (const re of c.not || []) if (re.test(answer) || (re.source.includes('phone') && re.test(turn.question || ''))) problems.push(`contains ${re}`)
        if (c.lang && turn.language !== c.lang) problems.push(`language ${turn.language}`)
        if (c.declined && !(turn.operation === 'reply' || ['nomatch', 'declined', 'gibberish'].includes(turn.intent) || /only answer questions about|can(’|')?t (help|answer)|not (documented|listed|mention)/i.test(answer))) problems.push('not declined')
        const row = {
            id: c.id, cat: c.cat, q: c.q, ok: problems.length === 0, problems, op: turn.operation, mode: turn.mode, provider: turn.provider, answer,
            calls: prompts.length, tokensIn: prompts.reduce((s, p) => s + estimate(p), 0), tokensOut: estimate(answer), firstMs: got.firstMs, ms: got.ms,
            fallback: Boolean(turn.fallback), flags: turn.validation || [], done: got.done,
        }
        rows.push(row)
        onRow(row)
    }
    return rows
}

export function summary(rows) {
    const cats = new Map()
    for (const r of rows) {
        const c = cats.get(r.cat) || { ok: 0, all: 0 }
        c.all += 1
        if (r.ok) c.ok += 1
        cats.set(r.cat, c)
    }
    const model = rows.filter((r) => r.calls)
    const mean = (list, f) => (list.length ? Math.round(list.reduce((s, x) => s + f(x), 0) / list.length) : 0)
    const mid = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] || 0
    return {
        ok: rows.filter((r) => r.ok).length, all: rows.length, percent: Math.round((rows.filter((r) => r.ok).length / rows.length) * 1000) / 10,
        categories: Object.fromEntries([...cats].map(([k, v]) => [k, `${v.ok}/${v.all}`])),
        withModel: model.length, tokensPerModelAnswer: mean(model, (r) => r.tokensIn), tokensPerQuestion: mean(rows, (r) => r.tokensIn), outPerModelAnswer: mean(model, (r) => r.tokensOut),
        medianFirstMs: mid(model.map((r) => r.firstMs)), medianMs: mid(model.map((r) => r.ms)),
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    // --cases <file>: another question set, such as the untuned chat-eval/holdout.mjs.
    const set = arg('cases') ? (await import(pathToFileURL(resolve(arg('cases'))).href)).CASES : CASES
    const only = arg('only').split(',').filter(Boolean)
    const lib = await loadLib(arg('lib') || undefined)
    const rows = await score({
        lib, mode: plain ? 'plain' : 'evidence', cases: only.length ? set.filter((c) => only.includes(c.id)) : set,
        onRow: (r) => { if (!r.ok) console.log(`miss ${r.id}: ${r.problems.join('; ')}`) },
    })
    const s = summary(rows)
    console.log(`score ${s.ok}/${s.all} (${s.percent}%)`, JSON.stringify(s.categories))
    console.log(`model used for ${s.withModel}; ~${s.tokensPerModelAnswer} tokens in per model answer, ~${s.tokensPerQuestion} per question; out ~${s.outPerModelAnswer}; first word ${s.medianFirstMs} ms, whole ${s.medianMs} ms (median)`)
    if (arg('json')) writeFileSync(arg('json'), JSON.stringify({ summary: s, rows }, null, 1))
    if (arg('min') && s.percent < Number(arg('min'))) process.exit(1)
}
