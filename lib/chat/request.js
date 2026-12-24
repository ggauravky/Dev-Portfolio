// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The first step of a request (D-237): who is calling, is the body valid, and
// how a refusal is sent. Nothing here reads the database or calls a model.

import { MAX_BODY_BYTES, MAX_QUESTION_CHARS } from './config.js'
import { validTimeZone } from './memory.js'
import { MAX_PAGE_CHARS } from './pageContext.js'
import { cleanUserText } from './redact.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const DEV_ORIGINS = ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:4173', 'http://127.0.0.1:5173', 'http://localhost:8787']

export const REFUSALS = {
    RATE_LIMITED: 'You have reached the question limit for now.',
    BUSY: 'One question at a time, please: the previous answer is still being written.',
    UNAVAILABLE: 'The assistant is temporarily unavailable. Please try again shortly.',
}

export const sendError = (res, status, code, message, extra = {}) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Robots-Tag', 'noindex')
    if (extra.retryAt) res.setHeader('Retry-After', String(Math.max(1, Math.ceil((Date.parse(extra.retryAt) - Date.now()) / 1000))))
    res.status(status).json({ success: false, error: { code, message }, ...extra })
}

/** Validate and clean the body. Returns { value } or { error: [status, code, message] }. */
export function parseRequest(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: [400, 'BAD_BODY', 'Send a JSON object.'] }
    const { sessionId, question, history, tz, op, page, turn, vote } = body
    if (typeof sessionId !== 'string' || !UUID.test(sessionId)) return { error: [400, 'BAD_SESSION', 'sessionId must be a UUID.'] }
    if (op === 'vote') {
        if (typeof turn !== 'string' || !UUID.test(turn) || ![1, 0, -1].includes(vote)) return { error: [400, 'BAD_VOTE', 'Send the answer id and a vote.'] }
        return { value: { sessionId: sessionId.toLowerCase(), op, vote: { turn: turn.toLowerCase(), value: vote } } }
    }
    if (op !== undefined && op !== 'status') return { error: [400, 'BAD_OP', 'Unknown operation.'] }
    if (op === 'status') return { value: { sessionId: sessionId.toLowerCase(), op: 'status' } }
    if (typeof question !== 'string' || !question.trim()) return { error: [400, 'EMPTY_QUESTION', 'Ask a question.'] }
    if (question.length > MAX_QUESTION_CHARS) return { error: [400, 'TOO_LONG', `Keep questions under ${MAX_QUESTION_CHARS} characters.`] }
    // `history` is accepted for older clients and ignored: the server's own
    // stored turns are the conversation (browser text is never trusted as history).
    if (history !== undefined && !Array.isArray(history)) return { error: [400, 'BAD_HISTORY', 'history must be an array of strings.'] }
    // A page that is not a short string is ignored, not refused: it is a hint.
    const pagePath = typeof page === 'string' && page.length <= MAX_PAGE_CHARS ? page : ''
    const cleaned = cleanUserText(question, MAX_QUESTION_CHARS)
    if (!cleaned) return { error: [400, 'EMPTY_QUESTION', 'Ask a question.'] }
    return { value: { sessionId: sessionId.toLowerCase(), question: cleaned, timeZone: validTimeZone(tz) || 'UTC', pagePath } }
}

/**
 * Who may call: the site's own page only. An exact Origin match (no wildcard),
 * and when the browser says where the request came from (Sec-Fetch-Site), it
 * must be same-origin. Scripts can forge headers; the limits and budgets are
 * what bound the cost of that (D-108).
 *
 * The allowed list is CHAT_ALLOWED_ORIGINS (or the site's own address) plus
 * the address Vercel gave this very deployment (config.js), so a preview
 * works. Any other address gets its own code and says where to go, instead of
 * a vague failure (D-237). Returns null or { code, message, origin }.
 */
export function callerProblem(req, env) {
    const origin = String(req.headers.origin || '')
    const allowed = env.production ? env.origins : [...env.origins, ...DEV_ORIGINS]
    if (origin ? !allowed.includes(origin) : env.production) {
        return {
            code: 'ORIGIN',
            message: `The assistant is not set up for this address. Open it on ${allowed[0] || 'the main site'} instead.`,
            origin: origin.slice(0, 120) || 'none',
        }
    }
    const site = String(req.headers['sec-fetch-site'] || '')
    if (env.production && site && site !== 'same-origin') return { code: 'ORIGIN', message: 'Cross-site requests are not allowed.', origin: site.slice(0, 20) }
    return null
}

/** Read the JSON body. Returns { value } or { error: [status, code, message] }. */
export function readBody(req) {
    if (!/^application\/json\b/i.test(String(req.headers['content-type'] || ''))) return { error: [415, 'CONTENT_TYPE', 'Send application/json.'] }
    const tooLarge = { error: [413, 'TOO_LARGE', 'Request body is too large.'] }
    const declared = Number(req.headers['content-length'] || 0)
    if (declared > MAX_BODY_BYTES) return tooLarge
    let body
    try {
        body = req.body // Vercel's getter throws on invalid JSON
        if (typeof body === 'string') body = JSON.parse(body)
    } catch {
        return { error: [400, 'BAD_JSON', 'Send valid JSON.'] }
    }
    const size = declared || Buffer.byteLength(JSON.stringify(body ?? ''))
    return size > MAX_BODY_BYTES ? tooLarge : { value: body }
}
