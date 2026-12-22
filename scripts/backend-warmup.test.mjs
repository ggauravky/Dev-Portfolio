// Backend warm-up (D-173): `node --test scripts/backend-warmup.test.mjs`
// (`npm run test:warmup`). One deduplicated, uncached, credential-free GET
// /health per visit; one retry only after a fast failure; silent; skipped
// offline or with Save-Data.

import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { resetBackendWarmupForTests, warmBackend } from '../src/lib/backendWarmup.js'

const env = { VITE_API_URL: 'https://api.example.test/' }
const store = new Map()
globalThis.sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) }
const setNavigator = (value) => Object.defineProperty(globalThis, 'navigator', { value, configurable: true, writable: true })

beforeEach(() => {
    resetBackendWarmupForTests()
    store.clear()
    setNavigator({ onLine: true })
})

test('one request per visit: deduplicated, /health only, no-store, no credentials', async () => {
    const calls = []
    const fetchImpl = async (url, init) => { calls.push({ url, init }); return { ok: true } }
    const [a, b] = await Promise.all([warmBackend({ fetchImpl, env }), warmBackend({ fetchImpl, env })])
    assert.equal(a, true)
    assert.equal(b, true)
    assert.equal(calls.length, 1)
    assert.equal(calls[0].url, 'https://api.example.test/health')
    assert.equal(calls[0].init.cache, 'no-store')
    assert.equal(calls[0].init.credentials, 'omit')
    assert.equal(calls[0].init.method, 'GET')
    // A new page load in the same tab session within 10 minutes: no request.
    resetBackendWarmupForTests()
    await warmBackend({ fetchImpl, env })
    assert.equal(calls.length, 1)
})

test('a fast failure is retried once; never more, never polled', async () => {
    let n = 0
    const fetchImpl = async () => { n += 1; throw new TypeError('network') }
    const ok = await warmBackend({ fetchImpl, env })
    assert.equal(ok, false)
    assert.equal(n, 2)
    // A reload within 10 minutes doesn't try again either.
    resetBackendWarmupForTests()
    await warmBackend({ fetchImpl, env })
    assert.equal(n, 2)
})

test('a slow failure (the cold start itself) is not retried', async () => {
    let n = 0
    let t = 0
    const now = () => t
    const fetchImpl = async () => { n += 1; t += 36000; return { ok: false } }
    assert.equal(await warmBackend({ fetchImpl, env, now }), false)
    assert.equal(n, 1)
})

test('skipped offline, with Save-Data, or with no API configured; never throws', async () => {
    let n = 0
    const fetchImpl = async () => { n += 1; return { ok: true } }
    setNavigator({ onLine: false })
    assert.equal(await warmBackend({ fetchImpl, env }), false)
    resetBackendWarmupForTests()
    setNavigator({ onLine: true, connection: { saveData: true } })
    assert.equal(await warmBackend({ fetchImpl, env }), false)
    resetBackendWarmupForTests()
    setNavigator({ onLine: true })
    assert.equal(await warmBackend({ fetchImpl, env: {} }), false)
    assert.equal(n, 0)
})

test('back online, or long after the last answer, a call may ask again (D-198)', async () => {
    let n = 0
    let clock = Date.now()
    const now = () => clock
    const fetchImpl = async () => { n += 1; return { ok: true } }
    setNavigator({ onLine: false })
    await warmBackend({ fetchImpl, env, now })
    assert.equal(n, 0)
    setNavigator({ onLine: true })
    await warmBackend({ fetchImpl, env, now })
    await warmBackend({ fetchImpl, env, now })
    assert.equal(n, 1)
    clock += 20 * 60 * 1000 // asleep again by now
    await Promise.all([warmBackend({ fetchImpl, env, now }), warmBackend({ fetchImpl, env, now })])
    assert.equal(n, 2)
})
