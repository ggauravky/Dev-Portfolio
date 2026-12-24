// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Writing with a model (D-237): one pass, or a checked pass with one repair,
// and the plain fallback when no provider can answer. The order of providers,
// the time left and the free-tier budget are all decided here.

import { CLEANUP_RESERVE_MS, MIN_GENERATION_MS, PROVIDER_TIMEOUT_MS, outputTokens } from './config.js'
import { generateAnswer } from './providers.js'
import { activeProviders } from './quota.js'

// Long, judgement-heavy answers (D-134): in the live check the configured Groq
// model added unsupported claims to critiques ("five public projects…") while
// Gemini kept to the evidence, and these prompts are the largest, which Groq's
// 7K tokens-per-minute budget fits worst. They try Gemini first; Groq remains
// the fallback, and the order is only ever among the configured free providers.
export const HEAVY_MODES = new Set(['compare', 'evaluate', 'interview', 'summary'])
export function providerOrderFor(mode, order) {
    if (!HEAVY_MODES.has(mode) || !order.includes('gemini')) return order
    return ['gemini', ...order.filter((name) => name !== 'gemini')]
}

/** `ctx` is the request's context (handler.js), `turn` the answer being built. */
export function createGenerator(ctx, turn) {
    const { env, deps, say, modelGate, quotaManager, onSkip, remaining, signal } = ctx
    // One model pass: streamed to the visitor, or collected when `emit` is false.
    const modelPass = async ({ messages, chunks, mode, fallbackText, emit }) => {
        const allowed = await modelGate()
        const stream = generateAnswer({
            messages, chunks, matched: true, keys: env, fetchImpl: deps.fetchImpl, quota: quotaManager,
            // Too little time left to generate safely: answer without a model.
            order: allowed && remaining() > MIN_GENERATION_MS ? providerOrderFor(mode, activeProviders(env)) : [], onSkip,
            firstTokenMs: Math.min(deps.firstTokenMs || PROVIDER_TIMEOUT_MS, Math.max(1000, remaining() - CLEANUP_RESERVE_MS)), idleMs: deps.idleMs,
            signal, maxTokens: outputTokens(mode, turn.language),
            fallback: fallbackText, onCall: (name) => turn.providerCalls.push(name),
        })
        let text = ''
        let cutHere = false
        let reason = ''
        let from = 'template'
        for await (const part of stream) {
            if (typeof part === 'object') {
                if (part.provider) from = part.provider
                if (part.cut) { cutHere = true; reason = part.reason || 'interrupted' }
                continue
            }
            text += part
            if (emit) say(part)
        }
        return { text, from, cut: cutHere, reason }
    }
    /**
     * A model answer, or the fallback text when no provider can answer.
     * With `verify` (judgement-heavy answers, stabilization F11) the answer
     * is collected and checked before it is shown; if the check finds
     * claims its sources don't support, one repair pass is asked for,
     * and the version with fewer problems is shown. Never more than two
     * passes; a final answer that still has problems carries the
     * unverified note and is never cached.
     */
    return async ({ messages, chunks, mode, fallbackText, verify = null }) => {
        let pass = await modelPass({ messages, chunks, mode, fallbackText, emit: !verify })
        if (verify && pass.from !== 'template' && !pass.cut && !signal.aborted) {
            const problems = verify(pass.text)
            if (problems.length && remaining() > MIN_GENERATION_MS * 2) {
                const review = `\n\n<review note="your previous draft, for correction only">The draft stated things its sources do not support: ${problems.slice(0, 5).map((p) => `“${p.text}”`).join('; ')}. Write the answer again without those claims, and do not add new ones.</review>`
                const again = await modelPass({
                    messages: [messages[0], { ...messages[1], content: `${messages[1].content}${review}` }], chunks, mode, fallbackText: pass.text, emit: false,
                })
                if (again.from !== 'template' && !again.cut && verify(again.text).length < problems.length) pass = again
                turn.flags.push({ type: 'repair-attempted', text: problems[0].text.slice(0, 160) })
            }
            say(pass.text)
        } else if (verify) {
            say(pass.text)
        }
        turn.provider = pass.from
        if (pass.cut) { turn.cut = true; turn.interruption = pass.reason }
        if (pass.from === 'template') turn.fallback = true
        return pass.text
    }
}
