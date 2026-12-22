// The browser half of one checkout, one gateway order (D-191).
import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { finishCheckout, openCheckoutOrder } from '../src/lib/checkoutKey.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const useStorage = (storage) => Object.defineProperty(globalThis, 'sessionStorage', { value: storage, configurable: true, writable: true })
const fail = (code) => { throw Object.assign(new Error(code), { code }) }

beforeEach(() => {
    const items = new Map()
    useStorage({ getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, v), removeItem: (k) => items.delete(k) })
    finishCheckout('booking')
    finishCheckout('support')
})

test('retries reuse the key, flows do not share it, and a finished checkout gets a new one', async () => {
    const first = await openCheckoutOrder('booking', async (key) => key)
    assert.match(first, UUID)
    await assert.rejects(openCheckoutOrder('booking', async () => fail('PAYMENT_REQUEST_FAILED')))
    assert.equal(await openCheckoutOrder('booking', async (key) => key), first)
    assert.notEqual(await openCheckoutOrder('support', async (key) => key), first)
    finishCheckout('booking')
    assert.notEqual(await openCheckoutOrder('booking', async (key) => key), first)
})

test('changed details start one new checkout, and never loop', async () => {
    const keys = []
    const order = await openCheckoutOrder('booking', async (key) => {
        keys.push(key)
        return keys.length === 1 ? fail('CHECKOUT_KEY_REUSED') : 'order'
    })
    assert.equal(order, 'order')
    assert.equal(new Set(keys).size, 2)
    let calls = 0
    await assert.rejects(openCheckoutOrder('booking', async () => { calls += 1; fail('CHECKOUT_KEY_REUSED') }))
    assert.equal(calls, 2)
})

test('an already paid checkout is reported and not reused', async () => {
    const first = await openCheckoutOrder('booking', async (key) => key)
    await assert.rejects(openCheckoutOrder('booking', async () => fail('CHECKOUT_ALREADY_PAID')), { code: 'CHECKOUT_ALREADY_PAID' })
    assert.notEqual(await openCheckoutOrder('booking', async (key) => key), first)
})

test('blocked storage still keeps one key per checkout', async () => {
    const blocked = () => { throw new Error('blocked') }
    useStorage({ getItem: blocked, setItem: blocked, removeItem: blocked })
    const first = await openCheckoutOrder('booking', async (key) => key)
    assert.match(first, UUID)
    assert.equal(await openCheckoutOrder('booking', async (key) => key), first)
})
