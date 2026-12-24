// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// POST /api/chat. Request: { sessionId, question, tz?, page? },
//   { sessionId, op: "status" } or { sessionId, op: "vote", turn, vote: 1 | -1 | 0 }.
// `page` is only a path; it is used only when it is exactly a project, article
// or service page in the index (pageContext.js, D-156).
// Response once admitted: NDJSON, one event per line, HTTP 200:
//   {"t":"status","v":"compare"}        (a checked answer is being prepared)
//   {"t":"delta","v":"text"}            (repeated)
//   {"t":"done","id","sources":[{title,url,type}],"followUps":["…"],"quota":{…},"citations":{…},
//    "entities"?:[{name,type,url}],"cards"?:[{title,line,url,type}],"actions"?:[{kind,label,url}],
//    "unverified"?:n,"cut"?:true,"interrupted"?:"length"|"interrupted","clarify"?:{choices}}
// Refused before any work (D-134): JSON { success:false, error:{code,message}, retryAt?, scope? }
//   429 RATE_LIMITED (a visitor or network limit) · 429 BUSY (one request at a time)
//   503 UNAVAILABLE (shared limits can't be enforced, or no stable secret) · 400/405/413/415
//   403 ORIGIN (this address isn't set up) · 403 VERIFY_FAILED (Vercel BotID, D-200)
// Status and vote use no allowance and never reach a model.
// The provider that answered is logged, never sent. Stored data is never returned
// except this conversation's own history, to its own visitor, when asked for it.
//
// Lifecycle (D-134, split into modules in D-237):
//   request.js     who is calling, is the body valid
//   limits.js      identity, lease, visitor and network limits (fails closed
//                  in production without shared counters), refunds
//   router.js      which operation answers: exact answers from data come first
//   operations/    one file per operation. operations/answer.js runs cache →
//                  evidence → written answer → model → verification → fallback
//   generation.js  the model calls, inside the network's model admission
//   enrich.js      names to link, cards and buttons, from the index records
//   turnLog.js     what is stored and logged
// Not a public API: it serves only the site's own page (exact Origin, a
// same-origin fetch) and is not listed in openapi.json (D-108); the limits,
// not those checks, are what bound direct clients.

import { readFileSync } from 'node:fs'
import { createHmac, randomUUID } from 'node:crypto'
import { HISTORY_READ, REQUEST_DEADLINE_MS, readEnv } from './config.js'
import { refuseBots } from '../botid/verify.js'
import { actionsFor, cardsOf, namedEntities } from './enrich.js'
import { createGenerator } from './generation.js'
import { admit, admitModel, quotaStatus } from './limits.js'
import { clientNetwork } from './network.js'
import { resolvePage } from './pageContext.js'
import { createQuota } from './quota.js'
import { RESTING_REPLY, UNAVAILABLE_REPLY } from './replies.js'
import { REFUSALS, callerProblem, parseRequest, readBody, sendError } from './request.js'
import { prepareIndex } from './retrieve.js'
import { analyse } from './router.js'
import { createStore, hashIp } from './store.js'
import { missRecord, turnRecord, turnSummary } from './turnLog.js'
import { typeStep } from './typeStep.js'
import { deriveKey, saltOk, visitorFor } from './visitor.js'
import { answer } from './operations/answer.js'
import { clarify } from './operations/clarify.js'
import { composite } from './operations/composite.js'
import { contact } from './operations/contact.js'
import { fact } from './operations/fact.js'
import { recall } from './operations/recall.js'
import { reply } from './operations/reply.js'
import { structured } from './operations/structured.js'
import { summary } from './operations/summary.js'
import { transform } from './operations/transform.js'
import { isSecretCode } from '../../src/lib/easterEggs/secret.js'
import { CHAT_NOTE } from '../../src/lib/easterEggs/notes.js'

export { CONTACT_FOLLOW_UPS, contactReply, RESTING_REPLY, UNAVAILABLE_REPLY } from './replies.js'
export { mentionedChunks, mentionedPages } from './mentions.js'
export { providerOrderFor } from './generation.js'
export { parseRequest } from './request.js'

