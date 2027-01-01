// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Using or creating a passkey, step by step, without the page (D-256).
//
// Safari only opens a passkey prompt right after a tap, and the server can sleep
// for a minute. So the request is fetched before the tap. When it still arrives
// late, the visitor is asked for one more tap instead of getting a refused prompt.

import { isUnanswered, SLOW_AFTER_MS } from './request.js'

/** Without the browser's own word, a tap counts for this long. */
export const TAP_LASTS_MS = 1000
const tapCounts = (age) => age <= TAP_LASTS_MS || globalThis.navigator?.userActivation?.isActive === true
/** The prompt may stay open for two minutes, and its answer must still be in time. */
const TIME_TO_ANSWER_MS = 130 * 1000

/** Holds one unused request from the server. `load` resolves to { options, expiresInSeconds }. */
export function createRequestHolder(load, now = Date.now) {
    let kept = null
    let pending = null

    const fetchOne = () => {
        if (!pending) {
            const asked = now()
            pending = load().then(({ options, expiresInSeconds }) => {
                kept = { options, until: asked + expiresInSeconds * 1000 - TIME_TO_ANSWER_MS }
                return kept
            }).finally(() => { pending = null })
        }
        return pending
    }
    const ready = () => (kept && now() < kept.until ? kept : null)

    return {
        /** Fetch ahead of the tap. Failing is fine: the tap asks again. */
        prepare: () => { if (!ready()) fetchOne().catch(() => undefined) },
        /** Each request is used once. */
        take: async () => {
            const request = ready() || await fetchOne()
            if (kept === request) kept = null
            return request
        },
        keep: (request) => { kept = request },
    }
}

/** What the browser's refusal means. It never says why, by design. */
export const viewForPromptError = (error) =>
    ['NotAllowedError', 'AbortError'].includes(error?.name) ? 'passkeyCancelled' : 'passkeyUnusable'

/** What the server's refusal means. */
export function viewForServerError(error) {
    if (error?.kind === 'offline') return 'offline'
    if (error?.code === 'PASSKEY_REJECTED') return 'passkeyRejected'
    if (error?.code === 'PASSKEYS_OFF') return 'passkeyUnusable'
    if (/^PASSKEY_(CHALLENGE|COOKIE)_/.test(error?.code || '')) return 'passkeyAgain'
    if (error?.status === 429) return 'passkeyLimit'
    return isUnanswered(error) ? 'passkeyUnanswered' : 'passkeyUnusable'
}

/**
 * Runs one tap. `prompt` opens the browser's own dialog and `send` gives its answer to
 * the server. `didItWork` is asked when no reply came. `show(view, error)` is the page.
 */
export async function runPasskeyTap({ holder, prompt, send, didItWork, show, signal, now = Date.now, slowAfterMs = SLOW_AFTER_MS }) {
    const step = async (view, slowView, work) => {
        show(view)
        const timer = setTimeout(() => { if (!signal.aborted) show(slowView) }, slowAfterMs)
        try {
            return await work()
        } finally {
            clearTimeout(timer)
        }
    }
    const end = (view, error) => { if (!signal.aborted) show(view, error) }

    const tapped = now()
    let request
    try {
        request = await step('passkeyOpening', 'passkeyWaking', () => holder.take())
    } catch (error) {
        return end(viewForServerError(error), error)
    }
    if (signal.aborted) return holder.keep(request)
    if (!tapCounts(now() - tapped)) {
        holder.keep(request)
        return end('passkeyReady')
    }

    let credential
    show('passkeyPrompt')
    try {
        credential = await prompt(request.options)
    } catch (error) {
        holder.keep(request) // it was never sent, so it is still good
        return end(viewForPromptError(error), error)
    }
    if (signal.aborted) return undefined

    try {
        // On success the page moves on by itself.
        if (await step('passkeyVerifying', 'passkeySlow', () => send(credential))) return undefined
    } catch (error) {
        const view = viewForServerError(error)
        if (view !== 'passkeyUnanswered') {
            if (view !== 'offline') holder.prepare()
            return end(view, error)
        }
    }
    // No answer is not a failure: the server may have done it. Ask before saying so.
    if (signal.aborted || await didItWork(credential)) return undefined
    holder.prepare()
    return end('passkeyUnanswered')
}
