// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Vercel BotID, Basic level only (free), for the three public actions that cost
// something: a chat question, a contact message and a newsletter sign-up (D-200).
// It comes on top of the origin checks, validation and rate limits, never
// instead of them.
//
// Why checkBotId() is wrapped:
// - it treats any NODE_ENV other than "production" as development and then
//   answers "human", so isDevelopment is always passed;
// - it has no timeout, and an error answer from its service reads as "human".
//
// Outside Vercel (local servers, tests) there is nothing to ask, so the check is
// skipped. On Vercel, in preview and production, it always runs.
// BOTID_MODE: enforce (default) | report (log, never refuse) | off.

import { checkBotId } from 'botid/server'

export const VERIFY_TIMEOUT_MS = 3000
const MAX_PROOF_CHARS = 16 * 1024

const REFUSALS = {
    bot: { status: 403, code: 'VERIFY_FAILED', message: 'We couldn’t verify your request. Please try again.' },
    unavailable: { status: 503, code: 'VERIFY_UNAVAILABLE', message: 'Verification is temporarily unavailable. Please try again shortly.' },
}

const headerOf = (headers, name) => (typeof headers?.get === 'function' ? headers.get(name) : headers?.[name]) || ''

/** The site's own page always attaches a JSON proof; a request without one is not from it. */
const hasProof = (headers) => {
    const proof = String(headerOf(headers, 'x-is-human'))
    if (!proof || proof.length > MAX_PROOF_CHARS) return false
    try {
        const value = JSON.parse(proof)
        return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
    } catch {
        return false
    }
}

const modeOf = (env) => {
    if (env.VERCEL !== '1' || env.VERCEL_ENV === 'development') return 'off'
    const mode = String(env.BOTID_MODE || '').trim().toLowerCase()
    return mode === 'off' || mode === 'report' ? mode : 'enforce'
}

async function verdictOf({ headers, check, timeoutMs }) {
    if (!hasProof(headers)) return { verdict: 'bot', reason: 'no_proof' }
    let timer
    try {
        const result = await Promise.race([
            check({ developmentOptions: { isDevelopment: false }, advancedOptions: { checkLevel: 'basic' } }),
            new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), timeoutMs) }),
        ])
        if (typeof result?.isBot !== 'boolean') return { verdict: 'unavailable', reason: 'no_verdict' }
        return { verdict: result.isBot ? 'bot' : 'human' }
    } catch (error) {
        return { verdict: 'unavailable', reason: String(error?.message || 'error').slice(0, 120) }
    } finally {
        clearTimeout(timer)
    }
}

/**
 * null when the request may go on, otherwise { status, code, message }.
 * `failOpen` is each route's own choice for when the service can't answer.
 */
export async function refuseBots({
    headers, route, failOpen, env = process.env, check = checkBotId, timeoutMs = VERIFY_TIMEOUT_MS,
    log = (event) => console.warn(JSON.stringify(event)),
}) {
    const mode = modeOf(env)
    if (mode === 'off') return null
    const { verdict, reason } = await verdictOf({ headers, check, timeoutMs })
    if (verdict === 'human') return null
    const refused = mode === 'enforce' && !(verdict === 'unavailable' && failOpen)
    log({ event: 'botid', route, verdict, reason, refused })
    return refused ? REFUSALS[verdict] : null
}
