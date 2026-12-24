// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The small AI step (D-244), off unless CHAT_TYPE_STEP=1: measure it first with
// scripts/chat-type-step.mjs. A short question about one project, article or
// service that no rule matched ("who put this together?") is sorted into a type
// from a fixed list, and the fact is then answered in code from the record. The
// model never writes the answer. It costs about 4% of a written answer. It is
// skipped when the free quota is low, when it is slow, or when its reply isn't
// on the list: the question then goes on as before.

import { GROQ_MODEL, TYPE_STEP_MS, TYPE_STEP_TOKENS, TYPE_STEP_SHARE } from './config.js'
import { isOpenQuestion } from './facts.js'
import { factRoute } from './router.js'
import { cleanUserText } from './redact.js'

// The type → the plain question the rules know.
const ASKS = {
    author: 'who made this', date: 'when was this built', duration: 'how long did it take', cost: 'how much did it cost', status: 'is it live',
    stack: 'what is it built with', licence: 'can I use this code',
}
const PROMPT = `Sort a visitor's question about one software project, article or service. Reply with one word from this list:
author = who made it, wrote it, helped or gets credit
date = when it was made, how old or recent it is
duration = how long the work took
cost = what making it cost
status = whether it is online or can be tried
stack = languages, tools or technology used
licence = whether others may copy, reuse or sell it
other = anything else, or not sure`

const MAX_WORDS = 14

/** The route for the type the model picked, or null. */
export async function typeStep({ route, question, page, turns, index, now, env, fetchImpl = fetch, quota, modelGate, onSkip, signal }) {
    const [subject] = route.entities || []
    if (!env.typeStep || !env.groqKey || route.op !== 'answer' || route.entities?.length !== 1 || route.pinned || route.composite) return null
    if (question.split(/\s+/).length > MAX_WORDS || !isOpenQuestion(question)) return null
    const onPage = page?.group === subject
    if (!onPage && !(index.records?.projects || []).some((p) => p.group === subject)) return null
    if (!(await modelGate())) return null
    const ticket = await quota.reserve('groq', { tokens: TYPE_STEP_TOKENS, generation: false, share: TYPE_STEP_SHARE })
    if (!ticket.ok) {
        onSkip('type', `quota: ${ticket.reason}`)
        return null
    }
    let used
    try {
        const response = await fetchImpl('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { Authorization: `Bearer ${env.groqKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: GROQ_MODEL, temperature: 0, reasoning_effort: 'low', max_completion_tokens: 120,
                messages: [{ role: 'system', content: PROMPT }, { role: 'user', content: cleanUserText(question, 200) }],
            }),
            signal: AbortSignal.any([signal, AbortSignal.timeout(TYPE_STEP_MS)]),
        })
        // Used up: the written answer should not try the same provider either.
        if (response.status === 429) await quota.cooldown('groq', Number(response.headers?.get?.('retry-after')) * 1000 || undefined, 'type step')
        if (!response.ok) throw new Error(`status ${response.status}`)
        const body = await response.json()
        used = body.usage?.total_tokens
        const type = String(body.choices?.[0]?.message?.content || '').trim().toLowerCase().replace(/[^a-z]/g, '')
        if (!Object.hasOwn(ASKS, type)) return null
        const found = factRoute({ asked: ASKS[type], named: onPage ? [] : [subject], page: onPage ? page : null, turns, index, now })
        if (!found?.answer) return null
        return {
            ...route, op: 'fact', type: found.fact.type, reason: `fact by type step: ${type}`, fact: found.fact, subject: found.subject,
            answer: found.answer, entities: found.answer.entities, typeStep: true,
        }
    } catch (error) {
        onSkip('type', String(error?.name === 'TimeoutError' ? 'slow' : error?.message || error).slice(0, 60))
        return null
    } finally {
        await quota.settle(ticket, used)
    }
}
