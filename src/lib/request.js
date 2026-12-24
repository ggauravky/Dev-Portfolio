// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// One JSON request with a deadline and an error that says what went wrong
// (D-198). Every call to the Express API goes through here, so a sleeping
// server, a lost connection and a refused request each read the same way
// everywhere. It never repeats a request: that is the visitor's choice.
//
// error.kind: offline | network | timeout | server | verify | http
// (verify: the bot check refused or couldn't run, so nothing was done; D-200)
// error.message is always fit to show.

/** Long enough for a sleeping Render server; /backend itself gives up at 55 s. */
export const COLD_START_MS = 58000
/** After this long, say why it is slow. */
export const SLOW_AFTER_MS = 6000

const MESSAGES = {
    offline: 'You’re offline. Reconnect, then try again.',
    network: 'The server couldn’t be reached. Check your connection, then try again.',
    timeout: 'The server took too long to answer. Please try again in a minute.',
    server: 'The server isn’t responding right now. Please try again in a minute.',
    http: 'Something went wrong. Please try again.',
}

// The API's messages often have no full stop, and screens add a sentence after them.
const sentence = (text) => (/[.!?…]$/.test(text) ? text : `${text}.`)

export class RequestError extends Error {
    constructor(kind, { message = '', status = 0, code = '', payload = null } = {}) {
        super(sentence(message || MESSAGES[kind]))
        this.name = 'RequestError'
        this.kind = kind
        this.status = status
        this.code = code
        this.payload = payload
    }
}

/** True when no answer arrived, so the server may or may not have done the work. */
export const isUnanswered = (error) => ['offline', 'network', 'timeout', 'server'].includes(error?.kind)

const readJson = async (response, signal) => {
    try {
        return await response.json()
    } catch (error) {
        if (signal.aborted) throw error
        return null
    }
}

/**
 * Resolves to the JSON body (or a Blob with `read: 'blob'`) of a 2xx answer.
 * Rejects with a RequestError, or the AbortError of the caller's own `signal`.
 * @param {string} url
 * @param {RequestInit & { timeoutMs?: number, read?: string, fetchImpl?: typeof fetch }} [options]
 */
export async function request(url, { timeoutMs = COLD_START_MS, signal, read = 'json', fetchImpl = fetch, ...init } = {}) {
    const controller = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => {
        timedOut = true
        controller.abort()
    }, timeoutMs)
    const cancel = () => controller.abort(signal.reason)
    if (signal?.aborted) cancel()
    else signal?.addEventListener('abort', cancel, { once: true })

    try {
        const response = await fetchImpl(url, { ...init, signal: controller.signal })
        if (response.ok && read === 'blob') return await response.blob()
        const payload = await readJson(response, controller.signal)
        if (!response.ok) {
            const kind = String(payload?.code || '').startsWith('VERIFY_') ? 'verify'
                : response.status === 504 ? 'timeout'
                    : [502, 503].includes(response.status) ? 'server' : 'http'
            throw new RequestError(kind, {
                message: payload?.message, status: response.status, code: payload?.code, payload,
            })
        }
        return payload
    } catch (error) {
        if (error instanceof RequestError || signal?.aborted) throw error
        if (timedOut) throw new RequestError('timeout')
        if (error?.code === 'VERIFY_UNAVAILABLE') throw new RequestError('verify', { message: error.message, code: error.code })
        // onLine is only sure when it says false.
        throw new RequestError(globalThis.navigator?.onLine === false ? 'offline' : 'network')
    } finally {
        clearTimeout(timer)
        signal?.removeEventListener('abort', cancel)
    }
}

/** For the API's `{ success, data }` answers: resolves to `data`. */
export async function requestData(url, options) {
    const payload = await request(url, options)
    if (!payload?.success) throw new RequestError('http', { message: payload?.message, code: payload?.code, status: 200, payload })
    return payload.data || {}
}
