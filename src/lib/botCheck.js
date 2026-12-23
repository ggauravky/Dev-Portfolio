// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Sends the three bot-checked requests with Vercel BotID's proof (D-200). The
// server decides (lib/botid/verify.js); this only attaches what it needs.
//
// BotID's initBotId() replaces window.fetch and XMLHttpRequest for the whole
// page, and then waits for its challenge script with no time limit, ignoring
// the request's AbortSignal. So here:
// - it loads with the first protected request, and costs other visits nothing;
// - its fetch is kept for these requests only, and the page's own is put back;
// - a challenge that never arrives ends in an error, and nothing was sent.

export const PROTECTED = [
    { path: '/api/chat', method: 'POST' },
    { path: '/backend/api/contact', method: 'POST' },
    { path: '/backend/api/newsletter/subscribe', method: 'POST' },
].map((route) => ({ ...route, advancedOptions: { checkLevel: 'basic' } })) // the server asks for the same level

export const CHALLENGE_TIMEOUT_MS = 10000
export const VERIFY_UNAVAILABLE = 'VERIFY_UNAVAILABLE'
const MESSAGE = 'Verification is temporarily unavailable. Please try again shortly.'

// Only Vercel serves the challenge. The server makes its own decision, so
// skipping it here opens nothing.
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/
const SENT = Symbol('sent')

let guarded = null

async function loadGuarded(load) {
    const { initBotId } = await load()
    const pageFetch = window.fetch
    const xhr = window.XMLHttpRequest?.prototype
    const { open, send, setRequestHeader } = xhr || {}
    try {
        // BotID copies the request's init, so SENT reaches this wrapper when the
        // proof is attached and the request really leaves.
        window.fetch = (input, init) => {
            init?.[SENT]?.()
            return pageFetch.call(window, input, init)
        }
        initBotId({ protect: PROTECTED })
        return window.fetch
    } finally {
        window.fetch = pageFetch
        if (xhr) Object.assign(xhr, { open, send, setRequestHeader })
    }
}

/** The next request starts with a new challenge. A failed script tag would otherwise be waited on forever. */
function reset() {
    guarded = null
    window.V_C = undefined
    document.querySelectorAll('script[src*="/a-4-a/c.js"]').forEach((script) => script.remove())
}

/** fetch() for the routes in PROTECTED. Rejects with code VERIFY_UNAVAILABLE when no proof could be made. */
export function protectedFetch(url, init = {}, { load = () => import('botid/client/core'), timeoutMs = CHALLENGE_TIMEOUT_MS } = {}) {
    if (typeof window === 'undefined' || LOCAL.test(window.location.hostname)) return fetch(url, init)
    const { signal } = init
    const inner = new AbortController()
    let sent = false

    return new Promise((resolve, reject) => {
        const fail = () => {
            if (sent || inner.signal.aborted) return
            inner.abort() // so a late proof can't send it after all
            reset()
            // Like fetch itself: callers read this as offline.
            if (navigator.onLine === false) reject(new TypeError('Failed to fetch'))
            else reject(Object.assign(new Error(MESSAGE), { code: VERIFY_UNAVAILABLE }))
        }
        const timer = setTimeout(fail, timeoutMs)
        const cancel = () => {
            clearTimeout(timer)
            inner.abort(signal.reason)
            reject(signal.reason)
        }
        if (signal?.aborted) {
            cancel()
            return
        }
        // Stays after the answer starts: Stop must still end a streamed answer.
        signal?.addEventListener('abort', cancel, { once: true })

        guarded ??= loadGuarded(load)
        guarded
            .then((send) => (inner.signal.aborted ? null : send(url, {
                ...init,
                signal: inner.signal,
                [SENT]: () => {
                    sent = true
                    clearTimeout(timer)
                },
            })))
            .then((response) => {
                clearTimeout(timer)
                if (response?.status === 403) reset() // a retry gets a fresh proof
                resolve(response)
            }, (error) => {
                clearTimeout(timer)
                if (sent) reject(error)
                else fail()
            })
    })
}