let cachedIndex = null
export function loadIndex() {
    if (!cachedIndex) {
        try {
            cachedIndex = prepareIndex(JSON.parse(readFileSync(new URL('./corpus-index.json', import.meta.url), 'utf8')))
        } catch {
            cachedIndex = prepareIndex({ chunks: [] })
        }
    }
    return cachedIndex
}

let cachedStore = null
const defaultStore = (env, log) => {
    if (!cachedStore) cachedStore = createStore({ uri: env.mongoUri, log })
    return cachedStore
}

const defaultLog = (event, data = {}) => {
    console.log(JSON.stringify({ event, ...data }))
}

/** The turns' owner binding: visitor + conversation, keyed (not the cookie id). */
export const ownerOf = (visitorId, sessionId, salt) => createHmac('sha256', deriveKey(salt, 'chat-turn-owner')).update(`${visitorId}|${sessionId}`).digest('hex').slice(0, 32)

const OPERATIONS = { reply, contact, recall, summary, transform, clarify, fact, structured, answer }

/** The answer being built: every operation fills this in, then it is sent and logged. */
const newTurn = (route) => ({
    answer: '',
    language: route.language || 'en',
    intent: route.intent || 'question',
    provider: 'canned',
    retrieval: 'none',
    chunkIds: [],
    matched: false,
    cached: false,
    cut: false,
    interruption: '',
    fallback: false,
    follow: [],
    sources: [],
    citations: {},
    flags: [],
    entities: route.entities || [],
    mentioned: [],
    pending: null,
    clarify: null,
    generatedFrom: 0, // where a model's text starts (after a composite's computed parts)
    answerSource: route.op,
    providerCalls: [],
    faq: null,
    plan: null,
})

const startStream = (res, headers = {}) => {
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    for (const [name, value] of Object.entries(headers)) res.setHeader(name, value)
}

/**
 * Build the handler. Everything external is injectable for tests:
 * env, store, fetchImpl, embed, index, log, now, quota.
 */
