// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// One random key per checkout (D-191). The server keeps one gateway order per
// key, so a double click, a retry after a timeout or a reload continues the same
// checkout instead of opening a second one. It says nothing about the visitor
// and proves nothing: the server still decides price, owner and paid state.

const storageKey = (flow) => `pf_checkout_${flow}`
const memory = new Map()

const randomKey = () => {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
    const b = globalThis.crypto.getRandomValues(new Uint8Array(16))
    b[6] = (b[6] & 0x0f) | 0x40
    b[8] = (b[8] & 0x3f) | 0x80
    return [...b].map((n) => n.toString(16).padStart(2, '0')).join('')
        .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
}

const read = (flow) => {
    try {
        const stored = globalThis.sessionStorage?.getItem(storageKey(flow))
        if (stored) return stored
    } catch { /* storage blocked: the in-memory copy still covers retries */ }
    return memory.get(flow) || ''
}

const renew = (flow) => {
    const key = randomKey()
    memory.set(flow, key)
    try { globalThis.sessionStorage?.setItem(storageKey(flow), key) } catch { /* as above */ }
    return key
}

/** Call once the payment is confirmed, so the next checkout is a new one. */
export const finishCheckout = (flow) => {
    memory.delete(flow)
    try { globalThis.sessionStorage?.removeItem(storageKey(flow)) } catch { /* as above */ }
}

/** Runs `createOrder(checkoutKey)`; changed details start a new checkout once. */
export const openCheckoutOrder = async (flow, createOrder) => {
    try {
        return await createOrder(read(flow) || renew(flow))
    } catch (error) {
        if (error?.code === 'CHECKOUT_KEY_REUSED') return createOrder(renew(flow))
        if (error?.code === 'CHECKOUT_ALREADY_PAID') finishCheckout(flow)
        throw error
    }
}
