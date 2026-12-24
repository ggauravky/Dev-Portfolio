// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// What is kept about an answered message (D-237): the stored turn (read back
// for follow-ups and by the Admin Portal) and the one-line server log.

import { questionType } from './facts.js'
import { withoutNames } from './redact.js'

/** The stored turn. Admin Portal fields first (D-101, D-113), then D-134's. */
export const turnRecord = ({ turn, route, page, id, sessionId, owner, question, net, version, at, aborted, complete, latencyMs }) => ({
    _id: id,
    sessionId,
    // Not the cookie id: a keyed hash of visitor + conversation binds the
    // turns to this visitor without linking their conversations.
    owner,
    question,
    answer: turn.answer,
    intent: turn.intent,
    chunkIds: turn.chunkIds,
    retrieval: turn.retrieval,
    matched: turn.matched,
    provider: turn.provider,
    cached: turn.cached,
    latencyMs,
    aborted,
    ipHash: net,
    corpusVersion: version,
    createdAt: at,
    operation: route.op,
    mode: route.mode || null,
    language: route.language,
    entities: turn.entities.slice(0, 8),
    mentioned: turn.mentioned,
    ...(page ? { page: page.group } : {}),
    complete,
    cut: turn.cut,
    fallback: turn.fallback,
    clarification: Boolean(turn.clarify),
    ...(turn.pending ? { pending: turn.pending } : {}),
    answerSource: turn.answerSource,
    validation: turn.flags.map((f) => f.type).slice(0, 8),
    providerCalls: turn.providerCalls,
})

/**
 * A question the assistant couldn't answer (D-244), kept apart from the turns
 * and with nothing that links it to a visitor or a conversation. Null when it
 * was answered. `npm run chat:misses` lists them.
 */
export function missRecord({ turn, page, question, index, at }) {
    if (!['nomatch', 'declined'].includes(turn.intent)) return null
    return { question: withoutNames(question, index).slice(0, 300), page: page?.url || '', type: questionType(question), reason: turn.intent, createdAt: at }
}

/** The server log line: how the answer was made, never what was asked or said. */
export const turnSummary = ({ turn, route, page, latencyMs }) => ({
    op: route.op, mode: route.mode, intent: turn.intent, reason: route.reason, provider: turn.provider, retrieval: turn.retrieval,
    matched: turn.matched, cached: turn.cached, cut: turn.cut, fallback: turn.fallback, latencyMs,
    language: route.language, entities: turn.entities.length, how: route.how, page: page?.group || null, pageUsed: Boolean(route.page),
    plan: turn.plan ? { complex: turn.plan.complex, entities: turn.plan.entities.length, parts: turn.plan.parts.length } : null,
    faq: turn.faq?.match ? { decision: turn.faq.decision, why: turn.faq.why, id: turn.faq.match.chunk.id, score: Number(turn.faq.match.score.toFixed(3)) } : null,
    chunks: turn.chunkIds.slice(0, 8), citations: Object.keys(turn.citations).length, flags: turn.flags.map((f) => f.type), calls: turn.providerCalls,
})