export function createChatHandler(deps = {}) {
    return async function chatHandler(req, res) {
        const started = Date.now()
        const env = deps.env || readEnv()
        const log = deps.log || defaultLog
        const now = deps.now || Date.now
        const send = (event) => res.write(`${JSON.stringify(event)}\n`)
        const refuse = ([status, code, message], extra) => sendError(res, status, code, message, extra)
        let releaseLease = async () => {}
        // One absolute deadline for the whole request (stabilization F08), from
        // its first line: validation, identity, MongoDB, admission, history,
        // embedding, generation and logging all share it, and the model gets
        // only what is left minus a reserve for validation, logging and cleanup.
        const deadlineAt = started + (deps.deadlineMs || REQUEST_DEADLINE_MS)
        const remaining = () => deadlineAt - Date.now()
        const stopped = new AbortController()
        const deadline = setTimeout(() => stopped.abort(), Math.max(0, remaining()))
        deadline.unref?.()
        // A client that leaves before admission is never admitted.
        const closed = new AbortController()
        res.on?.('close', () => { if (!res.writableEnded) closed.abort() })

        try {
            // ── 1. Validation: method, caller, body ──
            if (req.method !== 'POST') {
                res.setHeader('Allow', 'POST')
                return refuse([405, 'METHOD_NOT_ALLOWED', 'Use POST.'])
            }
            const problem = callerProblem(req, env)
            if (problem) {
                // Names the address, so a new domain is easy to spot in the log.
                log('chat.origin', { origin: problem.origin, fix: 'add it to CHAT_ALLOWED_ORIGINS if it is ours' })
                return refuse([403, problem.code, problem.message])
            }
            const body = readBody(req)
            if (body.error) return refuse(body.error)
            const parsed = parseRequest(body.value)
            if (parsed.error) return refuse(parsed.error)
            const { sessionId, question, timeZone, op, pagePath, vote } = parsed.value
            const asking = !op

            // The hidden note (D-164). The site answers it in the browser and never
            // sends it; this covers older tabs and direct calls. Before admission,
            // so it spends no quota, reaches no model and is never stored or logged.
            const fixed = asking && isSecretCode(body.value.question) ? CHAT_NOTE : asking && !env.enabled ? RESTING_REPLY : null
            if (fixed) {
                startStream(res)
                send({ t: 'delta', v: fixed })
                send({ t: 'done', sources: [], followUps: [] })
                return res.end()
            }
            // Bots stop here (D-200): before the database, the embedding, the model
            // and the visitor's allowance. Reading the allowance is not checked.
            // Without a verdict the question goes on: the shared limits below
            // already cap what the assistant can cost, and they fail closed.
            if (asking) {
                const refusal = await (deps.verify || refuseBots)({ headers: req.headers, route: 'api/chat', failOpen: true })
                if (refusal) return refuse([refusal.status, refusal.code, refusal.message])
            }
            // Production needs one stable secret for cookies, owner bindings and
            // network hashes; a random per-instance key would break all three.
            if (env.production && !saltOk(env.ipSalt)) {
                log('chat.config', { problem: 'CHAT_IP_HASH_SALT missing or too short' })
                return refuse([503, 'UNAVAILABLE', REFUSALS.UNAVAILABLE])
            }

            // ── 2. Identity and admission ──
            const store = deps.store || defaultStore(env, log)
            const net = hashIp(clientNetwork(req, { onVercel: env.onVercel }), env.ipSalt)
            // An anonymous, signed, HttpOnly visitor cookie (D-113, D-134).
            // The cookie is only read here; a new id is counted and set by
            // limits.js issueVisitor() once its network allows it (D-136).
            const visitor = visitorFor(req, res, { salt: env.ipSalt, production: env.production, now: now() })
            const owner = ownerOf(visitor.id, sessionId, env.ipSalt)

            if (!asking) {
                const status = await quotaStatus({ store, visitor, net, production: env.production, now, res })
                if (!status.ok) return refuse([status.status, status.code, REFUSALS[status.code]], status.retryAt ? { retryAt: status.retryAt } : {})
                res.setHeader('Cache-Control', 'no-store')
                // A thumbs up or down on one stored answer (D-237): its owner only.
                if (op === 'vote') return res.status(200).json({ success: true, saved: await store.voteTurn(vote.turn, owner, vote.value) })
                return res.status(200).json({ success: true, quota: status.quota })
            }

            if (closed.signal.aborted) { clearTimeout(deadline); return undefined }
            const admission = await admit({ store, visitor, net, production: env.production, leaseId: randomUUID(), now, res })
            if (!admission.ok) {
                log('chat.refused', { code: admission.code, scope: admission.scope })
                return refuse([admission.status, admission.code, REFUSALS[admission.code]], { retryAt: admission.retryAt, scope: admission.scope })
            }
            releaseLease = admission.release
            startStream(res, { 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex', 'X-Accel-Buffering': 'no' })

            // ── 3. Routing: the conversation so far, the page, the operation ──
            const turns = await store.recentTurns(sessionId, HISTORY_READ, owner)
            const index = deps.index || loadIndex()
            // The visitor's page, validated against the index (D-156).
            const page = resolvePage(index, pagePath)
            let route = analyse({ question, turns, index, now: now(), page })

            const skipped = []
            const onSkip = (name, reason) => skipped.push(`${name}: ${reason}`.slice(0, 160))
            // Counted once per message, whatever model calls follow (embedding, generation).
            let gatePromise = null
            const modelGate = () => {
                gatePromise = gatePromise || admitModel({ store, net, flagged: admission.flagged, production: env.production, t: now() }).then((gate) => {
                    if (!gate.ok) onSkip('network', gate.reason)
                    return gate.ok
                })
                return gatePromise
            }
            const quotaManager = deps.quota || createQuota({ store, now, log, production: env.production })
            const signal = AbortSignal.any ? AbortSignal.any([closed.signal, stopped.signal]) : closed.signal
            route = await typeStep({ route, question, page, turns, index, now: now(), env, fetchImpl: deps.fetchImpl, quota: quotaManager, modelGate, onSkip, signal }) || route
            const turn = newTurn(route)
            if (route.typeStep) turn.providerCalls.push('type')
            const ctx = {
                env, deps, store, index, page, turns, sessionId, owner, question, timeZone, now, remaining, onSkip, modelGate,
                priorQuestions: [...turns].sort((a, b) => a.at - b.at).map((t) => t.q),
                quotaManager, signal,
                say: (text) => {
                    turn.answer += text
                    send({ t: 'delta', v: text })
                },
                // What is happening while nothing is written yet ("compare", …).
                status: (v) => send({ t: 'status', v }),
            }
            ctx.generate = createGenerator(ctx, turn)

            // ── 4. The operation (lib/chat/operations/, one file each) ──
            if (route.op === 'composite') {
                const rest = await composite(turn, { ...ctx, route })
                route = rest || { ...route, op: 'composite-done' }
            }
            if (route.op !== 'composite-done') await (OPERATIONS[route.op] || answer)(turn, { ...ctx, route })

            // ── 5. Done: the answer's data, then the log ──
            // No model could answer: the question is given back (limits.js).
            const quota = (turn.fallback && !closed.signal.aborted && await admission.refund()) || admission.quota
            const id = randomUUID()
            const unverified = turn.flags.filter((f) => !['replaced-by-computed', 'repair-attempted'].includes(f.type)).length
            if (!closed.signal.aborted) {
                const plain = ['nomatch', 'declined', 'gibberish'].includes(turn.intent) || ['reply', 'recall', 'clarify'].includes(route.op)
                const entities = plain ? [] : namedEntities(index.records, turn.answer)
                const actions = actionsFor({
                    records: index.records, op: route.op, mode: route.mode, intent: turn.intent, question,
                    lead: turn.provider === 'faq' ? turn.faq?.match?.chunk.id : turn.chunkIds[0], subjects: turn.entities,
                    unavailable: turn.answer === UNAVAILABLE_REPLY,
                })
                send({
                    t: 'done', id, sources: turn.sources, followUps: turn.follow, quota, citations: turn.citations,
                    ...(entities.length ? { entities: entities.map(({ name, type, url }) => ({ name, type, url })) } : {}),
                    ...(cardsOf(entities).length ? { cards: cardsOf(entities) } : {}),
                    ...(actions.length ? { actions } : {}),
                    ...(unverified ? { unverified } : {}),
                    ...(turn.cut ? { cut: true, interrupted: turn.interruption || 'interrupted' } : {}),
                    ...(turn.clarify ? { clarify: turn.clarify } : {}),
                })
            }

            // Logged before the response ends: on Vercel, work after res.end()
            // may never run. The visitor already has the `done` event.
            const latencyMs = Date.now() - started
            const outcome = { turn, route, page, latencyMs }
            await store.logTurn(turnRecord({
                ...outcome, id, sessionId, owner, question, net, version: index.version, at: new Date(now()),
                aborted: closed.signal.aborted, complete: !turn.cut && !ctx.signal.aborted && !turn.fallback,
            }))
            const miss = closed.signal.aborted ? null : missRecord({ turn, page, question, index, at: new Date(now()) })
            if (miss) await store.logMiss?.(miss)
            log('chat.turn', {
                ...turnSummary(outcome), skipped, emergency: ctx.quotaManager.state.emergency,
                newVisitor: visitor.isNew, flagged: admission.flagged, salted: saltOk(env.ipSalt),
            })
            clearTimeout(deadline)
            await releaseLease()
            res.end()
        } catch (error) {
            clearTimeout(deadline)
            log('chat.error', { error: String(error?.message || error).slice(0, 200) })
            await releaseLease()
            if (!res.headersSent) return refuse([500, 'CHAT_ERROR', 'The assistant hit a problem. Please try again.'])
            try {
                send({ t: 'done', sources: [], followUps: [], cut: true, interrupted: 'error' })
                res.end()
            } catch { /* connection already gone */ }
        }
        return undefined
    }
}

export default createChatHandler()
