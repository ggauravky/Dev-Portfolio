// Request handling and waiting states (D-198): `npm run test:resilience`

import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { isUnanswered, request, requestData } from '../src/lib/request.js'
import { signInStatus } from '../src/lib/signInCopy.js'
import { streamChat } from '../src/components/chat/chatStream.js'
import { interrupted } from '../src/components/chat/chatStore.js'

const setOnline = (onLine) => Object.defineProperty(globalThis, 'navigator', { value: { onLine }, configurable: true, writable: true })
afterEach(() => setOnline(true))

const hang = (url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
})
const reply = (status, body, type = 'application/json') => async () =>
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'Content-Type': type } })

test('each failure gets its own kind, and is never repeated', async () => {
    let calls = 0
    const down = async () => { calls += 1; throw new TypeError('Failed to fetch') }
    await assert.rejects(request('/x', { fetchImpl: down }), { kind: 'network' })
    setOnline(false)
    await assert.rejects(request('/x', { fetchImpl: down }), { kind: 'offline' })
    assert.equal(calls, 2)
    await assert.rejects(request('/x', { fetchImpl: hang, timeoutMs: 10 }), { kind: 'timeout' })
    await assert.rejects(request('/x', { fetchImpl: reply(503, '<html>', 'text/html') }), { kind: 'server', status: 503 })
    // A gateway timeout: the server may still have done the work (D-200).
    await assert.rejects(request('/x', { fetchImpl: reply(504, '<html>', 'text/html') }), { kind: 'timeout', status: 504 })
    await assert.rejects(request('/x', { fetchImpl: reply(409, { message: 'Paid', code: 'CHECKOUT_ALREADY_PAID', transactionId: 't' }) }),
        (error) => error.kind === 'http' && error.code === 'CHECKOUT_ALREADY_PAID' && error.message === 'Paid.' && error.payload.transactionId === 't')
})

test('a body that never finishes also times out', async () => {
    const stalled = async (url, { signal }) => new Response(new ReadableStream({
        start(c) {
            c.enqueue(new TextEncoder().encode('{"success"'))
            signal.addEventListener('abort', () => c.error(new DOMException('Aborted', 'AbortError')))
        },
    }), { status: 200 })
    await assert.rejects(request('/x', { fetchImpl: stalled, timeoutMs: 10 }), { kind: 'timeout' })
})

test('the caller cancelling is an AbortError, not a failure', async () => {
    const controller = new AbortController()
    const pending = request('/x', { fetchImpl: hang, signal: controller.signal })
    controller.abort()
    await assert.rejects(pending, { name: 'AbortError' })
})

test('only silence counts as unanswered: a refusal is an answer', async () => {
    for (const kind of ['offline', 'network', 'timeout', 'server']) assert.equal(isUnanswered({ kind }), true)
    assert.equal(isUnanswered({ kind: 'http' }), false)
    assert.equal(isUnanswered(new Error('x')), false)
    assert.deepEqual(await requestData('/x', { fetchImpl: reply(200, { success: true, data: { a: 1 } }) }), { a: 1 })
    await assert.rejects(requestData('/x', { fetchImpl: reply(200, { success: false, message: 'No' }) }), { message: 'No.' })
})

test('verifying a payment: silence means pending, a refusal stays an error', async (t) => {
    const { verifyPayment } = await import('../src/services/payment.js')
    let calls = 0
    t.mock.method(globalThis, 'fetch', async () => { calls += 1; throw new TypeError('Failed to fetch') })
    assert.deepEqual(await verifyPayment({}), { status: 'pending' })
    assert.equal(calls, 1)
    t.mock.method(globalThis, 'fetch', reply(400, { success: false, message: 'Invalid signature' }))
    await assert.rejects(verifyPayment({}), { message: 'Invalid signature.' })
})

test('sign-in status: one line, the most important first', () => {
    const say = (state) => signInStatus({ phase: 'ready', ...state })
    assert.deepEqual(say({}), { text: '', tone: '' })
    assert.equal(say({ recovered: true }).tone, 'ok')
    assert.equal(say({ successMessage: 'Welcome', isAuthenticating: true }).text, 'Welcome')
    assert.match(say({ phase: 'connecting', slow: true, waitingFor: 'server' }).text, /waking up/)
    assert.doesNotMatch(say({ phase: 'connecting', slow: true, waitingFor: 'google' }).text, /waking/)
    assert.match(say({ phase: 'failed', failure: 'offline' }).text, /offline/)
    assert.equal(say({ phase: 'failed', failure: 'timeout' }).tone, 'error')
    assert.equal(say({ error: 'Refused.' }).text, 'Refused. Press the button to try again.')
    assert.equal(say({ error: 'Please try again.' }).text, 'Please try again.')
    assert.match(say({ cancelled: true }).text, /wasn’t finished/)
    assert.equal(say({ cancelled: true, isAuthenticating: true }).tone, 'wait')
    // A short wait is written in the button's slot; a long one needs its own line.
    assert.equal(say({ phase: 'preparing' }).tone, 'wait')
    assert.equal(say({ phase: 'connecting', slow: true, waitingFor: 'server' }).tone, 'slow')
})

const streamed = (lines, end = 'close') => async (url, { signal }) => new Response(new ReadableStream({
    start(c) {
        for (const line of lines) c.enqueue(new TextEncoder().encode(`${JSON.stringify(line)}\n`))
        signal.addEventListener('abort', () => c.error(new DOMException('Aborted', 'AbortError')))
        if (end === 'close') c.close()
    },
}), { status: 200 })

test('chat: a dead stream ends after the silence limit, keeping what arrived', async () => {
    let text = ''
    const run = streamChat({ silenceMs: 30, fetchImpl: streamed([{ t: 'delta', v: 'Half' }], 'hang'), onDelta: (v) => { text += v } })
    await assert.rejects(run, { code: 'TIMEOUT' })
    assert.equal(text, 'Half')
})

test('chat: offline, unreachable, refused and cancelled are told apart', async () => {
    const down = async () => { throw new TypeError('Failed to fetch') }
    await assert.rejects(streamChat({ fetchImpl: down }), { code: 'NETWORK' })
    setOnline(false)
    await assert.rejects(streamChat({ fetchImpl: down }), { code: 'OFFLINE' })
    setOnline(true)
    await assert.rejects(streamChat({ fetchImpl: reply(503, { error: { code: 'UNAVAILABLE' } }) }), { code: 'UNAVAILABLE' })
    const controller = new AbortController()
    const pending = streamChat({ fetchImpl: hang, signal: controller.signal })
    controller.abort()
    await assert.rejects(pending, { name: 'AbortError' })
    assert.equal(interrupted().status, 'stopped')
})
