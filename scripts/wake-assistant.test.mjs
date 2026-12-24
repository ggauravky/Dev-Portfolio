// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Waking the assistant (D-231): only the light status request repeats, it ends
// at a limit, and a cancel ends it at once.
import assert from 'node:assert/strict'
import test from 'node:test'
import { wakeAssistant } from '../src/components/chat/chatStream.js'

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const quick = { sessionId: 's', limitMs: 200, tryMs: 40, pauseMs: 10 }

test('a server that starts late is asked for its status until it answers', async () => {
    const ops = []
    const { quota } = await wakeAssistant({ ...quick, fetchImpl: async (_url, init) => {
        ops.push(JSON.parse(init.body).op)
        if (ops.length === 1) throw new TypeError('refused')
        if (ops.length === 2) return new Response('<html>', { status: 502 })
        return json(200, { quota: { left: 3 } })
    } })
    assert.deepEqual(quota, { left: 3 })
    assert.deepEqual(ops, ['status', 'status', 'status'], 'never a question')
})

test('a refusal of its own means it is awake', async () => {
    assert.deepEqual(await wakeAssistant({ ...quick, fetchImpl: async () => json(503, { error: { code: 'UNAVAILABLE' } }) }), { quota: null })
})

test('a stopped or silent server ends in ASLEEP, not an endless wait', async () => {
    await assert.rejects(wakeAssistant({ ...quick, fetchImpl: async () => { throw new TypeError('refused') } }), { code: 'ASLEEP' })
    const silent = (_url, init) => new Promise((_, reject) => { init.signal.addEventListener('abort', () => reject(init.signal.reason)) })
    await assert.rejects(wakeAssistant({ ...quick, fetchImpl: silent }), { code: 'ASLEEP' })
})

test('cancel ends the wait', async () => {
    const controller = new AbortController()
    setTimeout(() => controller.abort(), 20)
    await assert.rejects(wakeAssistant({ ...quick, limitMs: 60000, pauseMs: 30000, signal: controller.signal, fetchImpl: async () => { throw new TypeError('refused') } }), { name: 'AbortError' })
})
